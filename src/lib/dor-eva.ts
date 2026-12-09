/**
 * Coluna de exame `DOR_EVA`: a mesma escala de dor (EVA 0–10) dos testes especiais,
 * como campo avulso de seção. O valor gravado é o número (como uma coluna NUMERO),
 * então entra em fórmulas, agregações, comparação e gráficos como número.
 */
import { classificarEva, EVA_MAX, EVA_MIN } from "@/lib/testes-especiais";

export { EVA_MAX, EVA_MIN };

/** Colunas preenchidas com um número digitado/escolhido (não calculado). */
export function ehNumericaPreenchida(tipo: string): boolean {
  return tipo === "NUMERO" || tipo === "DOR_EVA";
}

/** Valor gravado → nota inteira 0–10; vazio ou fora da escala → null. */
export function parseDorEva(bruto: string | null | undefined): number | null {
  if (bruto === null || bruto === undefined || bruto.trim() === "") return null;
  const numero = Number(bruto);
  if (!Number.isInteger(numero) || numero < EVA_MIN || numero > EVA_MAX) return null;
  return numero;
}

/** "6 (Dor moderada)"; vazio/inválido → "". */
export function formatarDorEva(bruto: string | null | undefined): string {
  const nota = parseDorEva(bruto);
  return nota === null ? "" : `${nota} (${classificarEva(nota)})`;
}
