import { describe, expect, it } from "vitest";
import {
  encaixarNaCaixa,
  montarBlocosRelatorio,
  organizarAnexosRelatorio,
} from "./relatorio-imagens";

const exame = {
  secoes: [
    {
      id: "s-postura",
      nome: "Postura",
      campos: [
        { nome: "Fotos", repetivel: false, colunas: [{ id: "ant", titulo: "Anterior" }, { id: "post", titulo: "Posterior" }] },
      ],
    },
    {
      id: "s-exames",
      nome: "Exames",
      campos: [{ nome: "", repetivel: true, colunas: [{ id: "laudo", titulo: "Laudo" }] }],
    },
  ],
};

describe("organizarAnexosRelatorio", () => {
  const { imagens, outros } = organizarAnexosRelatorio(exame, [
    { colunaId: "laudo", linha: 1, nomeOriginal: "raio-x.jpg", mime: "image/jpeg" },
    { colunaId: "post", linha: 0, nomeOriginal: "costas.png", mime: "image/png" },
    { colunaId: "sumiu", linha: 0, nomeOriginal: "antiga.jpg", mime: "image/jpeg" },
    { colunaId: "laudo", linha: 0, nomeOriginal: "laudo.pdf", mime: "application/pdf" },
    { colunaId: "ant", linha: 0, nomeOriginal: "frente.jpg", mime: "image/jpeg" },
  ]);

  it("ordena pela ordem do exame e manda coluna removida para o fim", () => {
    expect(imagens.map((i) => i.nomeOriginal)).toEqual([
      "frente.jpg",
      "costas.png",
      "raio-x.jpg",
      "antiga.jpg",
    ]);
  });

  it("legenda com seção, campo, coluna e entrada (só em campo repetível)", () => {
    expect(imagens.map((i) => i.legenda)).toEqual([
      "Postura — Fotos — Anterior",
      "Postura — Fotos — Posterior",
      "Exames — Laudo (entrada 2)",
      "antiga.jpg",
    ]);
  });

  it("legenda sem o nome da seção e a seção de cada imagem", () => {
    expect(imagens.map((i) => [i.legendaNaSecao, i.secaoId])).toEqual([
      ["Fotos — Anterior", "s-postura"],
      ["Fotos — Posterior", "s-postura"],
      ["Laudo (entrada 2)", "s-exames"],
      ["antiga.jpg", null],
    ]);
  });

  it("arquivos que não são imagem ficam em outros", () => {
    expect(outros).toEqual([
      expect.objectContaining({ nomeOriginal: "laudo.pdf", legenda: "Exames — Laudo (entrada 1)" }),
    ]);
  });
});

describe("montarBlocosRelatorio", () => {
  const ordem = [
    { id: "a", nome: "Anamnese" },
    { id: "b", nome: "Postura" },
    { id: "c", nome: "Força" },
    { id: "d", nome: "Vazia" },
  ];
  const secoes = [
    { id: "c", nome: "Força" },
    { id: "a", nome: "Anamnese" },
  ];
  const imagens = [
    { nome: "frente", secaoId: "b" },
    { nome: "dinamometro", secaoId: "c" },
    { nome: "costas", secaoId: "b" },
    { nome: "velha", secaoId: null },
  ];
  const blocos = montarBlocosRelatorio(ordem, secoes, imagens);

  it("segue a ordem do exame e pula seção sem valor nem imagem", () => {
    expect(blocos.map((b) => b.nome)).toEqual(["Anamnese", "Postura", "Força", "Outras imagens"]);
  });

  it("cada seção traz sua tabela e suas imagens logo abaixo", () => {
    expect(blocos[0]).toEqual({ secaoId: "a", nome: "Anamnese", secao: secoes[1], imagens: [] });
    expect(blocos[1].secao).toBeNull();
    expect(blocos[1].imagens.map((i) => i.nome)).toEqual(["frente", "costas"]);
    expect(blocos[2].secao).toBe(secoes[0]);
    expect(blocos[2].imagens.map((i) => i.nome)).toEqual(["dinamometro"]);
  });

  it("imagem de coluna removida vai para o bloco final", () => {
    expect(blocos[3]).toEqual({
      secaoId: null,
      nome: "Outras imagens",
      secao: null,
      imagens: [imagens[3]],
    });
  });

  it("sem ordem (comparativo), as seções da tabela entram na ordem recebida", () => {
    expect(montarBlocosRelatorio([], secoes, []).map((b) => b.nome)).toEqual(["Força", "Anamnese"]);
  });
});

describe("encaixarNaCaixa", () => {
  it("mantém a proporção no limite mais apertado", () => {
    expect(encaixarNaCaixa(1000, 2000, 250, 330)).toEqual({ largura: 165, altura: 330 });
    expect(encaixarNaCaixa(2000, 1000, 250, 330)).toEqual({ largura: 250, altura: 125 });
  });
});
