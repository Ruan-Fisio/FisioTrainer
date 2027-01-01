import { describe, expect, it } from "vitest";
import { estimarAlturaLinha, estimarAlturaTexto, quebrarPalavras } from "./quebra-pagina";

describe("estimarAlturaTexto", () => {
  it("cresce com o texto, com coluna mais estreita e com quebras de linha", () => {
    const curta = estimarAlturaTexto({ texto: "Sim", largura: 45 });
    const longa = estimarAlturaTexto({ texto: "a ".repeat(200), largura: 45 });
    expect(longa).toBeGreaterThan(curta * 5);
    expect(estimarAlturaTexto({ texto: "a ".repeat(200), largura: 11 })).toBeGreaterThan(longa);
    expect(estimarAlturaTexto({ texto: "a\nb\nc", largura: 45 })).toBeCloseTo(curta * 3);
  });

  it("vazio ou nulo ocupa uma linha", () => {
    expect(estimarAlturaTexto({ texto: null, largura: 45 })).toBe(
      estimarAlturaTexto({ texto: "x", largura: 45 }),
    );
  });
});

it("estimarAlturaLinha usa a célula mais alta", () => {
  const alta = { texto: "palavra ".repeat(60), largura: 20 };
  expect(estimarAlturaLinha([{ texto: "x", largura: 55 }, alta])).toBe(estimarAlturaLinha([alta]));
});

describe("quebrarPalavras", () => {
  it("não hifeniza palavra que cabe na coluna", () => {
    expect(quebrarPalavras(45)("funcionalidade")).toEqual(["funcionalidade"]);
  });

  it("parte a palavra maior que a coluna sem perder caracteres", () => {
    const palavra = "x".repeat(100);
    const partes = quebrarPalavras(11)(palavra);
    expect(partes.length).toBeGreaterThan(1);
    expect(partes.join("")).toBe(palavra);
  });

  it("aceita palavra nula", () => {
    expect(quebrarPalavras(11)(null)).toEqual([]);
  });
});
