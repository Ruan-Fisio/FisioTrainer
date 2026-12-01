import { z } from "zod";

/**
 * Grau ideal estruturado de um movimento da Biblioteca de Goniometria.
 * O movimento parte de `grauInicial` (normalmente 0°) e o grau final ideal é
 * `grauIdealMax` ou a faixa `grauIdealMin`–`grauIdealMax`.
 * Ex.: Ombro Adução 0° → 30°–45°; Cotovelo Extensão 145° → 0°.
 */
export type GrauIdeal = {
  grauInicial: number;
  grauIdealMin: number | null;
  grauIdealMax: number;
};

const GRAU_MAXIMO = 360;

function extrairGraus(texto: string): number[] {
  return (texto.match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) =>
    Math.round(parseFloat(n.replace(",", "."))),
  );
}

/**
 * Converte o grau ideal em texto livre (formato antigo, e CSV importado) para
 * a estrutura. Mesmas regras da migration `goniometria_estruturada`:
 * - 1 número ("180", "45°") → 0° → n.
 * - 2 números começando em 0 ("0-145") → 0° → segundo.
 * - 2 números decrescentes ("145-0") → movimento de volta: inicial → final.
 * - 2 números crescentes ("60–75°", "5-10") → 0° → faixa ideal.
 * - 3+ números ("0-30 a 45") → inicial → faixa (segundo ao último).
 * Sem número → null.
 */
export function interpretarGrauIdealTexto(texto: string): GrauIdeal | null {
  const n = extrairGraus(texto);
  if (n.length === 0) return null;
  if (n.length === 1) return { grauInicial: 0, grauIdealMin: null, grauIdealMax: n[0] };
  if (n.length === 2) {
    const [a, b] = n;
    if (a === 0) return { grauInicial: 0, grauIdealMin: null, grauIdealMax: b };
    if (a > b) return { grauInicial: a, grauIdealMin: null, grauIdealMax: b };
    return { grauInicial: 0, grauIdealMin: a, grauIdealMax: b };
  }
  const min = n[1];
  const max = n[n.length - 1];
  return {
    grauInicial: n[0],
    grauIdealMin: min === max ? null : Math.min(min, max),
    grauIdealMax: Math.max(min, max),
  };
}

/** "0° → 180°", "0° → 30°–45°", "145° → 0°". */
export function formatarGrauIdeal(g: GrauIdeal): string {
  const final =
    g.grauIdealMin !== null ? `${g.grauIdealMin}°–${g.grauIdealMax}°` : `${g.grauIdealMax}°`;
  return `${g.grauInicial}° → ${final}`;
}

/** Faixa do grau final ideal (valor único vira faixa de um ponto). */
export function faixaGrauIdeal(g: GrauIdeal): { min: number; max: number } {
  return { min: g.grauIdealMin ?? g.grauIdealMax, max: g.grauIdealMax };
}

const grau = (rotulo: string) =>
  z.coerce
    .number({ message: `${rotulo} deve ser um número` })
    .int(`${rotulo} deve ser um número inteiro`)
    .min(0, `${rotulo} não pode ser negativo`)
    .max(GRAU_MAXIMO, `${rotulo} deve ser no máximo ${GRAU_MAXIMO}°`);

/** Campos de grau do formulário de movimento (vazio no mínimo = sem faixa). */
export const grauIdealSchema = z
  .object({
    grauInicial: z.preprocess((v) => (v === "" || v == null ? 0 : v), grau("Grau inicial")),
    grauIdealMin: z.preprocess(
      (v) => (v === "" || v == null ? null : v),
      grau("Ideal mínimo").nullable(),
    ),
    grauIdealMax: z.preprocess(
      (v) => (v === "" || v == null ? undefined : v),
      grau("Ideal máximo").optional(),
    ),
  })
  .superRefine((g, ctx) => {
    if (g.grauIdealMax === undefined) {
      ctx.addIssue({ code: "custom", path: ["grauIdealMax"], message: "Ideal máximo é obrigatório" });
      return;
    }
    if (g.grauIdealMin !== null && g.grauIdealMin >= g.grauIdealMax) {
      ctx.addIssue({
        code: "custom",
        path: ["grauIdealMin"],
        message: "Ideal mínimo deve ser menor que o ideal máximo",
      });
    }
  })
  .transform((g) => g as GrauIdeal);
