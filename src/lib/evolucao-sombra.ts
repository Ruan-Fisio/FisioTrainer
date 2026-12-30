export const CAMPOS_EVOLUCAO = [
  "hdp",
  "hda",
  "pa",
  "fc",
  "spo2",
  "fr",
  "temperatura",
  "auscultaPulmonar",
  "evolucao",
  "conduta",
] as const;

export type CampoEvolucao = (typeof CAMPOS_EVOLUCAO)[number];

/**
 * Valores do formulário a partir de uma evolução salva. Só os campos clínicos:
 * id, data e profissional nunca passam para a evolução nova.
 */
export function valoresDaEvolucao(
  evolucao: Record<CampoEvolucao, string | null>,
): Record<CampoEvolucao, string> {
  return Object.fromEntries(
    CAMPOS_EVOLUCAO.map((campo) => [campo, evolucao[campo] ?? ""]),
  ) as Record<CampoEvolucao, string>;
}

/** Campos que vieram preenchidos da evolução anterior (recebem o aviso). */
export function camposHerdados(
  valores: Partial<Record<string, string>> | undefined,
): Set<CampoEvolucao> {
  return new Set(CAMPOS_EVOLUCAO.filter((campo) => valores?.[campo]?.trim()));
}
