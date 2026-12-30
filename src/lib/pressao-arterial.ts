/**
 * Coluna de exame `PRESSAO_ARTERIAL`: sistólica e diastólica no mesmo campo, em mmHg.
 * O valor gravado é `"120/80"`. Nas fórmulas ela vira dois números, citados como
 * `{Seção > Coluna.Sistólica}` e `{Seção > Coluna.Diastólica}` (o desdobramento é
 * feito na entrada do motor — ver `desdobrarPressao` em `exame-formula.ts`).
 */

export const COMPONENTES_PRESSAO = ["Sistólica", "Diastólica"] as const;
export type ComponentePressao = (typeof COMPONENTES_PRESSAO)[number];

export const UNIDADE_PRESSAO = "mmHg";

/** Fora destes limites é erro de digitação (ou "12/8" em cmHg), nunca uma medida. */
const LIMITES: Record<ComponentePressao, { min: number; max: number }> = {
  Sistólica: { min: 40, max: 300 },
  Diastólica: { min: 20, max: 200 },
};

export function ehPressaoArterial(tipo: string): boolean {
  return tipo === "PRESSAO_ARTERIAL";
}

/** Nome de uma das medidas da coluna: `Pressão arterial.Sistólica`. */
export function tituloComponente(titulo: string, componente: ComponentePressao): string {
  return `${titulo.trim()}.${componente}`;
}

export type PartesPressao = { sistolica: string; diastolica: string };

/** Texto gravado → o que está em cada caixa, mesmo incompleto. Aceita também o que
 * era digitado em coluna de texto: `143x84`, `120 por 80`, `120/80 mmHg`. */
export function partesPressao(bruto: string | null | undefined): PartesPressao {
  const match = /^\s*(\d*)\s*(?:(?:\/|x|×|por)\s*(\d*)\s*)?(?:mmhg)?\s*$/i.exec(bruto ?? "");
  return { sistolica: match?.[1] ?? "", diastolica: match?.[2] ?? "" };
}

/** As duas caixas → valor gravado; as duas vazias → `""` (não preenchido). */
export function serializarPressao({ sistolica, diastolica }: PartesPressao): string {
  const s = sistolica.replace(/\D/g, "");
  const d = diastolica.replace(/\D/g, "");
  return s || d ? `${s}/${d}` : "";
}

function medida(texto: string, componente: ComponentePressao): number | null {
  if (!texto) return null;
  const numero = Number(texto);
  const { min, max } = LIMITES[componente];
  return numero >= min && numero <= max ? numero : null;
}

/** Medida completa e plausível, ou `null` — assim a classificação não aparece no
 * meio da digitação nem para um valor trocado ou em cmHg. */
export function parsePressao(
  bruto: string | null | undefined,
): { sistolica: number; diastolica: number } | null {
  const partes = partesPressao(bruto);
  const sistolica = medida(partes.sistolica, "Sistólica");
  const diastolica = medida(partes.diastolica, "Diastólica");
  if (sistolica === null || diastolica === null || sistolica <= diastolica) return null;
  return { sistolica, diastolica };
}

export function valorComponente(
  bruto: string | null | undefined,
  componente: ComponentePressao,
): number | null {
  const pressao = parsePressao(bruto);
  if (!pressao) return null;
  return componente === "Sistólica" ? pressao.sistolica : pressao.diastolica;
}

/** Aviso para as duas caixas preenchidas com algo que não é uma pressão válida. */
export function avisoPressao(bruto: string | null | undefined): string | null {
  const { sistolica, diastolica } = partesPressao(bruto);
  if (!sistolica || !diastolica || parsePressao(bruto)) return null;
  if (medida(sistolica, "Sistólica") !== null && medida(diastolica, "Diastólica") !== null) {
    return "A sistólica precisa ser maior que a diastólica.";
  }
  return "Confira os valores em mmHg (ex.: 120/80, e não 12/8).";
}

/** `"143x84"` → `"143/84"`; o que não dá para ler volta como foi gravado. */
export function formatarPressao(bruto: string | null | undefined): string {
  return serializarPressao(partesPressao(bruto)) || (bruto ?? "").trim();
}
