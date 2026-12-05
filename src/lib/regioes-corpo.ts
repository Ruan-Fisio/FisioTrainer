/**
 * Regiões do corpo compartilhadas pelas bibliotecas de Goniometria (`Movimento.regiao`)
 * e de Testes Especiais (`TesteEspecial.regiao`). Servem para o pré-filtro no exame:
 * escolhe a região → aparecem só os movimentos/testes dela.
 * Valor gravado = o texto (não é enum: incluir região nova não exige migration).
 */
export const REGIOES_CORPO = [
  "Coluna Cervical",
  "Coluna Torácica",
  "Coluna Lombar",
  "Ombro",
  "Cotovelo",
  "Punho e Mão",
  "Quadril",
  "Joelho",
  "Pé e Tornozelo",
  "Mandíbula (ATM)",
] as const;

export type RegiaoCorpo = (typeof REGIOES_CORPO)[number];

export function ehRegiaoCorpo(valor: string): valor is RegiaoCorpo {
  return (REGIOES_CORPO as readonly string[]).includes(valor);
}

/** Posição da região na ordem anatômica (sem região / desconhecida vai para o fim). */
export function ordemRegiao(regiao: string | null | undefined): number {
  const i = regiao ? (REGIOES_CORPO as readonly string[]).indexOf(regiao) : -1;
  return i === -1 ? REGIOES_CORPO.length : i;
}

/** Ordena por região (ordem anatômica) e depois por nome. */
export function ordenarPorRegiao<T extends { regiao: string | null; nome: string }>(itens: T[]): T[] {
  return [...itens].sort(
    (a, b) => ordemRegiao(a.regiao) - ordemRegiao(b.regiao) || a.nome.localeCompare(b.nome, "pt-BR"),
  );
}

/** Rótulo do grupo dos itens sem região (movimento antigo não classificado). */
export const SEM_REGIAO = "Sem região";

/** Região do item para agrupar/filtrar: a gravada ou `SEM_REGIAO`. */
export function regiaoOuSem(regiao: string | null | undefined): string {
  return regiao || SEM_REGIAO;
}

/** Regiões presentes nos itens, na ordem anatômica (desconhecidas depois, "Sem região" no fim). */
export function regioesPresentes(itens: readonly { regiao: string | null }[]): string[] {
  const presentes = new Set(itens.map((i) => regiaoOuSem(i.regiao)));
  const lista: string[] = REGIOES_CORPO.filter((r) => presentes.has(r));
  for (const r of presentes) if (!lista.includes(r) && r !== SEM_REGIAO) lista.push(r);
  if (presentes.has(SEM_REGIAO)) lista.push(SEM_REGIAO);
  return lista;
}

/** Itens da região escolhida (`null` = todas). */
export function filtrarPorRegiao<T extends { regiao: string | null }>(itens: readonly T[], regiao: string | null): T[] {
  return regiao === null ? [...itens] : itens.filter((i) => regiaoOuSem(i.regiao) === regiao);
}

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/**
 * Regras de `inferirRegiaoPeloNome`, na ordem em que são testadas. A migration
 * `20261204150000_regiao_movimento` aplica as MESMAS regras em SQL — mudou aqui,
 * muda lá.
 */
const REGRAS_NOME: [RegExp, RegiaoCorpo][] = [
  [/cervical/, "Coluna Cervical"],
  [/toracic/, "Coluna Torácica"],
  [/lombar/, "Coluna Lombar"],
  [/ombro|escapul/, "Ombro"],
  [/cotovelo|radioulnar|antebraco/, "Cotovelo"],
  [/punho|\bmao\b|dedo|polegar|carp/, "Punho e Mão"],
  [/quadril/, "Quadril"],
  [/joelho/, "Joelho"],
  [/tornozelo|\bpe\b|halux|tars/, "Pé e Tornozelo"],
  [/mandibula|\batm\b/, "Mandíbula (ATM)"],
];

/** Região deduzida do nome do movimento (ex.: "Punho Flexão" → Punho e Mão), ou null. */
export function inferirRegiaoPeloNome(nome: string): RegiaoCorpo | null {
  const texto = normalizar(nome);
  return REGRAS_NOME.find(([padrao]) => padrao.test(texto))?.[1] ?? null;
}
