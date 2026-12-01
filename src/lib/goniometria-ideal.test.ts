import { describe, expect, it } from "vitest";
import {
  faixaGrauIdeal,
  formatarGrauIdeal,
  grauIdealSchema,
  interpretarGrauIdealTexto,
} from "./goniometria-ideal";

describe("interpretarGrauIdealTexto (mesmas regras da migration)", () => {
  // Todos os formatos que existiam no banco antes da estruturação.
  it.each([
    ["180", 0, null, 180],
    ["45°", 0, null, 45],
    ["0-145", 0, null, 145],
    ["145-0", 145, null, 0],
    ["60–75°", 0, 60, 75],
    ["5-10", 0, 5, 10],
    ["40-45", 0, 40, 45],
    ["0-30 a 45", 0, 30, 45],
    ["22,5", 0, null, 23],
  ])("%s → inicial %s, faixa %s–%s", (texto, grauInicial, grauIdealMin, grauIdealMax) => {
    expect(interpretarGrauIdealTexto(texto)).toEqual({ grauInicial, grauIdealMin, grauIdealMax });
  });

  it("sem número → null", () => {
    expect(interpretarGrauIdealTexto("normal")).toBeNull();
    expect(interpretarGrauIdealTexto("")).toBeNull();
  });
});

describe("formatarGrauIdeal", () => {
  it("mostra o início e o ideal (valor ou faixa)", () => {
    expect(formatarGrauIdeal({ grauInicial: 0, grauIdealMin: null, grauIdealMax: 180 })).toBe("0° → 180°");
    expect(formatarGrauIdeal({ grauInicial: 0, grauIdealMin: 30, grauIdealMax: 45 })).toBe("0° → 30°–45°");
    expect(formatarGrauIdeal({ grauInicial: 145, grauIdealMin: null, grauIdealMax: 0 })).toBe("145° → 0°");
  });
});

describe("faixaGrauIdeal", () => {
  it("valor único vira faixa de um ponto", () => {
    expect(faixaGrauIdeal({ grauInicial: 0, grauIdealMin: null, grauIdealMax: 180 })).toEqual({ min: 180, max: 180 });
    expect(faixaGrauIdeal({ grauInicial: 0, grauIdealMin: 60, grauIdealMax: 75 })).toEqual({ min: 60, max: 75 });
  });
});

describe("grauIdealSchema", () => {
  it("aceita valores do formulário (strings) e assume inicial 0 / sem mínimo", () => {
    expect(grauIdealSchema.parse({ grauInicial: "", grauIdealMin: "", grauIdealMax: "180" })).toEqual({
      grauInicial: 0,
      grauIdealMin: null,
      grauIdealMax: 180,
    });
    expect(grauIdealSchema.parse({ grauInicial: "0", grauIdealMin: "30", grauIdealMax: "45" })).toEqual({
      grauInicial: 0,
      grauIdealMin: 30,
      grauIdealMax: 45,
    });
  });

  function erro(dados: Record<string, string>) {
    const r = grauIdealSchema.safeParse(dados);
    return r.success ? null : r.error.issues[0]?.message;
  }

  it("exige ideal máximo, mínimo < máximo e graus inteiros entre 0 e 360", () => {
    expect(erro({ grauInicial: "0", grauIdealMin: "", grauIdealMax: "" })).toBe("Ideal máximo é obrigatório");
    expect(erro({ grauInicial: "0", grauIdealMin: "45", grauIdealMax: "30" })).toBe(
      "Ideal mínimo deve ser menor que o ideal máximo",
    );
    expect(erro({ grauInicial: "0", grauIdealMin: "", grauIdealMax: "400" })).toBe("Ideal máximo deve ser no máximo 360°");
    expect(erro({ grauInicial: "-5", grauIdealMin: "", grauIdealMax: "90" })).toBe("Grau inicial não pode ser negativo");
    expect(erro({ grauInicial: "0", grauIdealMin: "", grauIdealMax: "abc" })).toBe("Ideal máximo deve ser um número");
    expect(erro({ grauInicial: "0", grauIdealMin: "", grauIdealMax: "12.5" })).toBe(
      "Ideal máximo deve ser um número inteiro",
    );
  });
});
