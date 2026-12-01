import { describe, expect, it } from "vitest";
import { formatarIdade, idadeDaExecucao, idadeEmAnos } from "@/lib/idade";
import { dataSemHoraDeYmd } from "@/lib/format";

const nasc = (ymd: string) => dataSemHoraDeYmd(ymd)!;
// Instante com offset explícito de Brasília (-03:00).
const em = (iso: string) => new Date(`${iso}-03:00`);

describe("idadeEmAnos", () => {
  it("conta anos completos: véspera, dia e dia seguinte do aniversário", () => {
    const n = nasc("1991-05-10");
    expect(idadeEmAnos(n, em("2026-05-09T12:00:00"))).toBe(34);
    expect(idadeEmAnos(n, em("2026-05-10T12:00:00"))).toBe(35);
    expect(idadeEmAnos(n, em("2026-05-11T12:00:00"))).toBe(35);
  });

  it("vira no dia do aniversário em Brasília, não em UTC", () => {
    const n = nasc("1991-05-10");
    // 09/05 23h30 em Brasília já é 10/05 em UTC: ainda não fez aniversário.
    expect(idadeEmAnos(n, em("2026-05-09T23:30:00"))).toBe(34);
    // 10/05 00h30 em Brasília (ainda 10/05 03h30 UTC): já fez.
    expect(idadeEmAnos(n, em("2026-05-10T00:30:00"))).toBe(35);
  });

  it("nascido em 29/02 completa ano em 01/03 nos anos não bissextos", () => {
    const n = nasc("2000-02-29");
    expect(idadeEmAnos(n, em("2027-02-28T12:00:00"))).toBe(26);
    expect(idadeEmAnos(n, em("2027-03-01T12:00:00"))).toBe(27);
    expect(idadeEmAnos(n, em("2028-02-29T12:00:00"))).toBe(28);
  });

  it("nascido hoje tem 0 anos; referência antes do nascimento não tem idade", () => {
    const n = nasc("2026-11-26");
    expect(idadeEmAnos(n, em("2026-11-26T08:00:00"))).toBe(0);
    expect(idadeEmAnos(n, em("2026-11-25T08:00:00"))).toBeNull();
  });

  it("sem data de nascimento não tem idade", () => {
    expect(idadeEmAnos(null, em("2026-11-26T08:00:00"))).toBeNull();
    expect(idadeEmAnos(undefined)).toBeNull();
  });
});

describe("idadeDaExecucao", () => {
  const n = nasc("1991-05-10");

  it("usa a idade congelada mesmo que a data de nascimento diga outra coisa", () => {
    expect(idadeDaExecucao(40, n, em("2026-01-01T10:00:00"))).toBe(40);
    expect(idadeDaExecucao(0, n, em("2026-01-01T10:00:00"))).toBe(0);
  });

  it("sem idade congelada, calcula na data da execução (não hoje)", () => {
    expect(idadeDaExecucao(null, n, em("2020-05-09T10:00:00"))).toBe(28);
  });

  it("sem idade congelada nem nascimento, fica sem idade", () => {
    expect(idadeDaExecucao(null, null, em("2020-05-09T10:00:00"))).toBeNull();
  });
});

describe("formatarIdade", () => {
  it("singular, plural e ausente", () => {
    expect(formatarIdade(1)).toBe("1 ano");
    expect(formatarIdade(0)).toBe("0 anos");
    expect(formatarIdade(34)).toBe("34 anos");
    expect(formatarIdade(null)).toBeNull();
  });
});
