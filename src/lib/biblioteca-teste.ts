// Construtor de Testes Especiais (spec 008): lógica pura das bibliotecas —
// definição dos campos, validação dos itens (schema montado a partir dos
// campos), valor gravado na execução do exame e formatação para tela/PDF.

import { z } from "zod";
import {
  formatarGrauIdeal,
  grauIdealSchema,
  type GrauIdeal,
} from "@/lib/goniometria-ideal";

export type EscopoCampo = "CADASTRO" | "RESULTADO";
export type TipoCampo =
  | "TEXTO_CURTO"
  | "TEXTO_LONGO"
  | "NUMERO"
  | "FAIXA_GRAUS"
  | "OPCOES"
  | "IMAGEM"
  | "ESCALA"
  | "GRAU";

/** Tipos de cada escopo, na ordem do seletor. */
export const TIPOS_POR_ESCOPO: Record<EscopoCampo, TipoCampo[]> = {
  CADASTRO: ["TEXTO_CURTO", "TEXTO_LONGO", "NUMERO", "FAIXA_GRAUS", "OPCOES", "IMAGEM"],
  RESULTADO: ["OPCOES", "ESCALA", "NUMERO", "GRAU", "TEXTO_CURTO"],
};

export const ROTULO_TIPO: Record<TipoCampo, string> = {
  TEXTO_CURTO: "Texto curto",
  TEXTO_LONGO: "Texto longo",
  NUMERO: "Número",
  FAIXA_GRAUS: "Faixa de graus",
  OPCOES: "Lista de opções",
  IMAGEM: "Imagem",
  ESCALA: "Escala",
  GRAU: "Grau (°)",
};

export const ROTULO_ESCOPO: Record<EscopoCampo, string> = {
  CADASTRO: "Cadastro do item",
  RESULTADO: "Resultado na avaliação",
};

export type CampoBiblioteca = {
  id: string;
  nome: string;
  escopo: EscopoCampo;
  tipo: TipoCampo;
  obrigatorio: boolean;
  opcoes: string[];
  unidade: string | null;
  escalaMin: number | null;
  escalaMax: number | null;
  agrupador: boolean;
};

export type ImagemItem = { chave: string; nomeOriginal: string; mime: string };

// ---------------------------------------------------------------------------
// Definição de campo (aba Campos do construtor)
// ---------------------------------------------------------------------------

const textoOpcional = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z.string().trim().max(20, "Unidade deve ter no máximo 20 caracteres").nullable().optional(),
);
const inteiroOpcional = z.preprocess(
  (v) => (v === "" || v === undefined ? null : v),
  z.coerce.number().int("Use números inteiros na escala").nullable(),
);

export const campoDefinicaoSchema = z
  .object({
    nome: z.string().trim().min(1, "Nome do campo é obrigatório").max(80, "Nome muito longo"),
    escopo: z.enum(["CADASTRO", "RESULTADO"]),
    tipo: z.enum(["TEXTO_CURTO", "TEXTO_LONGO", "NUMERO", "FAIXA_GRAUS", "OPCOES", "IMAGEM", "ESCALA", "GRAU"]),
    obrigatorio: z.boolean().default(false),
    opcoes: z.array(z.string().trim()).default([]),
    unidade: textoOpcional,
    escalaMin: inteiroOpcional,
    escalaMax: inteiroOpcional,
    agrupador: z.boolean().default(false),
  })
  .superRefine((c, ctx) => {
    if (!TIPOS_POR_ESCOPO[c.escopo].includes(c.tipo)) {
      ctx.addIssue({
        code: "custom",
        path: ["tipo"],
        message: `"${ROTULO_TIPO[c.tipo]}" não está disponível para ${ROTULO_ESCOPO[c.escopo].toLowerCase()}`,
      });
    }
    if (c.tipo === "OPCOES") {
      const opcoes = c.opcoes.filter(Boolean);
      if (opcoes.length < 2) {
        ctx.addIssue({ code: "custom", path: ["opcoes"], message: "Adicione ao menos duas opções" });
      }
      const normalizadas = opcoes.map((o) => o.toLowerCase());
      if (new Set(normalizadas).size !== normalizadas.length) {
        ctx.addIssue({ code: "custom", path: ["opcoes"], message: "Há opções repetidas" });
      }
    }
    if (c.tipo === "ESCALA") {
      if (c.escalaMin == null || c.escalaMax == null) {
        ctx.addIssue({ code: "custom", path: ["escalaMax"], message: "Informe o início e o fim da escala" });
      } else if (c.escalaMin >= c.escalaMax) {
        ctx.addIssue({ code: "custom", path: ["escalaMax"], message: "O fim da escala deve ser maior que o início" });
      }
    }
    if (c.agrupador && !(c.escopo === "CADASTRO" && c.tipo === "OPCOES")) {
      ctx.addIssue({
        code: "custom",
        path: ["agrupador"],
        message: "Só um campo de cadastro do tipo lista de opções pode agrupar os itens",
      });
    }
  })
  .transform((c) => ({
    ...c,
    opcoes: c.tipo === "OPCOES" ? c.opcoes.filter(Boolean) : [],
    unidade: c.tipo === "NUMERO" ? (c.unidade ?? null) : null,
    escalaMin: c.tipo === "ESCALA" ? c.escalaMin : null,
    escalaMax: c.tipo === "ESCALA" ? c.escalaMax : null,
    agrupador: c.agrupador && c.escopo === "CADASTRO" && c.tipo === "OPCOES",
  }));

export type CampoDefinicao = z.output<typeof campoDefinicaoSchema>;

// ---------------------------------------------------------------------------
// Itens (aba Itens): schema montado a partir dos campos de cadastro
// ---------------------------------------------------------------------------

const imagemItemSchema = z.object({
  chave: z.string().min(1),
  nomeOriginal: z.string().min(1),
  mime: z.string().regex(/^image\//, "O arquivo precisa ser uma imagem"),
});

function vazio(v: unknown) {
  return v === undefined || v === null || (typeof v === "string" && v.trim() === "");
}

function schemaValorCadastro(campo: CampoBiblioteca): z.ZodType<unknown> {
  switch (campo.tipo) {
    case "TEXTO_CURTO":
      return z.string().trim().max(200, `${campo.nome}: no máximo 200 caracteres`);
    case "TEXTO_LONGO":
      return z.string().trim().max(5000, `${campo.nome}: no máximo 5000 caracteres`);
    case "NUMERO":
      return z.coerce.number({ message: `${campo.nome} deve ser um número` }).refine(Number.isFinite, {
        message: `${campo.nome} deve ser um número`,
      });
    case "FAIXA_GRAUS":
      return grauIdealSchema;
    case "OPCOES":
      return z.string().refine((v) => campo.opcoes.includes(v), {
        message: `${campo.nome}: escolha uma das opções`,
      });
    case "IMAGEM":
      return imagemItemSchema;
    default:
      return z.unknown();
  }
}

/**
 * Valida `{ nome, valores }` de um item. Campos removidos (fora de `campos`)
 * têm o valor antigo preservado — só os ativos são validados/normalizados.
 */
export function montarSchemaItem(campos: CampoBiblioteca[]) {
  const cadastro = campos.filter((c) => c.escopo === "CADASTRO");
  return z
    .object({
      nome: z.string().trim().min(2, "Nome deve ter ao menos 2 caracteres").max(120, "Nome muito longo"),
      valores: z.record(z.string(), z.unknown()).default({}),
    })
    .superRefine((item, ctx) => {
      for (const campo of cadastro) {
        const valor = item.valores[campo.id];
        if (vazio(valor)) {
          if (campo.obrigatorio) {
            ctx.addIssue({ code: "custom", path: ["valores", campo.id], message: `${campo.nome} é obrigatório` });
          }
          continue;
        }
        const r = schemaValorCadastro(campo).safeParse(valor);
        if (!r.success) {
          ctx.addIssue({
            code: "custom",
            path: ["valores", campo.id],
            message: r.error.issues[0]?.message ?? `${campo.nome} inválido`,
          });
        }
      }
    })
    .transform((item) => {
      const valores: Record<string, unknown> = { ...item.valores };
      for (const campo of cadastro) {
        const valor = valores[campo.id];
        if (vazio(valor)) {
          delete valores[campo.id];
          continue;
        }
        const r = schemaValorCadastro(campo).safeParse(valor);
        if (r.success) valores[campo.id] = r.data;
      }
      return { nome: item.nome, valores };
    });
}

/** Valores do item lidos do banco (Json) — tolera qualquer coisa. */
export function lerValoresItem(valores: unknown): Record<string, unknown> {
  return valores && typeof valores === "object" && !Array.isArray(valores)
    ? (valores as Record<string, unknown>)
    : {};
}

export function lerImagemItem(valor: unknown): ImagemItem | null {
  const r = imagemItemSchema.safeParse(valor);
  return r.success ? r.data : null;
}

/** Valor do campo agrupador do item (ex.: "Ombro"), ou null. */
export function grupoDoItem(campos: CampoBiblioteca[], valores: Record<string, unknown>): string | null {
  const agrupador = campos.find((c) => c.agrupador);
  if (!agrupador) return null;
  const valor = valores[agrupador.id];
  return typeof valor === "string" && valor ? valor : null;
}

/** Texto de um valor de cadastro para exibição (IMAGEM não vira texto). */
export function formatarValorCadastro(campo: CampoBiblioteca, valor: unknown): string | null {
  if (vazio(valor)) return null;
  switch (campo.tipo) {
    case "NUMERO":
      return typeof valor === "number" ? `${valor}${campo.unidade ? ` ${campo.unidade}` : ""}` : String(valor);
    case "FAIXA_GRAUS": {
      const r = grauIdealSchema.safeParse(valor);
      return r.success ? formatarGrauIdeal(r.data as GrauIdeal) : null;
    }
    case "IMAGEM":
      return null;
    default:
      return typeof valor === "string" ? valor : String(valor);
  }
}

// ---------------------------------------------------------------------------
// Valor na execução do exame (coluna BIBLIOTECA)
// ---------------------------------------------------------------------------

export type ValorResultado = string | number;

export type EntradaBiblioteca = {
  itemId: string;
  /** Nome e grupo copiados do item na hora da avaliação (o item pode mudar/sumir). */
  nome: string;
  grupo: string | null;
  resultados: Record<string, ValorResultado>;
};

const entradaSchema = z.object({
  itemId: z.string().min(1),
  nome: z.string().min(1),
  grupo: z.string().nullable().optional().default(null),
  resultados: z
    .record(z.string(), z.union([z.string(), z.number()]))
    .optional()
    .default({}),
});

/** Lê o JSON gravado na coluna BIBLIOTECA; entradas inválidas são ignoradas. */
export function parseValorBiblioteca(raw: string | null | undefined): EntradaBiblioteca[] {
  if (!raw) return [];
  let dados: unknown;
  try {
    dados = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(dados)) return [];
  return dados.flatMap((d) => {
    const r = entradaSchema.safeParse(d);
    return r.success ? [r.data as EntradaBiblioteca] : [];
  });
}

/** Serializa para gravar; sem entradas → "" (campo vazio). */
export function serializarValorBiblioteca(entradas: EntradaBiblioteca[]): string {
  return entradas.length === 0 ? "" : JSON.stringify(entradas);
}

/** Resultado digitado no form (string) → valor gravado; null = vazio/inválido. */
export function normalizarResultado(campo: CampoBiblioteca, texto: string): ValorResultado | null {
  const t = texto.trim();
  if (!t) return null;
  switch (campo.tipo) {
    case "OPCOES":
      return campo.opcoes.includes(t) ? t : null;
    case "ESCALA": {
      const n = Number(t);
      if (!Number.isInteger(n)) return null;
      if (campo.escalaMin != null && n < campo.escalaMin) return null;
      if (campo.escalaMax != null && n > campo.escalaMax) return null;
      return n;
    }
    case "NUMERO":
    case "GRAU": {
      const n = Number(t.replace(",", "."));
      return Number.isFinite(n) ? n : null;
    }
    default:
      return t.slice(0, 500);
  }
}

/** "Positivo", "7/10", "12 kg", "45°". */
export function formatarResultado(campo: CampoBiblioteca, valor: ValorResultado | undefined): string | null {
  if (valor === undefined || valor === "") return null;
  const numero = typeof valor === "number" ? String(valor).replace(".", ",") : valor;
  switch (campo.tipo) {
    case "ESCALA":
      return campo.escalaMax != null ? `${numero}/${campo.escalaMax}` : numero;
    case "NUMERO":
      return campo.unidade ? `${numero} ${campo.unidade}` : numero;
    case "GRAU":
      return `${numero}°`;
    default:
      return numero;
  }
}

/** Número para os gráficos (escala, número, grau); opções/texto → null. */
export function numeroDoResultado(campo: CampoBiblioteca, valor: ValorResultado | undefined): number | null {
  if (campo.tipo !== "ESCALA" && campo.tipo !== "NUMERO" && campo.tipo !== "GRAU") return null;
  return typeof valor === "number" && Number.isFinite(valor) ? valor : null;
}

/** Unidade usada no sufixo do gráfico. */
export function unidadeDoResultado(campo: CampoBiblioteca): string | null {
  if (campo.tipo === "GRAU") return "°";
  if (campo.tipo === "NUMERO") return campo.unidade;
  return null;
}

// ---------------------------------------------------------------------------
// Modelo pronto "Testes Especiais" (CA8)
// ---------------------------------------------------------------------------

export const REGIOES_TESTES_ESPECIAIS = [
  "Ombro",
  "Cotovelo",
  "Punho/Mão",
  "Coluna",
  "Quadril",
  "Joelho",
  "Tornozelo/Pé",
];

export const MODELO_TESTES_ESPECIAIS: {
  nome: string;
  descricao: string;
  campos: CampoDefinicao[];
} = {
  nome: "Testes Especiais",
  descricao: "Testes ortopédicos especiais por região do corpo.",
  campos: [
    { nome: "Região", escopo: "CADASTRO", tipo: "OPCOES", obrigatorio: true, opcoes: REGIOES_TESTES_ESPECIAIS, unidade: null, escalaMin: null, escalaMax: null, agrupador: true },
    { nome: "Imagem", escopo: "CADASTRO", tipo: "IMAGEM", obrigatorio: false, opcoes: [], unidade: null, escalaMin: null, escalaMax: null, agrupador: false },
    { nome: "Descrição", escopo: "CADASTRO", tipo: "TEXTO_LONGO", obrigatorio: false, opcoes: [], unidade: null, escalaMin: null, escalaMax: null, agrupador: false },
    { nome: "Para que serve", escopo: "CADASTRO", tipo: "TEXTO_LONGO", obrigatorio: false, opcoes: [], unidade: null, escalaMin: null, escalaMax: null, agrupador: false },
    { nome: "Resultado", escopo: "RESULTADO", tipo: "OPCOES", obrigatorio: false, opcoes: ["Positivo", "Negativo", "Duvidoso"], unidade: null, escalaMin: null, escalaMax: null, agrupador: false },
    { nome: "Escala", escopo: "RESULTADO", tipo: "ESCALA", obrigatorio: false, opcoes: [], unidade: null, escalaMin: 0, escalaMax: 10, agrupador: false },
  ],
};

/** Mais de um agrupador ativo na biblioteca? (regra: no máximo um) */
export function agrupadorDuplicado(campos: { id: string; agrupador: boolean }[], novo: { id?: string; agrupador: boolean }) {
  return novo.agrupador && campos.some((c) => c.agrupador && c.id !== novo.id);
}
