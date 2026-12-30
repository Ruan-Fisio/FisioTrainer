import { parseGoniometriaValor } from "@/lib/goniometria";
import { ehNumericaPreenchida, formatarDorEva } from "@/lib/dor-eva";
import { ehPressaoArterial, formatarPressao } from "@/lib/pressao-arterial";
import { itensResultadoTeste, parseTestesEspeciaisValor } from "@/lib/teste-especial-valor";
import { formatarDataSemHora } from "@/lib/format";
import { formatarIdade } from "@/lib/idade";
import {
  faixaGrauIdeal,
  formatarGrauIdeal,
  type GrauIdeal,
} from "@/lib/goniometria-ideal";

export type ExameParaComparativo = {
  secoes: {
    id: string;
    nome: string;
    campos: {
      id: string;
      nome: string;
      repetivel: boolean;
      colunas: {
        id: string;
        titulo: string;
        tipo: string;
        formatacao: string | null;
        valorIdeal: string | null;
        direcaoIdeal: string | null;
        opcoes: string[];
        multiplaSelecao: boolean;
      }[];
    }[];
  }[];
};

export type ValorExecucao = { colunaId: string; valor: string; linha: number };

export type MovimentoIdeal = { nome: string } & GrauIdeal;

export type Classificacao = "proximo" | "moderado" | "distante";

export type LinhaComparativo = {
  chave: string;
  rotulo: string;
  lado: string | null;
  contexto: string | null;
  unidade: string | null;
  valorIdeal: string | null;
  avaliacaoValor: string | null;
  avaliacaoDist: number | null;
  avaliacaoNumero: number | null;
  retornoValor: string | null;
  retornoDist: number | null;
  retornoNumero: number | null;
  progresso: number | null;
  classificacaoAvaliacao: Classificacao | null;
  classificacaoRetorno: Classificacao | null;
  /** De qual coluna "de biblioteca" a linha veio (ausente nas colunas comuns). */
  origem?: "goniometria" | "teste_especial";
};

export type SecaoComparativo = {
  id: string;
  nome: string;
  linhas: LinhaComparativo[];
};

export type PacienteInfo = {
  nome: string;
  dataNascimento: Date | null;
  cpf: string | null;
  contato: string | null;
  endereco: string | null;
  objetivo: string | null;
  doencasPreexistentes: string | null;
  cirurgiasAnteriores: string | null;
  medicamentos: string | null;
  historicoClinico: string | null;
};

export type LinhaInfo = { label: string; valor: string };

/** `idade`: a congelada na execução impressa (individual) ou na mais recente (comparativo). */
export function montarDadosPaciente(paciente: PacienteInfo, idade: number | null): LinhaInfo[] {
  const idadeTexto = formatarIdade(idade);
  return [
    { label: "Nome", valor: paciente.nome },
    idadeTexto ? { label: "Idade", valor: idadeTexto } : null,
    paciente.dataNascimento
      ? {
          label: "Data de nascimento",
          valor: formatarDataSemHora(paciente.dataNascimento),
        }
      : null,
    paciente.cpf ? { label: "CPF", valor: paciente.cpf } : null,
    paciente.contato ? { label: "Contato", valor: paciente.contato } : null,
    paciente.endereco ? { label: "Endereço", valor: paciente.endereco } : null,
  ].filter((linha): linha is LinhaInfo => linha !== null);
}

export function montarHistoricoClinico(paciente: PacienteInfo): LinhaInfo[] {
  return [
    paciente.objetivo ? { label: "Objetivo", valor: paciente.objetivo } : null,
    paciente.doencasPreexistentes
      ? { label: "Doenças pré-existentes", valor: paciente.doencasPreexistentes }
      : null,
    paciente.cirurgiasAnteriores
      ? { label: "Cirurgias anteriores", valor: paciente.cirurgiasAnteriores }
      : null,
    paciente.medicamentos
      ? { label: "Medicamentos", valor: paciente.medicamentos }
      : null,
    paciente.historicoClinico
      ? { label: "Histórico clínico", valor: paciente.historicoClinico }
      : null,
  ].filter((linha): linha is LinhaInfo => linha !== null);
}

export function montarSessao(
  exameNome: string,
  avaliacaoData: string,
  retornoData: string,
): LinhaInfo[] {
  return [
    { label: "Exame", valor: exameNome },
    { label: "Data da avaliação", valor: avaliacaoData },
    { label: "Data do retorno", valor: retornoData },
  ];
}

export function montarSessaoIndividual(
  exameNome: string,
  tipo: "AVALIACAO" | "RETORNO",
  data: string,
): LinhaInfo[] {
  return [
    { label: "Exame", valor: exameNome },
    { label: "Tipo", valor: tipo === "AVALIACAO" ? "Avaliação" : "Retorno" },
    { label: "Data", valor: data },
  ];
}

export type ItemGrafico = {
  chave: string;
  rotulo: string;
  avaliacao: number | null;
  retorno: number | null;
};

export type GraficoSecao = {
  titulo: string;
  itens: ItemGrafico[];
  sufixo: string;
};

/** Itens por gráfico de barras deitadas antes de quebrar em "parte N de M" (web e PDF). */
export const ITENS_POR_GRAFICO_DEITADO = 12;

/** Valor escrito na ponta da barra: até 1 casa decimal, vírgula decimal. */
export function formatarNumeroGrafico(valor: number): string {
  const arredondado = Math.round(valor * 10) / 10;
  return String(Object.is(arredondado, -0) ? 0 : arredondado).replace(".", ",");
}

function chunk<T>(itens: T[], tamanho: number): T[][] {
  const grupos: T[][] = [];
  for (let i = 0; i < itens.length; i += tamanho) {
    grupos.push(itens.slice(i, i + tamanho));
  }
  return grupos;
}

export function graficosDaSecao(
  secao: SecaoComparativo,
  itensPorGrafico = 2,
): GraficoSecao[] {
  const itensGraficaveis = secao.linhas
    .filter((linha) => linha.avaliacaoNumero !== null || linha.retornoNumero !== null)
    .map((linha) => ({
      chave: linha.chave,
      rotulo: linha.lado ? `${linha.rotulo} (${linha.lado})` : linha.rotulo,
      avaliacao: linha.avaliacaoNumero,
      retorno: linha.retornoNumero,
    }));

  if (itensGraficaveis.length === 0) return [];

  const ehGoniometria = secao.linhas.some((linha) => linha.origem === "goniometria");
  const unidades = new Set(
    secao.linhas.map((linha) => linha.unidade).filter(Boolean),
  );
  // Testes especiais misturam EVA (sem unidade) e medida (cm) na mesma seção: a
  // unidade só vale se TODA linha do gráfico tiver a mesma.
  const temTeste = secao.linhas.some((linha) => linha.origem === "teste_especial");
  const todasComUnidade = secao.linhas
    .filter((linha) => linha.avaliacaoNumero !== null || linha.retornoNumero !== null)
    .every((linha) => linha.unidade);
  const sufixo = ehGoniometria
    ? "°"
    : unidades.size === 1 && (!temTeste || todasComUnidade)
      ? ` ${[...unidades][0]}`
      : "";

  return chunk(itensGraficaveis, itensPorGrafico).map((grupo, index, grupos) => ({
    titulo:
      grupos.length > 1
        ? `${secao.nome} (parte ${index + 1} de ${grupos.length})`
        : secao.nome,
    itens: grupo,
    sufixo,
  }));
}

function extrairNumeros(texto: string): number[] {
  // Lookbehind evita que o hífen de uma faixa como "60-100" seja lido
  // como sinal de negativo do segundo número (viraria 60 e -100).
  const matches = texto.match(/(?<!\d)-?\d+(?:[.,]\d+)?/g);
  if (!matches) return [];
  return matches.map((m) => parseFloat(m.replace(",", ".")));
}

export function parseNumero(texto: string | null | undefined): number | null {
  if (!texto) return null;
  const numeros = extrairNumeros(texto);
  return numeros.length > 0 ? numeros[0] : null;
}

export function parseFaixaIdeal(
  texto: string | null | undefined,
): { min: number; max: number } | null {
  if (!texto) return null;
  const numeros = extrairNumeros(texto);
  if (numeros.length === 0) return null;
  if (numeros.length === 1) return { min: numeros[0], max: numeros[0] };
  return { min: Math.min(...numeros), max: Math.max(...numeros) };
}

export function calcularDistancia(
  valor: number,
  faixa: { min: number; max: number },
): number {
  if (valor < faixa.min) return valor - faixa.min;
  if (valor > faixa.max) return valor - faixa.max;
  return 0;
}

/** Valor exibido no comparativo (Dor EVA ganha a classificação: "6 (Dor moderada)"). */
function textoDoValor(tipo: string, raw: string | null | undefined): string | null {
  if (!raw) return null;
  if (tipo === "DOR_EVA") return formatarDorEva(raw) || raw;
  if (ehPressaoArterial(tipo)) return formatarPressao(raw);
  return raw;
}

/**
 * Deriva um valor numérico "plotável" a partir de qualquer tipo de coluna,
 * mesmo quando o dado bruto é texto (ex: múltipla escolha de seleção única
 * vira a posição da opção escolhida na lista cadastrada, SIM_NAO vira 1/0).
 * Usado só para os gráficos consolidados — não afeta a distância/progresso
 * calculados para a tabela comparativa.
 */
export function numeroParaGrafico(
  tipo: string,
  opcoes: string[],
  multiplaSelecao: boolean,
  raw: string | null | undefined,
): number | null {
  if (!raw) return null;
  if (ehNumericaPreenchida(tipo) || tipo === "CALCULADO") return parseNumero(raw);
  if (tipo === "SIM_NAO") return raw === "Sim" ? 1 : raw === "Não" ? 0 : null;
  if (tipo === "MULTIPLA_ESCOLHA" && !multiplaSelecao) {
    const indice = opcoes.indexOf(raw);
    return indice >= 0 ? indice : null;
  }
  return null;
}

export function classificarDistancia(dist: number): Classificacao {
  const abs = Math.abs(dist);
  if (abs <= 5) return "proximo";
  if (abs <= 15) return "moderado";
  return "distante";
}

function calcularProgresso(
  direcao: string | null,
  avaliacaoValor: number,
  retornoValor: number,
  faixa: { min: number; max: number } | null,
): number | null {
  if (direcao === "MAIOR_MELHOR") return retornoValor - avaliacaoValor;
  if (direcao === "MENOR_MELHOR") return avaliacaoValor - retornoValor;
  if (!faixa) return null;
  const distAvaliacao = Math.abs(calcularDistancia(avaliacaoValor, faixa));
  const distRetorno = Math.abs(calcularDistancia(retornoValor, faixa));
  return distAvaliacao - distRetorno;
}

function valorMapPorChave(valores: ValorExecucao[]) {
  const mapa = new Map<string, string>();
  for (const v of valores) mapa.set(`${v.colunaId}::${v.linha}`, v.valor);
  return mapa;
}

function linhasDoCampo(
  campo: ExameParaComparativo["secoes"][number]["campos"][number],
  avaliacaoValores: ValorExecucao[],
  retornoValores: ValorExecucao[],
): number[] {
  if (!campo.repetivel) return [0];
  const colunaIds = new Set(campo.colunas.map((c) => c.id));
  const linhas = new Set<number>();
  for (const v of [...avaliacaoValores, ...retornoValores]) {
    if (colunaIds.has(v.colunaId)) linhas.add(v.linha);
  }
  return linhas.size > 0 ? Array.from(linhas).sort((a, b) => a - b) : [0];
}

const ORDEM_LADO = ["", "Esquerdo", "Direito", "Bilateral"];

/**
 * Coluna TESTE_ESPECIAL: uma linha por (teste, lado, campo da avaliação) —
 * "Teste de Neer — Resultado", "Teste de Neer — EVA"… O teste casa entre avaliação e
 * retorno pelo nome + lado. Progresso só na EVA (menos dor = melhora); EVA e medida
 * vão para o gráfico, Resultado e sim/não não (texto).
 */
function linhasTesteEspecial(
  chaveColuna: string,
  tituloColuna: string,
  avalRaw: string,
  retRaw: string,
): LinhaComparativo[] {
  const aval = parseTestesEspeciaisValor(avalRaw);
  const ret = parseTestesEspeciaisValor(retRaw);
  const chaveEntry = (e: { nome: string; lado?: string }) => `${e.nome}::${e.lado ?? ""}`;
  const chaves = Array.from(new Set([...aval.map(chaveEntry), ...ret.map(chaveEntry)])).sort(
    (a, b) => {
      const [nomeA, ladoA] = a.split("::");
      const [nomeB, ladoB] = b.split("::");
      if (nomeA !== nomeB) return nomeA.localeCompare(nomeB);
      return ORDEM_LADO.indexOf(ladoA) - ORDEM_LADO.indexOf(ladoB);
    },
  );

  const linhas: LinhaComparativo[] = [];
  for (const chaveTeste of chaves) {
    const avalEntry = aval.find((e) => chaveEntry(e) === chaveTeste);
    const retEntry = ret.find((e) => chaveEntry(e) === chaveTeste);
    const base = (avalEntry ?? retEntry)!;
    const avalItens = avalEntry ? itensResultadoTeste(avalEntry) : [];
    const retItens = retEntry ? itensResultadoTeste(retEntry) : [];
    // Campos da união (o teste pode ter ganhado/perdido campo entre uma execução e outra).
    const chavesCampo = Array.from(
      new Set([...avalItens.map((i) => i.chave), ...retItens.map((i) => i.chave)]),
    );

    for (const chaveCampo of chavesCampo) {
      const a = avalItens.find((i) => i.chave === chaveCampo);
      const r = retItens.find((i) => i.chave === chaveCampo);
      const item = (a ?? r)!;
      const progresso =
        item.tipo === "eva" && a?.numero != null && r?.numero != null
          ? a.numero - r.numero
          : null;
      linhas.push({
        chave: `${chaveColuna}::${chaveTeste}::${chaveCampo}`,
        rotulo: `${base.nome} — ${item.rotulo}`,
        lado: base.lado || null,
        contexto: tituloColuna,
        unidade: item.unidade,
        valorIdeal: null,
        avaliacaoValor: a?.texto ?? null,
        avaliacaoDist: null,
        avaliacaoNumero: a?.numero ?? null,
        retornoValor: r?.texto ?? null,
        retornoDist: null,
        retornoNumero: r?.numero ?? null,
        progresso,
        classificacaoAvaliacao: null,
        classificacaoRetorno: null,
        origem: "teste_especial",
      });
    }
  }
  return linhas;
}

export function montarComparativo(
  exame: ExameParaComparativo,
  avaliacaoValores: ValorExecucao[],
  retornoValores: ValorExecucao[],
  movimentos: MovimentoIdeal[],
): SecaoComparativo[] {
  const avalMap = valorMapPorChave(avaliacaoValores);
  const retMap = valorMapPorChave(retornoValores);
  const movimentoPorNome = new Map(movimentos.map((m) => [m.nome, m]));

  const secoesResultado: SecaoComparativo[] = [];

  for (const secao of exame.secoes) {
    const linhas: LinhaComparativo[] = [];

    for (const campo of secao.campos) {
      const numerosLinha = linhasDoCampo(campo, avaliacaoValores, retornoValores);

      for (const linha of numerosLinha) {
        const sufixoEntrada =
          campo.repetivel && numerosLinha.length > 1
            ? ` (entrada ${numerosLinha.indexOf(linha) + 1})`
            : "";

        for (const coluna of campo.colunas) {
          const chave = `${coluna.id}::${linha}`;
          const avalRaw = avalMap.get(chave) ?? "";
          const retRaw = retMap.get(chave) ?? "";

          if (coluna.tipo === "GONIOMETRIA") {
            const avalEntries = parseGoniometriaValor(avalRaw);
            const retEntries = parseGoniometriaValor(retRaw);
            const chaveEntry = (e: { nome: string; lado?: string }) =>
              `${e.nome}::${e.lado ?? ""}`;
            const ordemLado = ["", "Esquerdo", "Direito", "Bilateral"];
            const chavesMovimento = Array.from(
              new Set([
                ...avalEntries.map(chaveEntry),
                ...retEntries.map(chaveEntry),
              ]),
            ).sort((a, b) => {
              const [nomeA, ladoA] = a.split("::");
              const [nomeB, ladoB] = b.split("::");
              if (nomeA !== nomeB) return nomeA.localeCompare(nomeB);
              return ordemLado.indexOf(ladoA) - ordemLado.indexOf(ladoB);
            });

            for (const chaveMovimento of chavesMovimento) {
              const avalEntry = avalEntries.find(
                (e) => chaveEntry(e) === chaveMovimento,
              );
              const retEntry = retEntries.find(
                (e) => chaveEntry(e) === chaveMovimento,
              );
              const nome = (avalEntry ?? retEntry)!.nome;
              const lado = (avalEntry ?? retEntry)!.lado;
              const movimento = movimentoPorNome.get(nome);
              const idealTexto = movimento ? formatarGrauIdeal(movimento) : null;
              // Dentro da faixa ideal = 0; abaixo = negativo; acima = positivo.
              const faixa = movimento ? faixaGrauIdeal(movimento) : null;
              const avalNum = parseNumero(avalEntry?.grauAlcancado);
              const retNum = parseNumero(retEntry?.grauAlcancado);
              const avalDist =
                faixa && avalNum !== null ? calcularDistancia(avalNum, faixa) : null;
              const retDist =
                faixa && retNum !== null ? calcularDistancia(retNum, faixa) : null;
              const progresso =
                avalDist !== null && retDist !== null
                  ? Math.abs(avalDist) - Math.abs(retDist)
                  : null;

              linhas.push({
                chave: `${chave}::${chaveMovimento}`,
                rotulo: nome,
                lado: lado || null,
                contexto: coluna.titulo,
                unidade: null,
                valorIdeal: idealTexto,
                avaliacaoValor: avalEntry?.grauAlcancado || null,
                avaliacaoDist: avalDist,
                avaliacaoNumero: avalNum,
                retornoValor: retEntry?.grauAlcancado || null,
                retornoDist: retDist,
                retornoNumero: retNum,
                progresso,
                classificacaoAvaliacao:
                  avalDist !== null ? classificarDistancia(avalDist) : null,
                classificacaoRetorno:
                  retDist !== null ? classificarDistancia(retDist) : null,
                origem: "goniometria",
              });
            }
            continue;
          }

          if (coluna.tipo === "TESTE_ESPECIAL") {
            linhas.push(...linhasTesteEspecial(chave, coluna.titulo, avalRaw, retRaw));
            continue;
          }

          if (!avalRaw && !retRaw) continue;

          const rotulo = campo.nome
            ? `${campo.nome} — ${coluna.titulo}${sufixoEntrada}`
            : `${coluna.titulo}${sufixoEntrada}`;

          let avalDist: number | null = null;
          let retDist: number | null = null;
          let progresso: number | null = null;
          const numerica = ehNumericaPreenchida(coluna.tipo) || coluna.tipo === "CALCULADO";
          const faixa = numerica ? parseFaixaIdeal(coluna.valorIdeal) : null;

          const avalNumGrafico = numeroParaGrafico(
            coluna.tipo,
            coluna.opcoes,
            coluna.multiplaSelecao,
            avalRaw,
          );
          const retNumGrafico = numeroParaGrafico(
            coluna.tipo,
            coluna.opcoes,
            coluna.multiplaSelecao,
            retRaw,
          );

          if (faixa) {
            avalDist =
              avalNumGrafico !== null
                ? calcularDistancia(avalNumGrafico, faixa)
                : null;
            retDist =
              retNumGrafico !== null
                ? calcularDistancia(retNumGrafico, faixa)
                : null;
            progresso =
              avalNumGrafico !== null && retNumGrafico !== null
                ? calcularProgresso(
                    coluna.direcaoIdeal,
                    avalNumGrafico,
                    retNumGrafico,
                    faixa,
                  )
                : null;
          }

          linhas.push({
            chave,
            rotulo,
            lado: null,
            contexto: null,
            unidade: coluna.formatacao,
            valorIdeal: numerica ? coluna.valorIdeal : null,
            avaliacaoValor: textoDoValor(coluna.tipo, avalRaw),
            avaliacaoDist: avalDist,
            avaliacaoNumero: avalNumGrafico,
            retornoValor: textoDoValor(coluna.tipo, retRaw),
            retornoDist: retDist,
            retornoNumero: retNumGrafico,
            progresso,
            classificacaoAvaliacao:
              avalDist !== null ? classificarDistancia(avalDist) : null,
            classificacaoRetorno:
              retDist !== null ? classificarDistancia(retDist) : null,
          });
        }
      }
    }

    if (linhas.length > 0) {
      secoesResultado.push({ id: secao.id, nome: secao.nome, linhas });
    }
  }

  return secoesResultado;
}

/**
 * Relatório de uma única execução (impressão individual): mesmo formato do
 * comparativo, com os valores da execução no lugar da "avaliação" e nenhum
 * retorno — só entram campos preenchidos, e os campos de retorno/progresso
 * ficam nulos.
 */
export function montarRelatorioIndividual(
  exame: ExameParaComparativo,
  valores: ValorExecucao[],
  movimentos: MovimentoIdeal[],
): SecaoComparativo[] {
  return montarComparativo(exame, valores, [], movimentos);
}
