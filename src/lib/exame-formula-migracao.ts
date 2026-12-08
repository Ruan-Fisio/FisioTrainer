/**
 * Migração das fórmulas de exame para a referência com seção: `{Peso}` →
 * `{Antropometria > Peso}`. Antes, a coluna era citada só pelo título (único no
 * exame inteiro); agora o título só é único dentro da seção, então a referência
 * precisa dizer a seção.
 *
 * Cada nome é resolvido com as regras ANTIGAS do motor, no contexto de quem o usa,
 * e reescrito apontando para a mesma coluna:
 *
 * 1. Nome de variável do exame ou de saída de tabela (`{Tabela.Saída}`): fica — a
 *    variável era expandida antes de tudo e continua sem seção.
 * 2. Fórmula de campo repetível: coluna referenciável do próprio campo (a entrada
 *    tinha precedência, mesmo vazia).
 * 3. Coluna referenciável (Número, Calculado, pontuada) de campo não-repetível —
 *    inclusive uma coluna chamada "Idade", "Sexo" ou "Soma pontuações", que tinha
 *    precedência sobre o paciente/soma. Única diferença possível: antes, uma coluna
 *    "Idade"/"Sexo" VAZIA caía no dado do paciente; agora fica "Preencha". Vira aviso.
 * 4. Variável e chave de tabela (sem campo): além do item 3, coluna de campo
 *    repetível, se todas as colunas com o título estão numa seção só.
 * 5. Resto (`{Idade}`, `{Sexo}`, `{Soma pontuações}` sem coluna homônima, nome que já
 *    não existia): fica como está.
 *
 * Agregações (`SOMA({...})`) não mudam: `SOMA({Coluna})` continua valendo para o
 * exame inteiro e `SOMA({Seção > Coluna})` já cita a seção.
 *
 * Idempotente: uma referência que já resolve como `Seção > Coluna` não é tocada,
 * então rodar de novo não muda nada. O que não dá para resolver sem ambiguidade
 * vira aviso, para revisão manual — nunca um palpite silencioso.
 */

import {
  chaveColuna,
  ehReferenciavel,
  normalizarTitulo,
  referenciaColuna,
  trocarTokens,
  type OpcaoCondicional,
  type VariavelExame,
} from "@/lib/exame-formula";
import type { OpcaoPontuada } from "@/lib/pontuacao-opcao";
import { nomeVariavelTabela, type TabelaReferencia } from "@/lib/tabela-referencia";

export type ColunaParaMigrar = {
  id: string;
  titulo: string;
  tipo: string;
  formula: string | null;
  opcoesCondicionais: OpcaoCondicional[];
  pontuacoes: OpcaoPontuada[];
};

export type ExameParaMigrar = {
  variaveis: VariavelExame[];
  tabelas: TabelaReferencia[];
  secoes: {
    nome: string;
    campos: { id: string; repetivel: boolean; colunas: ColunaParaMigrar[] }[];
  }[];
};

export type ColunaMigrada = {
  id: string;
  formula: string | null;
  opcoesCondicionais: OpcaoCondicional[];
};

export type ResultadoMigracao = {
  /** Só as colunas cuja fórmula/condição mudou. */
  colunas: ColunaMigrada[];
  /** `null` = nenhuma variável mudou. */
  variaveis: VariavelExame[] | null;
  /** `null` = nenhuma chave de tabela mudou. */
  tabelas: TabelaReferencia[] | null;
  /** Referências deixadas como estão por ambiguidade ou por já estarem quebradas. */
  avisos: string[];
};

type ColunaIndexada = ColunaParaMigrar & {
  secao: string;
  campoId: string;
  repetivel: boolean;
};

/** Onde a referência está: coluna (com o campo dela) ou variável/tabela (sem campo). */
type Contexto =
  | { tipo: "coluna"; coluna: ColunaIndexada; rotulo: string }
  | { tipo: "variavel" | "tabela"; rotulo: string };

export function migrarReferenciasDoExame(exame: ExameParaMigrar): ResultadoMigracao {
  const colunas: ColunaIndexada[] = exame.secoes.flatMap((secao) =>
    secao.campos.flatMap((campo) =>
      campo.colunas.map((coluna) => ({
        ...coluna,
        secao: secao.nome,
        campoId: campo.id,
        repetivel: campo.repetivel,
      })),
    ),
  );
  const referenciaveis = colunas.filter((c) => ehReferenciavel(c) && normalizarTitulo(c.titulo));

  const nomesDeVariaveis = new Set([
    ...exame.variaveis.map((v) => normalizarTitulo(v.nome)),
    ...exame.tabelas.flatMap((t) =>
      t.saidas.map((s) => normalizarTitulo(nomeVariavelTabela(t.nome, s))),
    ),
  ]);
  const chavesNovas = new Set(referenciaveis.map((c) => chaveColuna(c)));
  const avisos: string[] = [];

  const qualificar = (c: ColunaIndexada) => referenciaColuna(c.secao, c.titulo);

  /** Novo texto da referência, ou `null` para deixar como está. */
  function resolver(nome: string, contexto: Contexto): string | null {
    const chave = normalizarTitulo(nome);
    if (!chave || nomesDeVariaveis.has(chave)) return null;

    const porTitulo = referenciaveis.filter((c) => normalizarTitulo(c.titulo) === chave);

    // 2) Campo repetível: a coluna da própria entrada vence.
    if (contexto.tipo === "coluna" && contexto.coluna.repetivel) {
      const daEntrada = porTitulo.find(
        (c) => c.repetivel && c.campoId === contexto.coluna.campoId,
      );
      if (daEntrada) return qualificar(daEntrada);
    }

    // 3) Coluna de campo não-repetível (título único no exame, pela regra antiga).
    const doExame = porTitulo.filter((c) => !c.repetivel);
    if (doExame.length > 0) {
      if (doExame.length > 1) {
        avisos.push(
          `${contexto.rotulo}: "{${nome}}" bate com ${doExame.length} colunas (${doExame
            .map(qualificar)
            .join(", ")}) — usei a primeira; confira`,
        );
      }
      const escolhida = doExame[0];
      if (chave === "idade" || chave === "sexo") {
        avisos.push(
          `${contexto.rotulo}: "{${nome}}" agora é só a coluna ${qualificar(escolhida)} — antes, com ela vazia, valia o dado do paciente; se a intenção era o paciente, troque por {${nome}}`,
        );
      }
      if (contexto.tipo !== "coluna") {
        const sombra = porTitulo.find(
          (c) =>
            c.repetivel && normalizarTitulo(c.secao) !== normalizarTitulo(escolhida.secao),
        );
        if (sombra) {
          avisos.push(
            `${contexto.rotulo}: "{${nome}}" agora aponta para ${qualificar(escolhida)}; dentro do campo repetível da seção "${sombra.secao}" ele valia a coluna da entrada (${qualificar(sombra)}) — confira`,
          );
        }
      }
      return qualificar(escolhida);
    }

    // 4) Variável/tabela citando coluna de campo repetível.
    if (contexto.tipo !== "coluna") {
      const repetiveis = porTitulo.filter((c) => c.repetivel);
      const secoes = new Set(repetiveis.map((c) => normalizarTitulo(c.secao)));
      if (secoes.size === 1) return qualificar(repetiveis[0]);
      if (secoes.size > 1) {
        avisos.push(
          `${contexto.rotulo}: "{${nome}}" é coluna de campos repetíveis em ${secoes.size} seções (${repetiveis
            .map(qualificar)
            .join(", ")}) — não dá para escolher uma; ficou como estava`,
        );
        return null;
      }
    }

    // Já está no formato novo (rodar a migração de novo não muda nada).
    if (chavesNovas.has(chave)) return null;

    // 5) Idade/Sexo/Soma pontuações do paciente/exame, ou nome que já não existia.
    if (!["idade", "sexo", "soma pontuações", "soma pontuacoes"].includes(chave)) {
      avisos.push(
        `${contexto.rotulo}: "{${nome}}" não corresponde a nenhuma coluna (já estava quebrada) — ficou como estava`,
      );
    }
    return null;
  }

  const migrar = (formula: string, contexto: Contexto) =>
    trocarTokens(formula, (nome, emAgregacao) => (emAgregacao ? null : resolver(nome, contexto)));

  const colunasMigradas: ColunaMigrada[] = [];
  for (const coluna of colunas) {
    const rotulo = `Coluna "${qualificar(coluna)}"`;
    const contexto: Contexto = { tipo: "coluna", coluna, rotulo };
    const formula =
      coluna.tipo === "CALCULADO" && coluna.formula
        ? migrar(coluna.formula, contexto)
        : coluna.formula;
    const opcoesCondicionais =
      coluna.tipo === "MULTIPLA_ESCOLHA"
        ? coluna.opcoesCondicionais.map((c) => ({
            ...c,
            formula: migrar(c.formula, {
              ...contexto,
              rotulo: `${rotulo}, opção "${c.opcao}"`,
            }),
          }))
        : coluna.opcoesCondicionais;
    const mudou =
      formula !== coluna.formula ||
      opcoesCondicionais.some((c, i) => c.formula !== coluna.opcoesCondicionais[i].formula);
    if (mudou) colunasMigradas.push({ id: coluna.id, formula, opcoesCondicionais });
  }

  const variaveis = exame.variaveis.map((v) => ({
    ...v,
    formula: migrar(v.formula, { tipo: "variavel", rotulo: `Variável "${v.nome}"` }),
  }));
  const variaveisMudaram = variaveis.some((v, i) => v.formula !== exame.variaveis[i].formula);

  const tabelas = exame.tabelas.map((t) => ({
    ...t,
    chaves: t.chaves.map(
      (chave) =>
        resolver(chave.trim(), {
          tipo: "tabela",
          rotulo: `Tabela "${t.nome}", chave "${chave}"`,
        }) ?? chave,
    ),
  }));
  const tabelasMudaram = tabelas.some((t, i) =>
    t.chaves.some((c, j) => c !== exame.tabelas[i].chaves[j]),
  );

  return {
    colunas: colunasMigradas,
    variaveis: variaveisMudaram ? variaveis : null,
    tabelas: tabelasMudaram ? tabelas : null,
    avisos,
  };
}
