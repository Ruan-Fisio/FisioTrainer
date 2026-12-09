/**
 * Biblioteca de Testes Especiais (spec 010) — regras puras, usadas no client e no server.
 *
 * Cada teste tem procedimento fixo (indicação, passos, interpretação) e um vídeo de
 * apoio. Os campos preenchidos na avaliação dependem do teste:
 * - sempre: **Resultado** (Positivo / Negativo / Inconclusivo);
 * - mais os campos pré-definidos escolhidos no teste (`camposAvaliacao`), dentre
 *   `CAMPOS_AVALIACAO`: dor → **Dor (EVA 0–10)**, formigamento → **Houve formigamento?**, …
 * A detecção pelo texto (`sugerirCamposAvaliacao`) só SUGERE: o que vale é o que está
 * gravado no teste, editável na tela (caso a leitura automática erre).
 */
import { getLinkPreview } from "@/lib/link-preview";

/** Regiões: lista compartilhada com a Goniometria (`src/lib/regioes-corpo.ts`). */
export {
  REGIOES_CORPO as REGIOES_TESTE,
  ehRegiaoCorpo as ehRegiaoTeste,
  type RegiaoCorpo as RegiaoTeste,
} from "@/lib/regioes-corpo";

export const RESULTADO_OPCOES = ["Positivo", "Negativo", "Inconclusivo"] as const;
export const EVA_MIN = 0;
export const EVA_MAX = 10;

/** Minúsculas e sem acento, para casar o texto do teste com os padrões abaixo. */
function normalizarTexto(texto: string) {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

type DefinicaoCampo = {
  /** Rótulo no cadastro do teste (checkbox). */
  rotulo: string;
  /** Rótulo na avaliação. */
  pergunta: string;
  /** Rótulo curto (badge da listagem). */
  curto: string;
  tipo: "eva" | "sim_nao" | "numero";
  unidade?: string;
  /** Casado contra o texto normalizado (sem acento, minúsculo). */
  padrao: RegExp;
};

/**
 * Campos de avaliação pré-definidos, na ordem de exibição. Chave = o que fica gravado
 * em `TesteEspecial.camposAvaliacao` — nunca renomear uma chave sem migration.
 */
export const CAMPOS_AVALIACAO = {
  // "dor"/"dores" como palavra — não casa "dorsal", "dorsiflexão", "dormência".
  dor: {
    rotulo: "Dor — escala EVA (0 a 10)",
    pergunta: "Dor (EVA)",
    curto: "EVA",
    tipo: "eva",
    padrao: /\bdor(es)?\b/,
  },
  formigamento: {
    rotulo: "Formigamento",
    pergunta: "Houve formigamento?",
    curto: "Formigamento",
    tipo: "sim_nao",
    padrao: /formigament/,
  },
  dormencia: {
    rotulo: "Dormência",
    pergunta: "Houve dormência?",
    curto: "Dormência",
    tipo: "sim_nao",
    padrao: /dormencia/,
  },
  fraqueza: {
    rotulo: "Fraqueza",
    pergunta: "Houve fraqueza?",
    curto: "Fraqueza",
    tipo: "sim_nao",
    padrao: /fraqueza/,
  },
  instabilidade: {
    rotulo: "Instabilidade",
    pergunta: "Houve instabilidade?",
    curto: "Instabilidade",
    tipo: "sim_nao",
    padrao: /instabilidade|instavel/,
  },
  estalido: {
    rotulo: "Estalido ou crepitação",
    pergunta: "Houve estalido ou crepitação?",
    curto: "Estalido",
    tipo: "sim_nao",
    padrao: /estalido|crepita/,
  },
  apreensao: {
    rotulo: "Apreensão",
    pergunta: "Houve apreensão?",
    curto: "Apreensão",
    tipo: "sim_nao",
    padrao: /apreensao/,
  },
  limitacao: {
    rotulo: "Limitação de movimento",
    pergunta: "Houve limitação de movimento?",
    curto: "Limitação",
    tipo: "sim_nao",
    padrao: /limitacao|restricao/,
  },
  assimetria: {
    rotulo: "Assimetria",
    pergunta: "Houve assimetria?",
    curto: "Assimetria",
    tipo: "sim_nao",
    padrao: /assimetri/,
  },
  tontura: {
    rotulo: "Tontura ou vertigem",
    pergunta: "Houve tontura ou vertigem?",
    curto: "Tontura",
    tipo: "sim_nao",
    padrao: /tontura|vertigem|nausea|nistagmo/,
  },
  medida: {
    rotulo: "Medida em centímetros",
    pergunta: "Medida",
    curto: "Medida (cm)",
    tipo: "numero",
    unidade: "cm",
    padrao: /\bmeca\b|\bmedida\b|distancia entre/,
  },
} as const satisfies Record<string, DefinicaoCampo>;

export type CampoAvaliacaoChave = keyof typeof CAMPOS_AVALIACAO;

export const CHAVES_CAMPOS_AVALIACAO = Object.keys(CAMPOS_AVALIACAO) as CampoAvaliacaoChave[];

export function ehCampoAvaliacao(chave: string): chave is CampoAvaliacaoChave {
  return Object.hasOwn(CAMPOS_AVALIACAO, chave);
}

/** Só chaves conhecidas, sem repetição, na ordem de `CAMPOS_AVALIACAO`. */
export function normalizarCamposAvaliacao(chaves: readonly string[]): CampoAvaliacaoChave[] {
  const conjunto = new Set(chaves);
  return CHAVES_CAMPOS_AVALIACAO.filter((chave) => conjunto.has(chave));
}

/** Sugere os campos da avaliação a partir do texto do teste (indicação, passos, interpretação). */
export function sugerirCamposAvaliacao(texto: {
  indicacao?: string;
  passos?: readonly string[];
  interpretacao?: string;
}): CampoAvaliacaoChave[] {
  const tudo = normalizarTexto(
    [texto.indicacao ?? "", ...(texto.passos ?? []), texto.interpretacao ?? ""].join("\n"),
  );
  return CHAVES_CAMPOS_AVALIACAO.filter((chave) => CAMPOS_AVALIACAO[chave].padrao.test(tudo));
}

export function mesmosCampos(a: readonly string[], b: readonly string[]) {
  const na = normalizarCamposAvaliacao(a);
  const nb = normalizarCamposAvaliacao(b);
  return na.length === nb.length && na.every((chave, i) => chave === nb[i]);
}

/** O que a tela precisa para mostrar um teste (listagem, modal de apoio). */
export type TesteEspecialVisao = {
  id: string;
  nome: string;
  regiao: string;
  indicacao: string;
  passos: string[];
  interpretacao: string;
  videoUrl: string | null;
  camposAvaliacao: string[];
};

export type CampoResultado =
  | { chave: "resultado"; rotulo: string; tipo: "opcoes"; opcoes: readonly string[] }
  | { chave: CampoAvaliacaoChave; rotulo: string; curto: string; tipo: "eva"; min: number; max: number }
  | { chave: CampoAvaliacaoChave; rotulo: string; curto: string; tipo: "sim_nao" }
  | { chave: CampoAvaliacaoChave; rotulo: string; curto: string; tipo: "numero"; unidade: string };

/** Campos que a avaliação vai pedir para este teste, na ordem de exibição. */
export function camposResultadoDoTeste(camposAvaliacao: readonly string[]): CampoResultado[] {
  const campos: CampoResultado[] = [
    { chave: "resultado", rotulo: "Resultado", tipo: "opcoes", opcoes: RESULTADO_OPCOES },
  ];
  for (const chave of normalizarCamposAvaliacao(camposAvaliacao)) {
    const def: DefinicaoCampo = CAMPOS_AVALIACAO[chave];
    const base = { chave, rotulo: def.pergunta, curto: def.curto };
    if (def.tipo === "eva") campos.push({ ...base, tipo: "eva", min: EVA_MIN, max: EVA_MAX });
    else if (def.tipo === "numero") campos.push({ ...base, tipo: "numero", unidade: def.unidade ?? "" });
    else campos.push({ ...base, tipo: "sim_nao" });
  }
  return campos;
}

/** Rótulo curto da EVA para um valor 0–10 (faixas usuais da escala visual analógica). */
export function classificarEva(valor: number): string {
  if (valor <= 0) return "Sem dor";
  if (valor <= 2) return "Dor leve";
  if (valor <= 7) return "Dor moderada";
  return "Dor intensa";
}

/** ID do vídeo do YouTube, ou null se o link não for do YouTube. */
export function youtubeVideoId(url: string | null | undefined): string | null {
  if (!url) return null;
  const preview = getLinkPreview(url.trim());
  return preview?.type === "youtube" ? preview.videoId : null;
}

/** URL do player embutido (sem cookies de rastreamento), ou null. */
export function youtubeEmbedUrl(url: string | null | undefined): string | null {
  const id = youtubeVideoId(url);
  return id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0` : null;
}

/** Link canônico `watch?v=` (descarta `&ab_channel=` e afins). Não-YouTube volta aparado. */
export function normalizarVideoUrl(url: string): string {
  const id = youtubeVideoId(url);
  return id ? `https://www.youtube.com/watch?v=${id}` : url.trim();
}
