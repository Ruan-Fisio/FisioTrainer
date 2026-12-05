import { describe, expect, it } from "vitest";
import { lerCsvMovimentos } from "./movimentos-csv";

describe("lerCsvMovimentos", () => {
  it("cabeçalho estruturado (inicial e mínimo opcionais)", () => {
    const csv = "Nome;Inicial;Mínimo;Máximo\nOmbro Adução;0;30;45\nOmbro Flexão;;;180\nCotovelo Extensão;145;;0";
    expect(lerCsvMovimentos(csv)).toEqual({
      registros: [
        { nome: "Ombro Adução", regiao: "Ombro", grauInicial: 0, grauIdealMin: 30, grauIdealMax: 45 },
        { nome: "Ombro Flexão", regiao: "Ombro", grauInicial: 0, grauIdealMin: null, grauIdealMax: 180 },
        { nome: "Cotovelo Extensão", regiao: "Cotovelo", grauInicial: 145, grauIdealMin: null, grauIdealMax: 0 },
      ],
      descartadas: 0,
    });
  });

  it("cabeçalho antigo nome/grau converte o texto livre", () => {
    const csv = "nome,grau ideal\nCervical Extensão,60–75°\nCotovelo Flexão,0-145";
    expect(lerCsvMovimentos(csv).registros).toEqual([
      { nome: "Cervical Extensão", regiao: "Coluna Cervical", grauInicial: 0, grauIdealMin: 60, grauIdealMax: 75 },
      { nome: "Cotovelo Flexão", regiao: "Cotovelo", grauInicial: 0, grauIdealMin: null, grauIdealMax: 145 },
    ]);
  });

  it("sem cabeçalho usa as colunas 0 e 1", () => {
    expect(lerCsvMovimentos("Joelho Flexão;140").registros).toEqual([
      { nome: "Joelho Flexão", regiao: "Joelho", grauInicial: 0, grauIdealMin: null, grauIdealMax: 140 },
    ]);
  });

  it("descarta linha sem nome ou com grau inválido", () => {
    const csv = "Nome;Mínimo;Máximo\n;0;90\nPunho;50;30\nQuadril;;125";
    expect(lerCsvMovimentos(csv)).toEqual({
      registros: [{ nome: "Quadril", regiao: "Quadril", grauInicial: 0, grauIdealMin: null, grauIdealMax: 125 }],
      descartadas: 2,
    });
    expect(lerCsvMovimentos("Punho;sem grau").descartadas).toBe(1);
  });

  it("coluna Região tem prioridade sobre o nome (sem diferenciar acento/maiúscula)", () => {
    const csv = "Nome;Região;Máximo\nAbdução horizontal;ombro;130\nPronação;Cotovelo;80\nFlexão;Nariz;90";
    expect(lerCsvMovimentos(csv).registros.map((r) => [r.nome, r.regiao])).toEqual([
      ["Abdução horizontal", "Ombro"],
      ["Pronação", "Cotovelo"],
      ["Flexão", null],
    ]);
  });

  it("região inválida no CSV cai na dedução pelo nome", () => {
    const csv = "Nome;Regiao;Maximo\nJoelho Extensão;Perna;0";
    expect(lerCsvMovimentos(csv).registros[0].regiao).toBe("Joelho");
  });

  it("arquivo vazio", () => {
    expect(lerCsvMovimentos("\n\n")).toEqual({ registros: [], descartadas: 0 });
  });
});
