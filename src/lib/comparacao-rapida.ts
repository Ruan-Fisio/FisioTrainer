import {
  calcularColunas,
  calcularLinhasRepetiveis,
  chaveLinha,
  formatarNumeroFormula,
  type DadosPacienteFormula,
  type VariavelExame,
} from "@/lib/exame-formula";
import { ehNumericaPreenchida } from "@/lib/dor-eva";
import {
  COMPONENTES_PRESSAO,
  ehPressaoArterial,
  UNIDADE_PRESSAO,
  valorComponente,
} from "@/lib/pressao-arterial";
import { parsePontuacoes } from "@/lib/pontuacao-opcao";
import { parseGoniometriaValor } from "@/lib/goniometria";
import { parseNumero } from "@/lib/relatorio-comparativo";
import { itensResultadoTeste, parseTestesEspeciaisValor } from "@/lib/teste-especial-valor";

export type ComparacaoRapidaColuna = {
  id: string;
  titulo: string;
  ordem: number;
  tipo: string;
  formatacao?: string | null;
  multiplaSelecao: boolean;
  /** `ExameCampoColuna.coresOpcoes` (Json); opcional — sem cor = sem destaque. */
  coresOpcoes?: unknown;
};

export type ComparacaoRapidaCampo = {
  id: string;
  nome: string;
  ordem: number;
  repetivel: boolean;
  colunas: ComparacaoRapidaColuna[];
};

export type ComparacaoRapidaSecao = {
  id: string;
  nome: string;
  ordem: number;
  campos: ComparacaoRapidaCampo[];
};

export type ComparacaoRapidaExame = {
  secoes: ComparacaoRapidaSecao[];
};

export type ComparacaoRapidaValor = {
  colunaId: string;
  linha: number;
  valor: string;
};

export type ComparacaoRapidaExecucao = {
  id: string;
  valores: ComparacaoRapidaValor[];
};

export type LinhaComparacaoRapida = {
  campoId: string;
  campoNome: string;
  linha: number;
  repetivel: boolean;
  coluna: ComparacaoRapidaColuna;
  valoresPorExecucaoId: Map<string, string | undefined>;
};

export type SecaoComparacaoRapida = {
  id: string;
  nome: string;
  linhas: LinhaComparacaoRapida[];
};

function linhasDoCampo(
  campo: ComparacaoRapidaCampo,
  execucoes: ComparacaoRapidaExecucao[],
): number[] {
  if (!campo.repetivel) return [0];

  const colunaIds = new Set(campo.colunas.map((c) => c.id));
  const linhas = new Set<number>();
  for (const execucao of execucoes) {
    for (const v of execucao.valores) {
      if (colunaIds.has(v.colunaId)) linhas.add(v.linha);
    }
  }

  return linhas.size > 0 ? Array.from(linhas).sort((a, b) => a - b) : [0];
}

export type ExameParaCalculo = {
  secoes: {
    /** Alvo de `SOMA({Seção > Coluna})`. */
    nome?: string;
    campos: {
      repetivel: boolean;
      colunas: {
        id: string;
        titulo: string;
        tipo: string;
        formula?: string | null;
        opcoes?: string[];
        multiplaSelecao?: boolean;
        /** `ExameCampoColuna.pontuacoes` (Json). */
        pontuacoes?: unknown;
      }[];
    }[];
  }[];
};

/**
 * Colunas CALCULADO nunca são gravadas (ver `exame-formula.ts`), então a
 * comparação — que só enxerga `ExameExecucaoValor` — as mostraria vazias.
 * Recalcula cada coluna calculada, execução por execução (mesma regra do
 * detalhe da execução), e devolve os valores com ela acrescentada na linha
 * dela (0, ou cada entrada em campo repetível), já formatada. Cálculo com erro (dado de origem faltando) fica sem valor.
 * `{Idade}` de cada execução é a idade congelada nela (`idadeDaExecucao`), não a de hoje.
 */
export function acrescentarValoresCalculados<
  E extends { valores: ComparacaoRapidaValor[] },
>(
  exame: ExameParaCalculo,
  execucoes: E[],
  /** Dados do paciente para `{Idade}`/`{Sexo}` — um objeto para todas as execuções ou
   * uma função por execução (cada uma tem a sua idade congelada). */
  paciente?: DadosPacienteFormula | null | ((execucao: E) => DadosPacienteFormula | null),
  variaveis?: VariavelExame[],
): E[] {
  const colunas = exame.secoes.flatMap((secao, secaoIndex) =>
    secao.campos.flatMap((campo, campoIndex) =>
      campo.colunas.map((coluna) => ({
        id: coluna.id,
        titulo: coluna.titulo,
        tipo: coluna.tipo,
        formula: coluna.formula,
        repetivel: campo.repetivel,
        campoId: `${secaoIndex}-${campoIndex}`,
        secao: secao.nome,
        opcoes: coluna.opcoes,
        multiplaSelecao: coluna.multiplaSelecao,
        pontuacoes: parsePontuacoes(coluna.pontuacoes),
      })),
    ),
  );
  if (!colunas.some((c) => c.tipo === "CALCULADO")) return execucoes;
  const campoPorColuna = new Map(
    colunas.filter((c) => c.repetivel).map((c) => [c.id, c.campoId]),
  );

  return execucoes.map((execucao) => {
    const brutos = new Map(
      execucao.valores
        .filter((v) => v.linha === 0)
        .map((v) => [v.colunaId, v.valor]),
    );
    const brutosPorLinha = new Map(
      execucao.valores.map((v) => [chaveLinha(v.colunaId, v.linha), v.valor]),
    );
    const linhasPorCampo = new Map<string, Set<number>>();
    for (const v of execucao.valores) {
      const campoId = campoPorColuna.get(v.colunaId);
      if (campoId === undefined) continue;
      const linhas = linhasPorCampo.get(campoId) ?? new Set<number>();
      linhas.add(v.linha);
      linhasPorCampo.set(campoId, linhas);
    }
    const linhasDoCampoRepetivel = (campoId: string) => [
      ...(linhasPorCampo.get(campoId) ?? [0]),
    ];
    const valorDaLinha = (colunaId: string, linha: number) =>
      brutosPorLinha.get(chaveLinha(colunaId, linha));

    const { calculados, valoresDoExame } = calcularColunas(
      colunas,
      (colunaId) => brutos.get(colunaId),
      typeof paciente === "function" ? paciente(execucao) : paciente,
      variaveis,
      { linhasDoCampo: linhasDoCampoRepetivel, valor: valorDaLinha },
    );

    const extras: ComparacaoRapidaValor[] = [];
    for (const [colunaId, resultado] of calculados) {
      if ("valor" in resultado) {
        extras.push({ colunaId, linha: 0, valor: formatarNumeroFormula(resultado.valor) });
      }
    }

    const porLinha = calcularLinhasRepetiveis(
      colunas,
      linhasDoCampoRepetivel,
      valorDaLinha,
      valoresDoExame,
      variaveis,
    );
    for (const coluna of colunas) {
      if (!coluna.repetivel || coluna.tipo !== "CALCULADO") continue;
      for (const linha of linhasDoCampoRepetivel(coluna.campoId)) {
        const resultado = porLinha.calculados.get(chaveLinha(coluna.id, linha));
        if (resultado && "valor" in resultado) {
          extras.push({
            colunaId: coluna.id,
            linha,
            valor: formatarNumeroFormula(resultado.valor),
          });
        }
      }
    }
    return { ...execucao, valores: [...execucao.valores, ...extras] };
  });
}

/**
 * Organiza os valores brutos de N execuções (Avaliação + Retornos) do mesmo
 * exame numa lista de linhas por seção, uma linha por (campo, linha, coluna) —
 * pronta pra desenhar uma tabela com colunas = execuções. Não formata o
 * valor (isso fica pro renderer de cada tipo de coluna).
 */
export function montarLinhasComparacaoRapida(
  exame: ComparacaoRapidaExame,
  execucoes: ComparacaoRapidaExecucao[],
): SecaoComparacaoRapida[] {
  const valorPorChaveExecucao = new Map<string, Map<string, string>>();
  for (const execucao of execucoes) {
    const chave = new Map<string, string>();
    for (const v of execucao.valores) {
      chave.set(`${v.colunaId}::${v.linha}`, v.valor);
    }
    valorPorChaveExecucao.set(execucao.id, chave);
  }

  return exame.secoes.map((secao) => {
    const linhas: LinhaComparacaoRapida[] = [];

    for (const campo of secao.campos) {
      const linhasDoCampoAtual = linhasDoCampo(campo, execucoes);
      for (const linha of linhasDoCampoAtual) {
        for (const coluna of campo.colunas) {
          const valoresPorExecucaoId = new Map<string, string | undefined>();
          for (const execucao of execucoes) {
            const valor = valorPorChaveExecucao
              .get(execucao.id)
              ?.get(`${coluna.id}::${linha}`);
            valoresPorExecucaoId.set(execucao.id, valor);
          }

          linhas.push({
            campoId: campo.id,
            campoNome: campo.nome,
            linha,
            repetivel: campo.repetivel,
            coluna,
            valoresPorExecucaoId,
          });
        }
      }
    }

    return { id: secao.id, nome: secao.nome, linhas };
  });
}

/** Quantos campos já vêm marcados para o gráfico; o usuário pode marcar quantos quiser. */
export const CAMPOS_GRAFICO_PADRAO = 4;

export type ResumoSerie = {
  inicial: number;
  final: number;
  delta: number;
  /** null quando o valor inicial é 0 (percentual indefinido). */
  percentual: number | null;
  direcao: "alta" | "queda" | "estavel";
};

/**
 * Variação entre o primeiro e o último valor preenchido da série — alimenta
 * o painel "Evolução no período" do card. null se há menos de 2 valores.
 */
export function resumirSerie(pontos: { valor: number | null }[]): ResumoSerie | null {
  const valores = pontos.map((p) => p.valor).filter((v): v is number => v !== null);
  if (valores.length < 2) return null;

  const inicial = valores[0];
  const final = valores[valores.length - 1];
  const delta = Math.round((final - inicial) * 100) / 100;
  const percentual =
    inicial === 0 ? null : Math.round(((final - inicial) / Math.abs(inicial)) * 100);

  return {
    inicial,
    final,
    delta,
    percentual,
    direcao: delta > 0 ? "alta" : delta < 0 ? "queda" : "estavel",
  };
}

export type SerieNumericaPonto = {
  execucaoId: string;
  valor: number | null;
};

export type SerieNumerica = {
  /** Seção de origem — o gráfico da série fica logo abaixo da tabela dela. */
  secaoId: string;
  chave: string;
  titulo: string;
  unidade: string | null;
  pontos: SerieNumericaPonto[];
};

/**
 * Extrai, das linhas já montadas por `montarLinhasComparacaoRapida`, uma
 * série por coluna do tipo NUMERO ou CALCULADO — pra desenhar um gráfico de linha da
 * evolução daquele valor ao longo das execuções selecionadas. Ignora
 * colunas sem nenhum valor numérico em nenhuma execução (nada pra
 * mostrar). Não usa `numeroParaGrafico` (que também deriva número de
 * SIM_NAO/múltipla escolha) — aqui só o que é literalmente numérico.
 */
export function montarSeriesNumericas(
  secoes: SecaoComparacaoRapida[],
  execucaoIds: string[],
): SerieNumerica[] {
  const series: SerieNumerica[] = [];

  for (const secao of secoes) {
    for (const linha of secao.linhas) {
      if (linha.coluna.tipo === "TESTE_ESPECIAL") {
        series.push(...seriesTesteEspecial(secao.id, linha, execucaoIds));
        continue;
      }
      if (linha.coluna.tipo === "GONIOMETRIA") {
        series.push(...seriesGoniometria(secao.id, linha, execucaoIds));
        continue;
      }
      if (ehPressaoArterial(linha.coluna.tipo)) {
        series.push(...seriesPressao(secao.id, linha, execucaoIds));
        continue;
      }
      if (!ehNumericaPreenchida(linha.coluna.tipo) && linha.coluna.tipo !== "CALCULADO") continue;

      const pontos = execucaoIds.map((execucaoId) => ({
        execucaoId,
        valor: parseNumero(linha.valoresPorExecucaoId.get(execucaoId)),
      }));

      if (pontos.every((p) => p.valor === null)) continue;

      series.push({
        secaoId: secao.id,
        chave: `${linha.coluna.id}::${linha.linha}`,
        titulo: tituloDaLinha(linha, linha.coluna.titulo),
        unidade: linha.coluna.formatacao ?? null,
        pontos,
      });
    }
  }

  return series;
}

function tituloDaLinha(linha: LinhaComparacaoRapida, tituloColuna: string): string {
  const titulo = linha.campoNome ? `${linha.campoNome} — ${tituloColuna}` : tituloColuna;
  return linha.repetivel ? `${titulo} (Entrada ${linha.linha + 1})` : titulo;
}

/** Coluna PRESSAO_ARTERIAL: uma série para a sistólica e outra para a diastólica. */
function seriesPressao(
  secaoId: string,
  linha: LinhaComparacaoRapida,
  execucaoIds: string[],
): SerieNumerica[] {
  return COMPONENTES_PRESSAO.map((componente) => ({
    secaoId,
    chave: `${linha.coluna.id}::${linha.linha}::${componente}`,
    titulo: tituloDaLinha(linha, `${linha.coluna.titulo} (${componente.toLowerCase()})`),
    unidade: linha.coluna.formatacao || UNIDADE_PRESSAO,
    pontos: execucaoIds.map((execucaoId) => ({
      execucaoId,
      valor: valorComponente(linha.valoresPorExecucaoId.get(execucaoId), componente),
    })),
  })).filter((serie) => serie.pontos.some((p) => p.valor !== null));
}

/** Nome + lado, para casar o mesmo item (teste/movimento) entre execuções. */
type ItemComLado = { nome: string; lado?: string };

function itensDistintos(listas: ItemComLado[][]): ItemComLado[] {
  const vistos = new Map<string, ItemComLado>();
  for (const lista of listas) {
    for (const item of lista) {
      const chave = `${item.nome}::${item.lado ?? ""}`;
      if (!vistos.has(chave)) vistos.set(chave, { nome: item.nome, lado: item.lado || undefined });
    }
  }
  return [...vistos.values()];
}

/**
 * Chave de série de um item dentro da coluna. O nome vai codificado: as chaves
 * escolhidas seguem para o PDF separadas por vírgula (e nome pode ter vírgula).
 */
function chaveItem(linha: LinhaComparacaoRapida, item: ItemComLado, sufixo: string) {
  return `${linha.coluna.id}::${linha.linha}::${encodeURIComponent(item.nome)}::${item.lado ?? ""}::${sufixo}`;
}

function rotuloItem(item: ItemComLado) {
  return item.lado ? `${item.nome} (${item.lado})` : item.nome;
}

/**
 * Coluna TESTE_ESPECIAL: uma série por teste + lado para cada campo numérico
 * (EVA, medida). Resultado e sim/não são texto e ficam só na tabela.
 */
function seriesTesteEspecial(
  secaoId: string,
  linha: LinhaComparacaoRapida,
  execucaoIds: string[],
): SerieNumerica[] {
  const porExecucao = execucaoIds.map((id) =>
    parseTestesEspeciaisValor(linha.valoresPorExecucaoId.get(id) ?? ""),
  );
  const series: SerieNumerica[] = [];
  for (const teste of itensDistintos(porExecucao)) {
    const doTeste = porExecucao.map((lista) =>
      lista.find((e) => e.nome === teste.nome && (e.lado || undefined) === teste.lado),
    );
    const itensPorExecucao = doTeste.map((e) => (e ? itensResultadoTeste(e) : []));
    const camposNumericos = itensDistintosPorChave(itensPorExecucao.flat()).filter(
      (item) => item.tipo === "eva" || item.tipo === "numero",
    );
    for (const campo of camposNumericos) {
      const pontos = execucaoIds.map((execucaoId, i) => ({
        execucaoId,
        valor: itensPorExecucao[i].find((item) => item.chave === campo.chave)?.numero ?? null,
      }));
      if (pontos.every((p) => p.valor === null)) continue;
      series.push({
        secaoId,
        chave: chaveItem(linha, teste, campo.chave),
        titulo: `${rotuloItem(teste)} — ${campo.tipo === "eva" ? "Dor (EVA)" : "Medida"}`,
        unidade: campo.unidade,
        pontos,
      });
    }
  }
  return series;
}

function itensDistintosPorChave<T extends { chave: string }>(itens: T[]): T[] {
  const porChave = new Map<string, T>();
  for (const item of itens) if (!porChave.has(item.chave)) porChave.set(item.chave, item);
  return [...porChave.values()];
}

/** Coluna GONIOMETRIA: uma série por movimento + lado, com o grau alcançado. */
function seriesGoniometria(
  secaoId: string,
  linha: LinhaComparacaoRapida,
  execucaoIds: string[],
): SerieNumerica[] {
  const porExecucao = execucaoIds.map((id) =>
    parseGoniometriaValor(linha.valoresPorExecucaoId.get(id) ?? ""),
  );
  const series: SerieNumerica[] = [];
  for (const movimento of itensDistintos(porExecucao)) {
    const pontos = execucaoIds.map((execucaoId, i) => ({
      execucaoId,
      valor: parseNumero(
        porExecucao[i].find(
          (e) => e.nome === movimento.nome && (e.lado || undefined) === movimento.lado,
        )?.grauAlcancado,
      ),
    }));
    if (pontos.every((p) => p.valor === null)) continue;
    series.push({
      secaoId,
      chave: chaveItem(linha, movimento, "grau"),
      titulo: rotuloItem(movimento),
      unidade: "graus",
      pontos,
    });
  }
  return series;
}

/**
 * Filtra as séries pelas chaves escolhidas, na ordem da escolha, sem limite
 * de quantidade. `chaves` null = sem filtro (todas as séries).
 */
export function filtrarSeriesPorChaves(
  series: SerieNumerica[],
  chaves: string[] | null,
): SerieNumerica[] {
  if (chaves === null) return series;
  const porChave = new Map(series.map((s) => [s.chave, s]));
  const escolhidas: SerieNumerica[] = [];
  for (const chave of chaves) {
    const serie = porChave.get(chave);
    if (serie && !escolhidas.includes(serie)) escolhidas.push(serie);
  }
  return escolhidas;
}

/**
 * Agrupa as séries por seção (gráfico logo abaixo da tabela da seção),
 * preservando a ordem recebida dentro de cada seção.
 */
export function seriesPorSecao(series: SerieNumerica[]): Map<string, SerieNumerica[]> {
  const grupos = new Map<string, SerieNumerica[]>();
  for (const serie of series) {
    const grupo = grupos.get(serie.secaoId);
    if (grupo) grupo.push(serie);
    else grupos.set(serie.secaoId, [serie]);
  }
  return grupos;
}
