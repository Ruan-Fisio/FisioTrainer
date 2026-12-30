// Rascunho do modelo de exame como o formulário de cadastro o edita, e a
// conversão banco → rascunho. Compartilhado entre a página de edição, a
// sincronização em tempo real (actions/exames.ts) e o merge (exame-merge.ts).

import { coresPersistidasParaAlinhar } from "@/lib/cor-opcao";
import { ehNumericaPreenchida } from "@/lib/dor-eva";
import { COMPONENTES_PRESSAO, ehPressaoArterial, tituloComponente } from "@/lib/pressao-arterial";
import {
  normalizarTitulo,
  parseVariaveis,
  referenciaColuna,
  renomearColunaEmFormula,
  renomearReferenciaFormula,
  renomearSecaoEmFormula,
  type EscopoRenomeacao,
  type VariavelExame,
} from "@/lib/exame-formula";
import {
  parsePontuacoes,
  pontuacoesPersistidasParaAlinhar,
} from "@/lib/pontuacao-opcao";
import {
  parseTabelas,
  renomearChaveTabelas,
  type TabelaReferencia,
} from "@/lib/tabela-referencia";

export type TipoColunaDraft =
  | "NUMERO"
  | "TEXTO"
  | "MULTIPLA_ESCOLHA"
  | "SIM_NAO"
  | "GONIOMETRIA"
  | "TESTE_ESPECIAL"
  | "DOR_EVA"
  | "PRESSAO_ARTERIAL"
  | "CALCULADO";
/**
 * Colunas "de biblioteca" (Goniometria, Testes Especiais) guardam uma lista de itens
 * no valor, e o lado (Esquerdo/Direito/Bilateral) vai em cada item — não numa coluna
 * "Membro" à parte.
 */
export function colunaComLadoPorItem(tipo: string): boolean {
  return tipo === "GONIOMETRIA" || tipo === "TESTE_ESPECIAL";
}

export type DirecaoIdealDraft = "MAIOR_MELHOR" | "MENOR_MELHOR" | "PROXIMO_IDEAL";

export type ColunaDraft = {
  id?: string;
  titulo: string;
  tipo: TipoColunaDraft;
  formatacao: string;
  opcoes: string[];
  multiplaSelecao: boolean;
  opcoesCondicionais: { opcao: string; formula: string }[];
  /** Cor de destaque por opção, alinhada por índice com `opcoes` ("" = sem cor). */
  coresOpcoes: string[];
  /** Cada opção vale um número fixo, referenciável em fórmulas como `{Coluna}`. */
  usaPontuacao: boolean;
  /** Pontos por opção (texto, alinhado por índice com `opcoes`; "" = sem). */
  pontuacoes: string[];
  /** A coluna aceita anexos (arquivos) na execução do exame. */
  permiteAnexo: boolean;
  valorIdeal: string;
  direcaoIdeal: DirecaoIdealDraft;
  formula: string;
};
export type CampoDraft = {
  id?: string;
  nome: string;
  repetivel: boolean;
  identificarMembro: boolean;
  colunas: ColunaDraft[];
};
export type SecaoDraft = { id?: string; nome: string; campos: CampoDraft[] };

function ehColunaNumerica(coluna: ColunaDraft): boolean {
  return (
    ehNumericaPreenchida(coluna.tipo) ||
    coluna.tipo === "CALCULADO" ||
    (coluna.tipo === "MULTIPLA_ESCOLHA" && coluna.usaPontuacao)
  );
}

/** Títulos com que a coluna é citada numa fórmula: nenhum se não é numérica, dois
 * (`X.Sistólica`, `X.Diastólica`) se é pressão arterial. */
function titulosCitaveis(coluna: ColunaDraft): string[] {
  const titulo = coluna.titulo.trim();
  if (!titulo) return [];
  if (ehPressaoArterial(coluna.tipo)) {
    return COMPONENTES_PRESSAO.map((componente) => tituloComponente(titulo, componente));
  }
  return ehColunaNumerica(coluna) ? [titulo] : [];
}

/** Referências (`Seção > Coluna`) que a fórmula de uma coluna pode usar (ver
 * src/lib/exame-formula.ts): colunas Número/Calculado/Pontuação de campos
 * não-repetíveis de todo o exame (antes ou depois) e as do próprio campo, mesmo
 * repetível — exceto a própria coluna. Seção ainda sem nome fica de fora. */
export function colunasReferenciaveis(
  secoes: SecaoDraft[],
  secaoIndex: number,
  campoIndex: number,
  colunaIndex: number,
): string[] {
  const nomes = new Map<string, string>();
  secoes.forEach((secao, si) =>
    secao.campos.forEach((campo, ci) =>
      campo.colunas.forEach((coluna, coi) => {
        const mesmoCampo = si === secaoIndex && ci === campoIndex;
        const propria = mesmoCampo && coi === colunaIndex;
        if (
          !propria &&
          (!campo.repetivel || mesmoCampo) &&
          secao.nome.trim()
        ) {
          for (const titulo of titulosCitaveis(coluna)) {
            const referencia = referenciaColuna(secao.nome, titulo);
            nomes.set(normalizarTitulo(referencia), referencia);
          }
        }
      }),
    ),
  );
  return [...nomes.values()];
}

/** Colunas Número/Calculado de campos não-repetíveis, como `Seção > Coluna`: as
 * chaves de busca possíveis de uma tabela de referência (além de Idade/Sexo). */
export function chavesDeTabelaDisponiveis(secoes: SecaoDraft[]): string[] {
  const nomes = new Map<string, string>();
  for (const secao of secoes) {
    if (!secao.nome.trim()) continue;
    for (const campo of secao.campos) {
      if (campo.repetivel) continue;
      for (const c of campo.colunas) {
        if (c.tipo === "MULTIPLA_ESCOLHA") continue;
        for (const titulo of titulosCitaveis(c)) {
          const referencia = referenciaColuna(secao.nome, titulo);
          nomes.set(normalizarTitulo(referencia), referencia);
        }
      }
    }
  }
  return [...nomes.values()];
}

/** O que `SOMA({...})` pode alcançar: `Seção > Coluna` de cada seção com nome e
 * `Coluna` sozinha (exame inteiro), incluindo campos repetíveis. */
export function alvosDeAgregacao(secoes: SecaoDraft[]): string[] {
  const porSecao = new Map<string, string>();
  const porColuna = new Map<string, string>();
  for (const secao of secoes) {
    for (const campo of secao.campos) {
      for (const coluna of campo.colunas) {
        for (const titulo of titulosCitaveis(coluna)) {
          porColuna.set(normalizarTitulo(titulo), titulo);
          if (secao.nome.trim()) {
            const alvo = `${secao.nome.trim()} > ${titulo}`;
            porSecao.set(normalizarTitulo(alvo), alvo);
          }
        }
      }
    }
  }
  return [...porSecao.values(), ...porColuna.values()];
}

function aplicarNasFormulas(
  coluna: ColunaDraft,
  renomear: (formula: string) => string,
): ColunaDraft {
  if (coluna.tipo === "CALCULADO" && coluna.formula) {
    return { ...coluna, formula: renomear(coluna.formula) };
  }
  if (coluna.tipo === "MULTIPLA_ESCOLHA" && coluna.opcoesCondicionais.length > 0) {
    return {
      ...coluna,
      opcoesCondicionais: coluna.opcoesCondicionais.map((c) => ({
        ...c,
        formula: renomear(c.formula),
      })),
    };
  }
  return coluna;
}

/** Alguma coluna numérica (fora a `exceto`) tem esse título — na seção `secaoIndex`,
 * ou em qualquer seção sem ela. */
function tituloEmUso(
  secoes: SecaoDraft[],
  titulo: string,
  secaoIndex?: number,
  exceto?: { secaoIndex: number; campoIndex: number; colunaIndex: number },
): boolean {
  const chave = normalizarTitulo(titulo);
  return secoes.some(
    (secao, si) =>
      (secaoIndex === undefined || si === secaoIndex) &&
      secao.campos.some((campo, ci) =>
        campo.colunas.some(
          (c, coi) =>
            !(exceto && si === exceto.secaoIndex && ci === exceto.campoIndex && coi === exceto.colunaIndex) &&
            titulosCitaveis(c).some((t) => normalizarTitulo(t) === chave),
        ),
      ),
  );
}

/** Outra coluna numérica ainda usa o título? Então a agregação por título segue
 * valendo para ela e não acompanha a renomeação. `secoes` já tem o título novo. */
export function tituloAindaEmUso(secoes: SecaoDraft[], titulo: string): boolean {
  return tituloEmUso(secoes, titulo);
}

type ExameRenomeavel = {
  secoes: SecaoDraft[];
  variaveis: VariavelExame[];
  tabelas: TabelaReferencia[];
};

type OrigemColuna = { secaoIndex: number; campoIndex: number; colunaIndex: number };

/**
 * Renomeia a coluna `origem` (de `antigo` para `novo`) em todo o exame: fórmulas e
 * condições das colunas, variáveis e chaves das tabelas. `exame.secoes` é o estado
 * de DEPOIS da renomeação (a coluna já com o título novo).
 *
 * A referência é `{Seção > Coluna}`, então só a seção da coluna é afetada. O escopo
 * de campo repetível continua: coluna repetível só é citada no próprio campo, e um
 * campo repetível da mesma seção com coluna própria de mesmo nome está citando a
 * dele. Agregações: `SOMA({Seção > Antigo})` acompanha se nenhuma outra coluna da
 * seção ainda usa o título; `SOMA({Antigo})`, se nenhuma do exame usa.
 */
export function renomearColunaNoExame<E extends ExameRenomeavel>(
  exame: E,
  origem: OrigemColuna,
  antigo: string,
  novo: string,
): E {
  const coluna =
    exame.secoes[origem.secaoIndex]?.campos[origem.campoIndex]?.colunas[origem.colunaIndex];
  if (!coluna || !ehPressaoArterial(coluna.tipo)) {
    return renomearTituloNoExame(exame, origem, antigo, novo);
  }
  if (!antigo.trim() || !novo.trim()) return exame;
  return COMPONENTES_PRESSAO.reduce(
    (atual, componente) =>
      renomearTituloNoExame(
        atual,
        origem,
        tituloComponente(antigo, componente),
        tituloComponente(novo, componente),
      ),
    exame,
  );
}

function renomearTituloNoExame<E extends ExameRenomeavel>(
  exame: E,
  origem: OrigemColuna,
  antigo: string,
  novo: string,
): E {
  const { secoes } = exame;
  const secao = secoes[origem.secaoIndex];
  if (!secao || !normalizarTitulo(antigo) || !novo.trim()) return exame;
  const nomeSecao = secao.nome;
  const origemRepetivel = !!secao.campos[origem.campoIndex]?.repetivel;
  const outraNaSecao = tituloEmUso(secoes, antigo, origem.secaoIndex, origem);
  const outraNoExame = tituloEmUso(secoes, antigo, undefined, origem);
  const agregacoes = { agregacaoDaSecao: !outraNaSecao, agregacaoDoExame: !outraNoExame };

  const chaveAntiga = normalizarTitulo(antigo);
  const comEscopo = (escopo: EscopoRenomeacao) => (formula: string) =>
    renomearColunaEmFormula(formula, nomeSecao, antigo, novo, escopo);

  const novasSecoes = secoes.map((s, si) => ({
    ...s,
    campos: s.campos.map((campo, ci) => {
      const ehOrigem = si === origem.secaoIndex && ci === origem.campoIndex;
      const temPropria =
        !ehOrigem &&
        si === origem.secaoIndex &&
        campo.repetivel &&
        campo.colunas.some((c) =>
          titulosCitaveis(c).some((t) => normalizarTitulo(t) === chaveAntiga),
        );
      const diretas = ehOrigem || (!origemRepetivel && !temPropria);
      return {
        ...campo,
        colunas: campo.colunas.map((coluna) =>
          aplicarNasFormulas(coluna, comEscopo({ diretas, ...agregacoes })),
        ),
      };
    }),
  }));

  // Variável não tem campo: se outra coluna da seção tem o título antigo, a
  // referência pode ser dela (ex. coluna própria de um campo repetível).
  const renomearVariavel = comEscopo({ diretas: !outraNaSecao, ...agregacoes });
  const variaveis = exame.variaveis.map((v) => ({ ...v, formula: renomearVariavel(v.formula) }));

  // Chave de tabela é sempre coluna não-repetível.
  const tabelas =
    origemRepetivel || outraNaSecao
      ? exame.tabelas
      : renomearChaveTabelas(
          exame.tabelas,
          referenciaColuna(nomeSecao, antigo),
          referenciaColuna(nomeSecao, novo),
        );

  return { ...exame, secoes: novasSecoes, variaveis, tabelas };
}

/**
 * Renomeia a seção `secaoIndex` (de `antigo` para `novo`) em todo o exame:
 * `{Antigo > Coluna}` vira `{Novo > Coluna}` nas referências diretas, agregações,
 * variáveis e chaves de tabela, para as colunas dessa seção. `exame.secoes` é o
 * estado de DEPOIS da renomeação. Se outra seção ainda se chama `antigo` e tem uma
 * coluna de mesmo título, a referência a esse título fica como está (é dela também).
 */
export function renomearSecaoNoExame<E extends ExameRenomeavel>(
  exame: E,
  secaoIndex: number,
  antigo: string,
  novo: string,
): E {
  const { secoes } = exame;
  const secao = secoes[secaoIndex];
  if (!secao || !normalizarTitulo(antigo) || !novo.trim()) return exame;
  const chaveAntiga = normalizarTitulo(antigo);
  const titulosDeOutras = new Set(
    secoes
      .filter((s, si) => si !== secaoIndex && normalizarTitulo(s.nome) === chaveAntiga)
      .flatMap((s) => s.campos.flatMap((c) => c.colunas))
      .flatMap(titulosCitaveis)
      .map(normalizarTitulo),
  );
  const titulos = [
    ...new Set(
      secao.campos
        .flatMap((c) => c.colunas)
        .flatMap(titulosCitaveis)
        .filter((t) => !titulosDeOutras.has(normalizarTitulo(t))),
    ),
  ];
  if (titulos.length === 0) return exame;
  const renomear = (formula: string) => renomearSecaoEmFormula(formula, antigo, novo, titulos);

  let tabelas = exame.tabelas;
  for (const titulo of titulos) {
    tabelas = renomearChaveTabelas(
      tabelas,
      referenciaColuna(antigo, titulo),
      referenciaColuna(novo, titulo),
    );
  }

  return {
    ...exame,
    secoes: secoes.map((s) => ({
      ...s,
      campos: s.campos.map((campo) => ({
        ...campo,
        colunas: campo.colunas.map((coluna) => aplicarNasFormulas(coluna, renomear)),
      })),
    })),
    variaveis: exame.variaveis.map((v) => ({ ...v, formula: renomear(v.formula) })),
    tabelas,
  };
}

/** Renomeia um nome sem seção (variável do exame, saída de tabela) em toda fórmula e
 * condição das colunas. */
export function renomearVariavelEmSecoes(
  secoes: SecaoDraft[],
  antigo: string,
  novo: string,
): SecaoDraft[] {
  const renomear = (formula: string) => renomearReferenciaFormula(formula, antigo, novo);
  return secoes.map((secao) => ({
    ...secao,
    campos: secao.campos.map((campo) => ({
      ...campo,
      colunas: campo.colunas.map((coluna) => aplicarNasFormulas(coluna, renomear)),
    })),
  }));
}

export type ExameDraft = {
  nome: string;
  descricao: string;
  tipo: "FISIOTERAPIA" | "EDUCACAO_FISICA";
  sombra: boolean;
  variaveis: VariavelExame[];
  tabelas: TabelaReferencia[];
  secoes: SecaoDraft[];
};

/** Id para item criado no formulário (seção/campo/coluna/tabela): estável desde
 * a criação, para o merge reconhecer o item antes e depois de gravado. */
export function novoIdLocal(): string {
  return crypto.randomUUID();
}

type ColunaBanco = {
  id: string;
  titulo: string;
  tipo: string;
  formatacao: string | null;
  opcoes: string[];
  multiplaSelecao: boolean;
  opcoesCondicionais: unknown;
  coresOpcoes: unknown;
  pontuacoes: unknown;
  permiteAnexo: boolean;
  valorIdeal: string | null;
  direcaoIdeal: string | null;
  formula: string | null;
};

type ExameBanco = {
  nome: string;
  descricao: string | null;
  tipo: "FISIOTERAPIA" | "EDUCACAO_FISICA";
  sombra: boolean;
  variaveis: unknown;
  tabelas: unknown;
  secoes: {
    id: string;
    nome: string;
    campos: {
      id: string;
      nome: string;
      repetivel: boolean;
      identificarMembro: boolean;
      colunas: ColunaBanco[];
    }[];
  }[];
};

/** Exame do banco (seções/campos/colunas já ordenados) → rascunho do form. A
 * coluna "Membro" fica de fora: é injetada pelo server. */
export function exameParaDraft(exame: ExameBanco): ExameDraft {
  return {
    nome: exame.nome,
    descricao: exame.descricao ?? "",
    tipo: exame.tipo,
    sombra: exame.sombra,
    variaveis: parseVariaveis(exame.variaveis),
    tabelas: parseTabelas(exame.tabelas),
    secoes: exame.secoes.map((secao) => ({
      id: secao.id,
      nome: secao.nome,
      campos: secao.campos.map((campo) => ({
        id: campo.id,
        nome: campo.nome,
        repetivel: campo.repetivel,
        identificarMembro: campo.identificarMembro,
        colunas: campo.colunas
          .filter((coluna) => coluna.tipo !== "MEMBRO")
          .map((coluna) => ({
            id: coluna.id,
            titulo: coluna.titulo,
            tipo: coluna.tipo as TipoColunaDraft,
            formatacao: coluna.formatacao ?? "",
            opcoes: coluna.opcoes,
            multiplaSelecao: coluna.multiplaSelecao,
            opcoesCondicionais: Array.isArray(coluna.opcoesCondicionais)
              ? (coluna.opcoesCondicionais as { opcao: string; formula: string }[])
              : [],
            coresOpcoes: coresPersistidasParaAlinhar(coluna.opcoes, coluna.coresOpcoes),
            usaPontuacao: parsePontuacoes(coluna.pontuacoes).length > 0,
            pontuacoes: pontuacoesPersistidasParaAlinhar(coluna.opcoes, coluna.pontuacoes),
            permiteAnexo: coluna.permiteAnexo,
            valorIdeal: coluna.valorIdeal ?? "",
            direcaoIdeal: (coluna.direcaoIdeal ?? "PROXIMO_IDEAL") as DirecaoIdealDraft,
            formula: coluna.formula ?? "",
          })),
      })),
    })),
  };
}
