import { describe, expect, it } from "vitest";
import { ehNumericaPreenchida, formatarDorEva, parseDorEva } from "@/lib/dor-eva";

describe("dor-eva", () => {
  it("NUMERO e DOR_EVA são numéricas preenchidas; CALCULADO e TEXTO não", () => {
    expect(ehNumericaPreenchida("NUMERO")).toBe(true);
    expect(ehNumericaPreenchida("DOR_EVA")).toBe(true);
    expect(ehNumericaPreenchida("CALCULADO")).toBe(false);
    expect(ehNumericaPreenchida("TEXTO")).toBe(false);
  });

  it("lê só inteiros de 0 a 10", () => {
    expect(parseDorEva("0")).toBe(0);
    expect(parseDorEva("10")).toBe(10);
    expect(parseDorEva(" 6 ")).toBe(6);
    expect(parseDorEva("")).toBeNull();
    expect(parseDorEva(null)).toBeNull();
    expect(parseDorEva("11")).toBeNull();
    expect(parseDorEva("-1")).toBeNull();
    expect(parseDorEva("4.5")).toBeNull();
    expect(parseDorEva("abc")).toBeNull();
  });

  it("formata com a classificação da EVA", () => {
    expect(formatarDorEva("0")).toBe("0 (Sem dor)");
    expect(formatarDorEva("6")).toBe("6 (Dor moderada)");
    expect(formatarDorEva("9")).toBe("9 (Dor intensa)");
    expect(formatarDorEva("")).toBe("");
  });
});
