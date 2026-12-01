import { describe, expect, it } from "vitest";
import { lerCsvMovimentos } from "./movimentos-csv";

describe("lerCsvMovimentos", () => {
  it("cabeçalho estruturado (inicial e mínimo opcionais)", () => {
    const csv = "Nome;Inicial;Mínimo;Máximo\nOmbro Adução;0;30;45\nOmbro Flexão;;;180\nCotovelo Extensão;145;;0";
    expect(lerCsvMovimentos(csv)).toEqual({
      registros: [
        { nome: "Ombro Adução", grauInicial: 0, grauIdealMin: 30, grauIdealMax: 45 },
        { nome: "Ombro Flexão", grauInicial: 0, grauIdealMin: null, grauIdealMax: 180 },
        { nome: "Cotovelo Extensão", grauInicial: 145, grauIdealMin: null, grauIdealMax: 0 },
      ],
      descartadas: 0,
    });
  });

  it("cabeçalho antigo nome/grau converte o texto livre", () => {
    const csv = "nome,grau ideal\nCervical Extensão,60–75°\nCotovelo Flexão,0-145";
    expect(lerCsvMovimentos(csv).registros).toEqual([
      { nome: "Cervical Extensão", grauInicial: 0, grauIdealMin: 60, grauIdealMax: 75 },
      { nome: "Cotovelo Flexão", grauInicial: 0, grauIdealMin: null, grauIdealMax: 145 },
    ]);
  });

  it("sem cabeçalho usa as colunas 0 e 1", () => {
    expect(lerCsvMovimentos("Joelho Flexão;140").registros).toEqual([
      { nome: "Joelho Flexão", grauInicial: 0, grauIdealMin: null, grauIdealMax: 140 },
    ]);
  });

  it("descarta linha sem nome ou com grau inválido", () => {
    const csv = "Nome;Mínimo;Máximo\n;0;90\nPunho;50;30\nQuadril;;125";
    expect(lerCsvMovimentos(csv)).toEqual({
      registros: [{ nome: "Quadril", grauInicial: 0, grauIdealMin: null, grauIdealMax: 125 }],
      descartadas: 2,
    });
    expect(lerCsvMovimentos("Punho;sem grau").descartadas).toBe(1);
  });

  it("arquivo vazio", () => {
    expect(lerCsvMovimentos("\n\n")).toEqual({ registros: [], descartadas: 0 });
  });
});
