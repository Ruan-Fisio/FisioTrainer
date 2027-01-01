import { cloneElement, type ReactElement } from "react";
import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import { describe, expect, it } from "vitest";
import type { LinhaComparativo } from "@/lib/relatorio-comparativo";
import { ComparacaoRapidaPdfDocument } from "./comparacao-rapida-documento";
import { EvolucaoPdfDocument } from "./evolucao-documento";
import { RelatorioPdfDocument, type RelatorioPdfProps } from "./relatorio-documento";

type No = {
  type: string;
  props?: { fixed?: boolean };
  box?: { top: number; left: number; width: number; height: number };
  lines?: { string: string; box: { height: number } }[];
  children?: No[];
};
type TextoPosicionado = {
  texto: string;
  topo: number;
  base: number;
  esquerda: number;
  direita: number;
};

const LIMITE_CONTEUDO = 842 - 48;

function coletar(no: No, x: number, y: number, saida: TextoPosicionado[]) {
  if (no.props?.fixed) return;
  const esquerda = x + (no.box?.left ?? 0);
  const topo = y + (no.box?.top ?? 0);
  if (no.type === "TEXT" && no.lines?.length) {
    saida.push({
      texto: no.lines.map((l) => l.string).join(""),
      topo,
      // Altura real do texto, não a da caixa (que é a que era espremida).
      base: topo + no.lines.reduce((t, l) => t + l.box.height, 0),
      esquerda,
      direita: esquerda + (no.box?.width ?? 0),
    });
    return;
  }
  for (const filho of no.children ?? []) coletar(filho, esquerda, topo, saida);
}

async function paginasDe(documento: ReactElement): Promise<TextoPosicionado[][]> {
  let layout: No | undefined;
  await renderToBuffer(
    cloneElement(documento as ReactElement<DocumentProps>, {
      onRender: (params: unknown) => {
        layout = (params as { _INTERNAL__LAYOUT__DATA_: No })._INTERNAL__LAYOUT__DATA_;
      },
    } as DocumentProps),
  );
  return layout!.children!.map((pagina) => {
    const textos: TextoPosicionado[] = [];
    for (const filho of pagina.children ?? []) coletar(filho, 0, 0, textos);
    return textos;
  });
}

function problemas(paginas: TextoPosicionado[][]): string[] {
  const TOLERANCIA = 1;
  return paginas.flatMap((textos, p) =>
    textos.flatMap((a, i) => [
      ...(a.base > LIMITE_CONTEUDO + TOLERANCIA ? [`p${p + 1}: "${a.texto}" passa do rodapé`] : []),
      ...textos
        .slice(i + 1)
        .filter(
          (b) =>
            Math.min(a.base, b.base) - Math.max(a.topo, b.topo) > TOLERANCIA &&
            Math.min(a.direita, b.direita) - Math.max(a.esquerda, b.esquerda) > TOLERANCIA,
        )
        .map((b) => `p${p + 1}: "${a.texto}" sobre "${b.texto}"`),
    ]),
  );
}

function tudo(paginas: TextoPosicionado[][]) {
  return paginas.flat().map((t) => t.texto).join(" ");
}

const LONGO =
  "Mecânica. Sobrecarga, movimentos repetitivos e alterações biomecânicas. Inflamatória. ".repeat(3);

function linha(i: number, extra: Partial<LinhaComparativo> = {}): LinhaComparativo {
  return {
    chave: `l${i}`,
    rotulo:
      i % 5 === 0
        ? `PERIMETRIA E TEMPERATURA — Observações adicionais do membro avaliado (entrada ${i})`
        : `Dor (entrada ${i})`,
    lado: null,
    contexto: null,
    unidade: null,
    valorIdeal: null,
    avaliacaoValor: i % 7 === 0 ? LONGO : `valor${i}`,
    avaliacaoDist: null,
    avaliacaoNumero: null,
    retornoValor: null,
    retornoDist: null,
    retornoNumero: null,
    progresso: null,
    classificacaoAvaliacao: null,
    classificacaoRetorno: null,
    ...extra,
  };
}

const profissional = { nome: "Profissional Teste", cref: "1", crefito: "2" };

function relatorio(props: Partial<RelatorioPdfProps>) {
  return RelatorioPdfDocument({
    titulo: "Relatório",
    pacienteNome: "Paciente Teste",
    dadosPaciente: [{ label: "Nome", valor: "Paciente Teste" }],
    historico: [],
    sessao: [],
    secoes: [],
    series: [{ rotulo: "Avaliação", tipo: "avaliacao" }],
    temLinhaComIdeal: false,
    geradoEm: "01/01/2026",
    modo: "individual",
    profissional,
    ...props,
  });
}

describe("PDFs se adaptam ao tamanho do texto", () => {
  // Varia a quantidade de linhas para o fim do conteúdo cair em pontos diferentes da página.
  it.each([3, 12, 20, 26, 33, 47, 60])("relatório: seção com %i linhas", async (total) => {
    const linhas = Array.from({ length: total }, (_, i) => linha(i + 1));
    const paginas = await paginasDe(
      relatorio({
        secoes: [
          { id: "a", nome: "SEÇÃO A", linhas },
          { id: "b", nome: "SEÇÃO B", linhas },
        ],
      }),
    );
    expect(problemas(paginas)).toEqual([]);
    expect(tudo(paginas)).toContain(`(entrada ${total})`);
    expect(tudo(paginas)).toContain("Profissional Teste");
    // O título da seção nunca fica sozinho no pé da página.
    for (const textos of paginas) expect(textos.at(-1)?.texto).not.toMatch(/^(SEÇÃO|Campo|Valor)/);
  });

  it("relatório comparativo: 7 colunas com palavra sem espaço e valores longos", async () => {
    const linhas = Array.from({ length: 30 }, (_, i) =>
      linha(i + 1, {
        valorIdeal: "0–80",
        avaliacaoValor: i % 2 ? "Inconclusivo" : "x".repeat(60),
        retornoValor: LONGO,
        lado: "Direito",
        contexto: "Contexto do campo",
      }),
    );
    const paginas = await paginasDe(
      relatorio({ modo: "comparativo", secoes: [{ id: "a", nome: "A", linhas }] }),
    );
    expect(problemas(paginas)).toEqual([]);
  });

  it("relatório: não usa símbolos que a fonte do PDF não tem (→, ≤)", async () => {
    const texto = tudo(
      await paginasDe(
        relatorio({
          temLinhaComIdeal: true,
          secoes: [{ id: "a", nome: "A", linhas: [linha(1, { valorIdeal: "0° → 30°–45°" })] }],
        }),
      ),
    );
    expect(texto).toContain("0° a 30°–45°");
    expect(texto).toContain("dist. até 5");
    expect(texto).not.toMatch(/[→≤]/);
  });

  it("relatório: um único texto maior que a página continua na seguinte", async () => {
    const enorme = `${LONGO.repeat(40)} FIMDOTEXTO`;
    const paginas = await paginasDe(
      relatorio({
        historicoClinico: enorme,
        historico: [{ label: "Objetivo", valor: enorme }],
        secoes: [{ id: "a", nome: "A", linhas: [linha(1, { avaliacaoValor: enorme }), linha(2)] }],
      }),
    );
    expect(problemas(paginas)).toEqual([]);
    expect(tudo(paginas).match(/FIMDOTEXTO/g)).toHaveLength(3);
  });

  it.each([1, 8, 40])("evolução: textos livres %i× maiores", async (n) => {
    const texto = `${LONGO.repeat(n)} FIMDOTEXTO`;
    const paginas = await paginasDe(
      EvolucaoPdfDocument({
        pacienteNome: "Paciente Teste",
        dataFormatada: "01/01/2026",
        hdp: texto,
        hda: texto,
        pa: "120x80",
        fc: "80",
        spo2: "98",
        fr: "16",
        temperatura: "36",
        auscultaPulmonar: texto,
        evolucao: texto,
        conduta: texto,
        profissional,
        geradoEm: "01/01/2026",
      }),
    );
    expect(problemas(paginas)).toEqual([]);
    expect(tudo(paginas).match(/FIMDOTEXTO/g)).toHaveLength(5);
  });

  it.each([2, 6])("comparação rápida: seção longa com %i execuções e gráfico", async (n) => {
    const execucoes = Array.from({ length: n }, (_, i) => ({ id: `e${i}`, label: "01/01/2026" }));
    const linhas = Array.from({ length: 40 }, (_, i) => ({
      campoId: "c",
      campoNome: "Campo de teste",
      linha: i,
      repetivel: true,
      coluna: {
        id: "col",
        titulo: "Observações adicionais",
        ordem: 0,
        tipo: "TEXTO",
        multiplaSelecao: false,
      },
      valoresPorExecucaoId: new Map(execucoes.map((e) => [e.id, i % 6 ? "Sim" : LONGO])),
    }));
    const paginas = await paginasDe(
      ComparacaoRapidaPdfDocument({
        pacienteNome: "Paciente Teste",
        exameNome: "Exame",
        execucoes,
        secoes: [{ id: "s", nome: "Seção", linhas }],
        series: [
          {
            secaoId: "s",
            chave: "k",
            titulo: "Circunferência",
            unidade: "cm",
            pontos: execucoes.map((e, i) => ({ execucaoId: e.id, valor: i })),
          },
        ],
        profissional,
        geradoEm: "01/01/2026",
      }),
    );
    // Os rótulos dentro do SVG do gráfico não têm caixa de layout; só os textos de verdade contam.
    expect(problemas(paginas)).toEqual([]);
    expect(tudo(paginas)).toContain("Entrada 40");
  });
});
