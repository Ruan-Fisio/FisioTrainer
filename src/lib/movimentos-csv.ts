import {
  grauIdealSchema,
  interpretarGrauIdealTexto,
  type GrauIdeal,
} from "@/lib/goniometria-ideal";
import { REGIOES_CORPO, inferirRegiaoPeloNome, type RegiaoCorpo } from "@/lib/regioes-corpo";

export type MovimentoCsv = { nome: string; regiao: RegiaoCorpo | null } & GrauIdeal;

/** Região escrita no CSV (sem diferenciar acento/maiúscula), ou null. */
function lerRegiao(cell: string | undefined): RegiaoCorpo | null {
  if (!cell) return null;
  const alvo = normalizar(cell.trim());
  return REGIOES_CORPO.find((r) => normalizar(r) === alvo) ?? null;
}

function parseCsv(text: string): string[][] {
  return text
    .split(/\r\n|\r|\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => line.split(/[,;]/).map((cell) => cell.trim().replace(/^"|"$/g, "")));
}

function normalizar(cell: string) {
  return cell.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/**
 * Lê o CSV da Biblioteca de Goniometria. Separador `,` ou `;`. Aceita:
 * - cabeçalho estruturado: nome, inicial, mínimo, máximo (inicial e mínimo opcionais);
 * - cabeçalho antigo: nome, grau (texto livre, convertido por `interpretarGrauIdealTexto`);
 * - sem cabeçalho: nome, grau (colunas 0 e 1).
 * Coluna "Região" opcional (só com cabeçalho); sem ela, ou com valor fora da lista,
 * a região é deduzida do nome (`inferirRegiaoPeloNome`) — pode ficar null.
 * Linha sem nome ou com grau inválido é descartada (contada em `descartadas`).
 */
export function lerCsvMovimentos(text: string): {
  registros: MovimentoCsv[];
  descartadas: number;
} {
  const rows = parseCsv(text);
  if (rows.length === 0) return { registros: [], descartadas: 0 };

  const header = rows[0].map(normalizar);
  const idx = (pred: (c: string) => boolean) => header.findIndex(pred);
  const colNome = idx((c) => c.includes("nome"));
  const colInicial = idx((c) => c.includes("inicial"));
  const colMin = idx((c) => c.includes("min"));
  const colMax = idx((c) => c.includes("max"));
  const colGrau = idx((c) => c.includes("grau"));
  const colRegiao = idx((c) => c.includes("regiao"));

  const estruturado = colNome !== -1 && colMax !== -1;
  const antigo = !estruturado && colNome !== -1 && colGrau !== -1;
  const dataRows = estruturado || antigo ? rows.slice(1) : rows;

  const registros: MovimentoCsv[] = [];
  let descartadas = 0;
  for (const row of dataRows) {
    const nome = (row[estruturado || antigo ? colNome : 0] ?? "").trim();
    let grau: GrauIdeal | null = null;
    if (estruturado) {
      const r = grauIdealSchema.safeParse({
        grauInicial: colInicial === -1 ? "" : (row[colInicial] ?? ""),
        grauIdealMin: colMin === -1 ? "" : (row[colMin] ?? ""),
        grauIdealMax: row[colMax] ?? "",
      });
      grau = r.success ? r.data : null;
    } else {
      grau = interpretarGrauIdealTexto(row[antigo ? colGrau : 1] ?? "");
    }
    if (nome.length < 2 || !grau) {
      descartadas++;
      continue;
    }
    const regiao =
      (colRegiao !== -1 && (estruturado || antigo) ? lerRegiao(row[colRegiao]) : null) ??
      inferirRegiaoPeloNome(nome);
    registros.push({ nome, regiao, ...grau });
  }
  return { registros, descartadas };
}
