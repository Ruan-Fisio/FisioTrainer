/**
 * Valor de uma coluna de exame do tipo `TESTE_ESPECIAL` (como a Goniometria): JSON
 * `[{ nome, regiao, lado?, camposAvaliacao, resultado }]`.
 *
 * Nome, região e campos de avaliação são COPIADOS do teste da biblioteca no momento
 * do preenchimento — editar ou excluir o teste depois não altera execuções gravadas,
 * e a leitura (detalhe, comparativo, PDF) não precisa consultar a biblioteca.
 * Ler sempre com `parseTestesEspeciaisValor` (tolera vazio/inválido), nunca `JSON.parse`.
 */
import { camposResultadoDoTeste, classificarEva } from "@/lib/testes-especiais";

/** Valor preenchido por campo: `resultado` → opção, EVA/medida → número, sim/não → boolean. */
export type ResultadoTesteValor = Record<string, string | number | boolean | null>;

export type TesteEspecialEntry = {
  nome: string;
  regiao?: string;
  /** Esquerdo/Direito/Bilateral — só quando o campo identifica o lado. */
  lado?: string;
  camposAvaliacao: string[];
  resultado: ResultadoTesteValor;
};

function ehResultado(valor: unknown): valor is ResultadoTesteValor {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) return false;
  return Object.values(valor).every(
    (v) => v === null || ["string", "number", "boolean"].includes(typeof v),
  );
}

export function parseTestesEspeciaisValor(valor: string): TesteEspecialEntry[] {
  if (!valor) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(valor);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter((item) => !!item && typeof item === "object" && typeof item.nome === "string")
    .map((item) => ({
      nome: item.nome,
      regiao: typeof item.regiao === "string" ? item.regiao : undefined,
      lado: typeof item.lado === "string" ? item.lado : undefined,
      camposAvaliacao: Array.isArray(item.camposAvaliacao)
        ? item.camposAvaliacao.filter((c: unknown): c is string => typeof c === "string")
        : [],
      resultado: ehResultado(item.resultado) ? item.resultado : {},
    }));
}

/** Sem nenhum teste → "" (vazio de verdade, como os outros tipos). */
export function serializarTestesEspeciais(entries: TesteEspecialEntry[]): string {
  return entries.length > 0 ? JSON.stringify(entries) : "";
}

/** Retorno (exame não-sombra): mesmos testes e lados da avaliação, resultados em branco. */
export function testesParaRetorno(entries: TesteEspecialEntry[]): TesteEspecialEntry[] {
  return entries.map((entry) => ({ ...entry, resultado: {} }));
}

function formatarNumero(valor: number) {
  return String(valor).replace(".", ",");
}

export type ItemResultadoTeste = {
  /** Chave do campo (`resultado`, `dor`, `formigamento`…). */
  chave: string;
  /** Rótulo curto para tabelas/resumos ("Resultado", "EVA", "Formigamento"). */
  rotulo: string;
  tipo: "opcoes" | "eva" | "sim_nao" | "numero";
  /** Texto pronto para exibir, ou null se o campo não foi preenchido. */
  texto: string | null;
  /** Número para gráfico/progresso (EVA e medida); null nos demais. */
  numero: number | null;
  unidade: string | null;
};

/**
 * Um item por campo que o teste pede (mesma ordem de `camposResultadoDoTeste`),
 * preenchido ou não. Valor de tipo inesperado (dado corrompido) conta como vazio.
 */
export function itensResultadoTeste(entry: TesteEspecialEntry): ItemResultadoTeste[] {
  return camposResultadoDoTeste(entry.camposAvaliacao).map((campo) => {
    const bruto = entry.resultado[campo.chave];
    if (campo.tipo === "opcoes") {
      const texto = typeof bruto === "string" && bruto ? bruto : null;
      return { chave: campo.chave, rotulo: campo.rotulo, tipo: "opcoes", texto, numero: null, unidade: null };
    }
    if (campo.tipo === "eva") {
      const numero = typeof bruto === "number" && Number.isFinite(bruto) ? bruto : null;
      return {
        chave: campo.chave,
        rotulo: campo.curto,
        tipo: "eva",
        texto: numero === null ? null : `${formatarNumero(numero)} (${classificarEva(numero)})`,
        numero,
        unidade: null,
      };
    }
    if (campo.tipo === "numero") {
      const numero = typeof bruto === "number" && Number.isFinite(bruto) ? bruto : null;
      return {
        chave: campo.chave,
        rotulo: campo.curto,
        tipo: "numero",
        texto: numero === null ? null : `${formatarNumero(numero)} ${campo.unidade}`.trim(),
        numero,
        unidade: campo.unidade || null,
      };
    }
    return {
      chave: campo.chave,
      rotulo: campo.curto,
      tipo: "sim_nao",
      texto: typeof bruto === "boolean" ? (bruto ? "Sim" : "Não") : null,
      numero: null,
      unidade: null,
    };
  });
}

/** "Positivo · EVA: 6 (Dor moderada) · Formigamento: Sim" — só os campos preenchidos. */
export function resumoResultadoTeste(entry: TesteEspecialEntry): string {
  return itensResultadoTeste(entry)
    .filter((item) => item.texto !== null)
    .map((item) => (item.chave === "resultado" ? item.texto : `${item.rotulo}: ${item.texto}`))
    .join(" · ");
}

/** Uma linha de texto por teste (PDF, resumos): "Teste de Neer (Direito): Positivo · EVA: 6 (…)". */
export function textoTesteEspecial(entry: TesteEspecialEntry): string {
  const nome = `${entry.nome}${entry.lado ? ` (${entry.lado})` : ""}`;
  const resumo = resumoResultadoTeste(entry);
  return resumo ? `${nome}: ${resumo}` : nome;
}
