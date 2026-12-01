import { ehImagem } from "@/lib/storage-keys";

type ExameParaLegenda = {
  secoes: {
    id: string;
    nome: string;
    campos: {
      nome: string;
      repetivel: boolean;
      colunas: { id: string; titulo: string }[];
    }[];
  }[];
};

export type AnexoParaRelatorio = {
  colunaId: string;
  linha: number;
  nomeOriginal: string;
  mime: string;
};

export type AnexoComLegenda<A extends AnexoParaRelatorio> = A & {
  /** "Seção — Campo — Coluna (entrada N)": para listas fora da seção. */
  legenda: string;
  /** Sem o nome da seção: a imagem já aparece dentro do bloco dela. */
  legendaNaSecao: string;
  /** Seção do exame onde a imagem foi anexada; null = coluna removida. */
  secaoId: string | null;
};

/**
 * Anexos da execução na ordem do exame (seção → campo → coluna → entrada),
 * com legenda "Seção — Campo — Coluna (entrada N)". Separa imagens (entram
 * desenhadas no PDF) dos demais arquivos (só listados pelo nome). Anexo de
 * coluna que não existe mais no exame vai para o fim, legendado pelo nome.
 */
export function organizarAnexosRelatorio<A extends AnexoParaRelatorio>(
  exame: ExameParaLegenda,
  anexos: A[],
): { imagens: AnexoComLegenda<A>[]; outros: AnexoComLegenda<A>[] } {
  const colunas = new Map<
    string,
    { ordem: number; rotulo: string; rotuloNaSecao: string; repetivel: boolean; secaoId: string }
  >();
  let ordem = 0;
  for (const secao of exame.secoes) {
    for (const campo of secao.campos) {
      for (const coluna of campo.colunas) {
        const naSecao = [campo.nome, coluna.titulo].filter(
          (p) => p && p.trim() !== "",
        );
        const partes = [secao.nome, ...naSecao].filter((p) => p && p.trim() !== "");
        colunas.set(coluna.id, {
          ordem: ordem++,
          rotulo: partes.join(" — "),
          rotuloNaSecao: naSecao.join(" — ") || secao.nome,
          repetivel: campo.repetivel,
          secaoId: secao.id,
        });
      }
    }
  }

  const ordenados = anexos
    .map((anexo, indice) => ({ anexo, indice, coluna: colunas.get(anexo.colunaId) }))
    .sort(
      (a, b) =>
        (a.coluna?.ordem ?? Infinity) - (b.coluna?.ordem ?? Infinity) ||
        a.anexo.linha - b.anexo.linha ||
        a.indice - b.indice,
    )
    .map(({ anexo, coluna }) => {
      const entrada = coluna?.repetivel ? ` (entrada ${anexo.linha + 1})` : "";
      return {
        ...anexo,
        legenda: coluna ? `${coluna.rotulo}${entrada}` : anexo.nomeOriginal,
        legendaNaSecao: coluna ? `${coluna.rotuloNaSecao}${entrada}` : anexo.nomeOriginal,
        secaoId: coluna?.secaoId ?? null,
      };
    });

  return {
    imagens: ordenados.filter((a) => ehImagem(a.mime)),
    outros: ordenados.filter((a) => !ehImagem(a.mime)),
  };
}

/** Tamanho em pontos que cabe na caixa mantendo a proporção. */
export function encaixarNaCaixa(
  largura: number,
  altura: number,
  maxLargura: number,
  maxAltura: number,
): { largura: number; altura: number } {
  if (largura <= 0 || altura <= 0) return { largura: maxLargura, altura: maxAltura };
  const escala = Math.min(maxLargura / largura, maxAltura / altura);
  return { largura: largura * escala, altura: altura * escala };
}

export type BlocoRelatorio<S, I> = {
  /** null = imagens de colunas que não existem mais no exame. */
  secaoId: string | null;
  nome: string;
  /** Tabela (e gráfico) da seção; null quando ela só tem imagens. */
  secao: S | null;
  imagens: I[];
};

/**
 * Intercala as tabelas e as imagens por seção, na ordem do exame, para o PDF
 * mostrar cada dado com seu gráfico e suas imagens logo abaixo (e não tudo no
 * fim). Seção sem valor nem imagem não entra; imagens de coluna removida vão
 * para um bloco final "Outras imagens". Seção da tabela que não está em
 * `ordem` (não deveria acontecer) entra depois das conhecidas.
 */
export function montarBlocosRelatorio<
  S extends { id: string; nome: string },
  I extends { secaoId: string | null },
>(
  ordem: { id: string; nome: string }[],
  secoes: S[],
  imagens: I[],
): BlocoRelatorio<S, I>[] {
  const tabelaPorSecao = new Map(secoes.map((s) => [s.id, s]));
  const conhecidas = new Set(ordem.map((s) => s.id));
  const blocos: BlocoRelatorio<S, I>[] = [];

  for (const { id, nome } of ordem) {
    const secao = tabelaPorSecao.get(id) ?? null;
    const daSecao = imagens.filter((i) => i.secaoId === id);
    if (secao || daSecao.length > 0) {
      blocos.push({ secaoId: id, nome, secao, imagens: daSecao });
    }
  }
  for (const secao of secoes) {
    if (!conhecidas.has(secao.id)) {
      blocos.push({ secaoId: secao.id, nome: secao.nome, secao, imagens: [] });
    }
  }
  const orfas = imagens.filter((i) => i.secaoId === null || !conhecidas.has(i.secaoId));
  if (orfas.length > 0) {
    blocos.push({ secaoId: null, nome: "Outras imagens", secao: null, imagens: orfas });
  }
  return blocos;
}
