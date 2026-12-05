import { describe, expect, it } from "vitest";
import {
  REGIOES_CORPO,
  SEM_REGIAO,
  ehRegiaoCorpo,
  filtrarPorRegiao,
  inferirRegiaoPeloNome,
  ordemRegiao,
  ordenarPorRegiao,
  regioesPresentes,
} from "./regioes-corpo";

describe("inferirRegiaoPeloNome", () => {
  it.each([
    ["Articulação de Ombro Abdução", "Ombro"],
    ["Coluna Cervical Rotação", "Coluna Cervical"],
    ["Coluna Lombar Extensao", "Coluna Lombar"],
    ["Coluna Torácica Rotação", "Coluna Torácica"],
    ["Cotovelo Flexão", "Cotovelo"],
    ["Radioulnar Pronação", "Cotovelo"],
    ["Punho  Desvio Radial", "Punho e Mão"],
    ["Dedos Flexão MCF", "Punho e Mão"],
    ["Quadril Rotação Interna", "Quadril"],
    ["Joelho Extensão", "Joelho"],
    ["Tornozelo Dorsiflexão", "Pé e Tornozelo"],
    ["Hálux Extensão", "Pé e Tornozelo"],
    ["Mandíbula Abertura", "Mandíbula (ATM)"],
  ])("%s → %s", (nome, regiao) => {
    expect(inferirRegiaoPeloNome(nome)).toBe(regiao);
  });

  it("não acha região em nome sem articulação nem em palavra que só contém 'pe'/'mao'", () => {
    expect(inferirRegiaoPeloNome("Flexão genérica")).toBeNull();
    expect(inferirRegiaoPeloNome("Peso corporal")).toBeNull();
    expect(inferirRegiaoPeloNome("Maomé")).toBeNull();
  });
});

describe("ordem e validação", () => {
  it("valida só regiões da lista", () => {
    expect(ehRegiaoCorpo("Ombro")).toBe(true);
    expect(ehRegiaoCorpo("ombro")).toBe(false);
  });

  it("sem região vai para o fim", () => {
    expect(ordemRegiao("Coluna Cervical")).toBe(0);
    expect(ordemRegiao(null)).toBe(REGIOES_CORPO.length);
    expect(ordemRegiao("Nariz")).toBe(REGIOES_CORPO.length);
  });

  it("ordena por região anatômica e depois por nome", () => {
    const itens = [
      { nome: "Joelho Flexão", regiao: "Joelho" },
      { nome: "Sem região", regiao: null },
      { nome: "Ombro B", regiao: "Ombro" },
      { nome: "Ombro A", regiao: "Ombro" },
      { nome: "Cervical", regiao: "Coluna Cervical" },
    ];
    expect(ordenarPorRegiao(itens).map((i) => i.nome)).toEqual([
      "Cervical",
      "Ombro A",
      "Ombro B",
      "Joelho Flexão",
      "Sem região",
    ]);
  });
});

describe("pré-filtro do exame", () => {
  const itens = [
    { nome: "Joelho Flexão", regiao: "Joelho" },
    { nome: "Antigo", regiao: null },
    { nome: "Ombro Flexão", regiao: "Ombro" },
    { nome: "Ombro Abdução", regiao: "Ombro" },
  ];

  it("lista só as regiões presentes, na ordem anatômica, com 'Sem região' no fim", () => {
    expect(regioesPresentes(itens)).toEqual(["Ombro", "Joelho", SEM_REGIAO]);
    expect(regioesPresentes([])).toEqual([]);
  });

  it("filtra pela região escolhida (null = todas)", () => {
    expect(filtrarPorRegiao(itens, "Ombro").map((i) => i.nome)).toEqual(["Ombro Flexão", "Ombro Abdução"]);
    expect(filtrarPorRegiao(itens, SEM_REGIAO).map((i) => i.nome)).toEqual(["Antigo"]);
    expect(filtrarPorRegiao(itens, null)).toHaveLength(4);
  });
});
