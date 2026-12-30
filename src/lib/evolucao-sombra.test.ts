import { describe, expect, it } from "vitest";
import { camposHerdados, valoresDaEvolucao } from "./evolucao-sombra";

const anterior = {
  id: "e1",
  data: new Date("2026-12-01T12:00:00Z"),
  profissionalId: "u1",
  hdp: "Hipertensão",
  hda: "Dor lombar",
  pa: "120x80 mmHg",
  fc: "70 bpm",
  spo2: "98%",
  fr: "18 irpm",
  temperatura: "36,5°C",
  auscultaPulmonar: null,
  evolucao: "Melhora, sem dor",
  conduta: "Manter",
};

describe("valoresDaEvolucao", () => {
  it("copia só os campos clínicos e troca null por vazio", () => {
    const valores = valoresDaEvolucao(anterior);
    expect(valores).toMatchObject({
      hdp: "Hipertensão",
      pa: "120x80 mmHg",
      auscultaPulmonar: "",
      conduta: "Manter",
    });
    expect(Object.keys(valores)).toHaveLength(10);
    expect(valores).not.toHaveProperty("id");
    expect(valores).not.toHaveProperty("data");
    expect(valores).not.toHaveProperty("profissionalId");
  });
});

describe("camposHerdados", () => {
  it("ignora campo vazio na anterior", () => {
    const campos = camposHerdados(valoresDaEvolucao(anterior));
    expect(campos.has("hdp")).toBe(true);
    expect(campos.has("auscultaPulmonar")).toBe(false);
  });

  it("primeira evolução do paciente não herda nada", () => {
    expect(camposHerdados(undefined).size).toBe(0);
  });
});
