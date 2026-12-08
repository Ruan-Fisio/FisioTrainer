/**
 * Migra as fórmulas de TODOS os exames (inclusive versões arquivadas, que ainda
 * calculam execuções antigas) para a referência com seção: `{Peso}` →
 * `{Antropometria > Peso}`. Regras em src/lib/exame-formula-migracao.ts;
 * procedimento completo em docs/exames.md ("Migração para referência com seção").
 *
 *   npx tsx scripts/exames/migrar-formulas-secao.ts                 # simulação (não grava)
 *   npx tsx scripts/exames/migrar-formulas-secao.ts --aplicar       # grava
 *   npx tsx scripts/exames/migrar-formulas-secao.ts --reverter <relatorio.json>
 *
 * Antes de `--aplicar`: pg_dump do banco alvo em backups/ (docs/ops.md).
 *
 * Idempotente: rodar de novo depois de aplicado não muda nada. Não grava se algum
 * exame migrado ficar inválido na validação nova. Cada exame é gravado numa
 * transação, com uma linha em AuditLog, e o relatório (antes/depois de cada
 * fórmula) fica em backups/ — é ele que `--reverter` usa, e só desfaz o que
 * ninguém editou depois.
 */
import "dotenv/config";
import { readFileSync, writeFileSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "../../src/generated/prisma/client";
import {
  parseOpcoesCondicionais,
  parseVariaveis,
  validarFormulasDoExameDetalhado,
  type OpcaoCondicional,
  type VariavelExame,
} from "../../src/lib/exame-formula";
import { migrarReferenciasDoExame } from "../../src/lib/exame-formula-migracao";
import { parsePontuacoes } from "../../src/lib/pontuacao-opcao";
import {
  compilarTabelas,
  parseTabelas,
  type TabelaReferencia,
} from "../../src/lib/tabela-referencia";

type MudancaColuna = {
  id: string;
  antes: { formula: string | null; opcoesCondicionais: OpcaoCondicional[] };
  depois: { formula: string | null; opcoesCondicionais: OpcaoCondicional[] };
};

type MudancaExame = {
  exameId: string;
  nome: string;
  versaoAtual: boolean;
  colunas: MudancaColuna[];
  variaveis?: { antes: unknown; depois: VariavelExame[] };
  tabelas?: { antes: unknown; depois: TabelaReferencia[] };
  avisos: string[];
  erroValidacao: string | null;
};

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

function json(valor: unknown): Prisma.InputJsonValue {
  return valor as Prisma.InputJsonValue;
}

async function planejar(): Promise<MudancaExame[]> {
  const exames = await prisma.exame.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      secoes: {
        orderBy: { ordem: "asc" },
        include: {
          campos: {
            orderBy: { ordem: "asc" },
            include: { colunas: { orderBy: { ordem: "asc" } } },
          },
        },
      },
    },
  });

  const plano: MudancaExame[] = [];
  for (const exame of exames) {
    const variaveis = parseVariaveis(exame.variaveis);
    const tabelas = parseTabelas(exame.tabelas);
    const resultado = migrarReferenciasDoExame({
      variaveis,
      tabelas,
      secoes: exame.secoes.map((secao) => ({
        nome: secao.nome,
        campos: secao.campos.map((campo) => ({
          id: campo.id,
          repetivel: campo.repetivel,
          colunas: campo.colunas.map((coluna) => ({
            id: coluna.id,
            titulo: coluna.titulo,
            tipo: coluna.tipo,
            formula: coluna.formula,
            opcoesCondicionais: parseOpcoesCondicionais(coluna.opcoesCondicionais),
            pontuacoes: parsePontuacoes(coluna.pontuacoes),
          })),
        })),
      })),
    });

    // Valida o exame como ficará, com o motor novo.
    const migradaPorId = new Map(resultado.colunas.map((c) => [c.id, c]));
    const variaveisDepois = resultado.variaveis ?? variaveis;
    const tabelasDepois = resultado.tabelas ?? tabelas;
    const erro = validarFormulasDoExameDetalhado(
      exame.secoes.flatMap((secao) =>
        secao.campos.flatMap((campo) =>
          campo.colunas.map((coluna) => {
            const migrada = migradaPorId.get(coluna.id);
            return {
              titulo: coluna.titulo,
              tipo: coluna.tipo,
              formula: migrada ? migrada.formula : coluna.formula,
              repetivel: campo.repetivel,
              campoId: campo.id,
              secao: secao.nome,
              opcoes: coluna.opcoes,
              opcoesCondicionais: migrada
                ? migrada.opcoesCondicionais
                : parseOpcoesCondicionais(coluna.opcoesCondicionais),
              pontuacoes: parsePontuacoes(coluna.pontuacoes),
            };
          }),
        ),
      ),
      [...variaveisDepois, ...compilarTabelas(tabelasDepois)],
    );

    const colunasPorId = new Map(
      exame.secoes.flatMap((s) => s.campos.flatMap((c) => c.colunas)).map((c) => [c.id, c]),
    );
    plano.push({
      exameId: exame.id,
      nome: exame.nome,
      versaoAtual: exame.versaoAtual,
      colunas: resultado.colunas.map((c) => {
        const original = colunasPorId.get(c.id)!;
        return {
          id: c.id,
          antes: {
            formula: original.formula,
            opcoesCondicionais: parseOpcoesCondicionais(original.opcoesCondicionais),
          },
          depois: { formula: c.formula, opcoesCondicionais: c.opcoesCondicionais },
        };
      }),
      variaveis: resultado.variaveis
        ? { antes: exame.variaveis, depois: resultado.variaveis }
        : undefined,
      tabelas: resultado.tabelas ? { antes: exame.tabelas, depois: resultado.tabelas } : undefined,
      avisos: resultado.avisos,
      erroValidacao: erro?.mensagem ?? null,
    });
  }
  return plano;
}

function mudou(m: MudancaExame): boolean {
  return m.colunas.length > 0 || !!m.variaveis || !!m.tabelas;
}

function imprimir(plano: MudancaExame[]) {
  for (const m of plano) {
    if (!mudou(m) && m.avisos.length === 0 && !m.erroValidacao) continue;
    console.log(`\n■ ${m.nome}${m.versaoAtual ? "" : " (versão arquivada)"} — ${m.exameId}`);
    for (const c of m.colunas) {
      if (c.antes.formula !== c.depois.formula) {
        console.log(`   ${c.antes.formula}\n → ${c.depois.formula}`);
      }
      c.depois.opcoesCondicionais.forEach((o, i) => {
        const antes = c.antes.opcoesCondicionais[i]?.formula;
        if (antes !== o.formula) console.log(`   [${o.opcao.slice(0, 40)}] ${antes}\n → ${o.formula}`);
      });
    }
    if (m.variaveis) {
      m.variaveis.depois.forEach((v) => console.log(`   variável ${v.nome}: ${v.formula}`));
    }
    if (m.tabelas) {
      m.tabelas.depois.forEach((t) => console.log(`   tabela ${t.nome}: chaves ${t.chaves.join(" | ")}`));
    }
    for (const aviso of m.avisos) console.log(`   ⚠ ${aviso}`);
    if (m.erroValidacao) console.log(`   ✖ inválido depois da migração: ${m.erroValidacao}`);
  }
  const comMudanca = plano.filter(mudou);
  console.log(
    `\n${plano.length} exames · ${comMudanca.length} com mudança · ${comMudanca.reduce(
      (n, m) => n + m.colunas.length,
      0,
    )} colunas · ${plano.reduce((n, m) => n + m.avisos.length, 0)} avisos · ${
      plano.filter((m) => m.erroValidacao).length
    } inválidos`,
  );
}

async function aplicar(plano: MudancaExame[]) {
  const invalidos = plano.filter((m) => mudou(m) && m.erroValidacao);
  if (invalidos.length > 0 && !process.argv.includes("--ignorar-invalidos")) {
    console.error(
      `\nNada foi gravado: ${invalidos.length} exame(s) ficariam inválidos (acima). Corrija ou use --ignorar-invalidos.`,
    );
    process.exitCode = 1;
    return;
  }
  const relatorio = `backups/migracao-formulas-secao-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
  writeFileSync(relatorio, JSON.stringify(plano.filter(mudou), null, 1));
  console.log(`\nRelatório (para --reverter): ${relatorio}`);

  for (const m of plano.filter(mudou)) {
    await prisma.$transaction(async (tx) => {
      for (const c of m.colunas) {
        await tx.exameCampoColuna.update({
          where: { id: c.id },
          data: { formula: c.depois.formula, opcoesCondicionais: json(c.depois.opcoesCondicionais) },
        });
      }
      if (m.variaveis || m.tabelas) {
        await tx.exame.update({
          where: { id: m.exameId },
          data: {
            ...(m.variaveis ? { variaveis: json(m.variaveis.depois) } : {}),
            ...(m.tabelas ? { tabelas: json(m.tabelas.depois) } : {}),
          },
        });
      } else {
        // Toca o exame para quem estiver editando sincronizar as fórmulas novas.
        await tx.exame.update({ where: { id: m.exameId }, data: { updatedAt: new Date() } });
      }
      await tx.auditLog.create({
        data: {
          modulo: "Exame",
          acao: "update",
          registroId: m.exameId,
          resumo: `Migração: fórmulas citam a seção ({Seção > Coluna}) — ${m.nome}`,
          dados: json({ colunas: m.colunas, variaveis: m.variaveis, tabelas: m.tabelas }),
        },
      });
    });
    console.log(`✔ ${m.nome} (${m.exameId})`);
  }
}

async function reverter(caminho: string) {
  const plano = JSON.parse(readFileSync(caminho, "utf8")) as MudancaExame[];
  const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  for (const m of plano) {
    const exame = await prisma.exame.findUnique({
      where: { id: m.exameId },
      include: { secoes: { include: { campos: { include: { colunas: true } } } } },
    });
    if (!exame) continue;
    const colunas = new Map(
      exame.secoes.flatMap((s) => s.campos.flatMap((c) => c.colunas)).map((c) => [c.id, c]),
    );
    await prisma.$transaction(async (tx) => {
      for (const c of m.colunas) {
        const atual = colunas.get(c.id);
        if (
          !atual ||
          atual.formula !== c.depois.formula ||
          !igual(parseOpcoesCondicionais(atual.opcoesCondicionais), c.depois.opcoesCondicionais)
        ) {
          console.log(`  pulei coluna ${c.id} (mudou depois da migração)`);
          continue;
        }
        await tx.exameCampoColuna.update({
          where: { id: c.id },
          data: { formula: c.antes.formula, opcoesCondicionais: json(c.antes.opcoesCondicionais) },
        });
      }
      const data: Prisma.ExameUpdateInput = {};
      if (m.variaveis && igual(parseVariaveis(exame.variaveis), m.variaveis.depois)) {
        data.variaveis = json(m.variaveis.antes);
      }
      if (m.tabelas && igual(parseTabelas(exame.tabelas), m.tabelas.depois)) {
        data.tabelas = json(m.tabelas.antes);
      }
      if (Object.keys(data).length > 0) await tx.exame.update({ where: { id: m.exameId }, data });
    });
    console.log(`↺ ${m.nome} (${m.exameId})`);
  }
}

async function main() {
  const indice = process.argv.indexOf("--reverter");
  if (indice !== -1) {
    const caminho = process.argv[indice + 1];
    if (!caminho) throw new Error("Informe o relatório: --reverter <arquivo.json>");
    await reverter(caminho);
    return;
  }
  const plano = await planejar();
  imprimir(plano);
  if (process.argv.includes("--aplicar")) await aplicar(plano);
  else console.log("\nSimulação: nada foi gravado. Use --aplicar para gravar.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
