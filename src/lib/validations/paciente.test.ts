import { describe, expect, it } from "vitest";
import { pacienteSchema } from "@/lib/validations/paciente";
import { toDateInputValue } from "@/lib/format";

const parse = (dataNascimento?: string) =>
  pacienteSchema.safeParse({ nome: "Ana Souza", dataNascimento });
const erro = (dataNascimento: string) => {
  const r = parse(dataNascimento);
  return r.success ? null : r.error.issues[0]?.message;
};

describe("pacienteSchema — data de nascimento", () => {
  it("aceita data válida, hoje e vazio (campo opcional)", () => {
    expect(parse("1991-05-10").success).toBe(true);
    expect(parse("1900-01-01").success).toBe(true);
    expect(parse(toDateInputValue(new Date())).success).toBe(true);
    expect(parse(undefined).success).toBe(true);
  });

  it("recusa data no futuro", () => {
    expect(erro("2999-01-01")).toBe("Data de nascimento não pode ser no futuro");
  });

  it("recusa data anterior a 1900", () => {
    expect(erro("1899-12-31")).toBe("Data de nascimento anterior a 1900");
  });

  it("recusa formato inválido e dia inexistente", () => {
    expect(erro("10/05/1991")).toBe("Data de nascimento inválida");
    expect(erro("2001-02-29")).toBe("Data de nascimento inválida");
  });

  it("não aceita mais o campo idade digitado", () => {
    const r = pacienteSchema.safeParse({ nome: "Ana Souza", idade: "30" });
    expect(r.success && "idade" in r.data).toBe(false);
  });
});
