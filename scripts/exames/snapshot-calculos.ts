/**
 * Rede de segurança da migração de fórmulas (`{Coluna}` → `{Seção > Coluna}`):
 * fotografa TUDO o que o motor de fórmulas calcula a partir dos dados reais —
 * cada CALCULADO e cada opção automática de cada execução (inclusive de versões
 * arquivadas do exame) e o resultado da validação de cada exame — para comparar
 * antes × depois.
 *
 * Só lê o banco. Usa apenas APIs que existem antes e depois da mudança, então o
 * mesmo arquivo roda com o motor antigo (copiado para um worktree do commit
 * anterior) e com o novo. Procedimento em docs/exames.md ("Migração para
 * referência com seção").
 *
 *   npx tsx scripts/exames/snapshot-calculos.ts snapshot <saida.json>
 *   npx tsx scripts/exames/snapshot-calculos.ts comparar <antes.json> <depois.json>
 */
import "dotenv/config";
import { readFileSync, writeFileSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";
import {
  calcularColunas,
  calcularLinhasRepetiveis,
  chaveLinha,
  parseOpcoesCondicionais,
  parseVariaveis,
  validarFormulasDoExameDetalhado,
} from "../../src/lib/exame-formula";
import { compilarTabelas, parseTabelas } from "../../src/lib/tabela-referencia";
import { parsePontuacoes } from "../../src/lib/pontuacao-opcao";
import { idadeDaExecucao } from "../../src/lib/idade";

type Resultado = { valor: number } | { erro: string } | { selecionadas: string[]; erros: string[] };

type Snapshot = {
  geradoEm: string;
  /** exameId → mensagem de erro da validação (null = válido). */
  validacao: Record<string, string | null>;
  /** `execucaoId|colunaId|linha` → resultado. */
  resultados: Record<string, Resultado>;
};

async function snapshot(saida: string) {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  try {
    const exames = await prisma.exame.findMany({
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

    const snap: Snapshot = { geradoEm: new Date().toISOString(), validacao: {}, resultados: {} };

    for (const exame of exames) {
      const colunas = exame.secoes.flatMap((secao) =>
        secao.campos.flatMap((campo) =>
          campo.colunas.map((coluna) => ({
            id: coluna.id,
            titulo: coluna.titulo,
            tipo: coluna.tipo as string,
            formula: coluna.formula,
            repetivel: campo.repetivel,
            campoId: campo.id,
            secao: secao.nome,
            opcoes: coluna.opcoes,
            multiplaSelecao: coluna.multiplaSelecao,
            opcoesCondicionais: parseOpcoesCondicionais(coluna.opcoesCondicionais),
            pontuacoes: parsePontuacoes(coluna.pontuacoes),
          })),
        ),
      );
      const variaveis = [
        ...parseVariaveis(exame.variaveis),
        ...compilarTabelas(parseTabelas(exame.tabelas)),
      ];
      snap.validacao[exame.id] =
        validarFormulasDoExameDetalhado(colunas, variaveis)?.mensagem ?? null;

      if (!colunas.some((c) => c.tipo === "CALCULADO" || c.opcoesCondicionais.length > 0)) {
        continue;
      }

      const execucoes = await prisma.exameExecucao.findMany({
        where: { exameId: exame.id },
        include: { valores: true, paciente: { select: { sexo: true, dataNascimento: true } } },
      });
      const campoDaColuna = new Map(colunas.map((c) => [c.id, c.campoId]));

      for (const execucao of execucoes) {
        const bruto = new Map(
          execucao.valores.map((v) => [chaveLinha(v.colunaId, v.linha), v.valor]),
        );
        const linhasPorCampo = new Map<string, Set<number>>();
        for (const v of execucao.valores) {
          const campoId = campoDaColuna.get(v.colunaId);
          if (!campoId) continue;
          const set = linhasPorCampo.get(campoId) ?? new Set<number>();
          set.add(v.linha);
          linhasPorCampo.set(campoId, set);
        }
        const linhasDoCampo = (campoId: string) =>
          [...(linhasPorCampo.get(campoId) ?? [0])].sort((a, b) => a - b);
        const valor = (colunaId: string, linha: number) => bruto.get(chaveLinha(colunaId, linha));
        const paciente = {
          sexo: execucao.paciente.sexo,
          idade: idadeDaExecucao(
            execucao.idadePaciente,
            execucao.paciente.dataNascimento,
            execucao.data,
          ),
        };

        const exameTodo = calcularColunas(
          colunas,
          (colunaId) => valor(colunaId, 0),
          paciente,
          variaveis,
          { linhasDoCampo, valor },
        );
        const porLinha = calcularLinhasRepetiveis(
          colunas,
          linhasDoCampo,
          valor,
          exameTodo.valoresDoExame,
          variaveis,
        );

        const registrar = (colunaId: string, linha: number | string, r: Resultado) => {
          snap.resultados[`${execucao.id}|${colunaId}|${linha}`] = r;
        };
        for (const [colunaId, r] of exameTodo.calculados) registrar(colunaId, 0, r);
        for (const [colunaId, r] of exameTodo.opcoesAutomaticas) {
          registrar(colunaId, 0, { selecionadas: r.selecionadas, erros: Object.keys(r.erros).sort() });
        }
        for (const [chave, r] of porLinha.calculados) {
          const [colunaId, linha] = chave.split("::");
          registrar(colunaId, linha, r);
        }
        for (const [chave, r] of porLinha.opcoesAutomaticas) {
          const [colunaId, linha] = chave.split("::");
          registrar(colunaId, linha, {
            selecionadas: r.selecionadas,
            erros: Object.keys(r.erros).sort(),
          });
        }
      }
    }

    writeFileSync(saida, JSON.stringify(snap, null, 1));
    const total = Object.keys(snap.resultados).length;
    const invalidos = Object.values(snap.validacao).filter((v) => v !== null).length;
    console.log(
      `${exames.length} exames (${invalidos} com erro de validação), ${total} resultados → ${saida}`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

/** Erro vira só "erro": o texto muda de propósito ("Preencha Seção > Peso"). */
function forma(r: Resultado | undefined): string {
  if (!r) return "ausente";
  if ("erro" in r) return "erro";
  return JSON.stringify(r);
}

function comparar(antesPath: string, depoisPath: string) {
  const antes = JSON.parse(readFileSync(antesPath, "utf8")) as Snapshot;
  const depois = JSON.parse(readFileSync(depoisPath, "utf8")) as Snapshot;
  const problemas: string[] = [];

  for (const [exameId, erroAntes] of Object.entries(antes.validacao)) {
    const erroDepois = depois.validacao[exameId];
    if (erroAntes === null && erroDepois !== null) {
      problemas.push(`exame ${exameId}: era válido, agora "${erroDepois ?? "ausente"}"`);
    }
  }
  const chaves = new Set([...Object.keys(antes.resultados), ...Object.keys(depois.resultados)]);
  let iguais = 0;
  for (const chave of chaves) {
    const a = forma(antes.resultados[chave]);
    const d = forma(depois.resultados[chave]);
    if (a === d) iguais++;
    else problemas.push(`${chave}: antes ${a} · depois ${d}`);
  }

  console.log(`${iguais}/${chaves.size} resultados idênticos.`);
  if (problemas.length > 0) {
    console.log(`${problemas.length} diferença(s):`);
    for (const p of problemas.slice(0, 200)) console.log(`  - ${p}`);
    process.exitCode = 1;
  } else {
    console.log("Nenhuma diferença.");
  }
}

const [comando, a, b] = process.argv.slice(2);
if (comando === "snapshot" && a) {
  snapshot(a).catch((e) => {
    console.error(e);
    process.exit(1);
  });
} else if (comando === "comparar" && a && b) {
  comparar(a, b);
} else {
  console.error(
    "Uso: snapshot <saida.json> | comparar <antes.json> <depois.json>",
  );
  process.exit(1);
}
