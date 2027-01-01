/**
 * Regras de quebra de página dos PDFs. No react-pdf, um bloco `wrap={false}` mais
 * alto que a página é ESPREMIDO nela (textos uns sobre os outros). Por isso só fica
 * inteiro o que com folga cabe numa página; a altura é estimada pelo texto.
 */

/** Largura útil de uma linha de tabela: A4 (595) − margens (64) − bordas e padding (18). */
export const LARGURA_LINHA = 513;
/** Altura útil da A4 é ~760pt; a folga absorve o erro da estimativa. */
export const ALTURA_MAX_CARTAO_INTEIRO = 500;
export const ALTURA_MAX_LINHA_INTEIRA = 300;

const LARGURA_MEDIA_CARACTERE = 0.62;
const ENTRELINHA = 1.4;
const PADDING_LINHA = 11;

export type CelulaTexto = {
  texto: string | null | undefined;
  /** Largura da coluna em % da linha. */
  largura: number;
  fonte?: number;
};

function caracteresPorLinha(largura: number, fonte: number): number {
  const pontos = (LARGURA_LINHA * largura) / 100;
  return Math.max(1, Math.floor(pontos / (fonte * LARGURA_MEDIA_CARACTERE)));
}

export function estimarAlturaTexto({ texto, largura, fonte = 9 }: CelulaTexto): number {
  const porLinha = caracteresPorLinha(largura, fonte);
  const linhas = (texto ?? "")
    .split("\n")
    .reduce((total, trecho) => total + Math.max(1, Math.ceil(trecho.length / porLinha)), 0);
  return linhas * fonte * ENTRELINHA;
}

/** Altura da linha da tabela = a da célula mais alta. */
export function estimarAlturaLinha(celulas: CelulaTexto[]): number {
  return Math.max(0, ...celulas.map(estimarAlturaTexto)) + PADDING_LINHA;
}

/**
 * `hyphenationCallback` para uma coluna: palavra que cabe nela nunca é hifenizada
 * (o padrão do react-pdf usa sílabas do inglês); a que não cabe é partida em
 * pedaços, para não invadir a coluna vizinha.
 */
export function quebrarPalavras(largura: number, fonte = 9) {
  const max = caracteresPorLinha(largura, fonte);
  const pedaco = Math.max(3, Math.floor(max / 2));
  return (palavra: string | null): string[] => {
    if (!palavra) return [];
    if (palavra.length <= max) return [palavra];
    const partes: string[] = [];
    for (let i = 0; i < palavra.length; i += pedaco) {
      partes.push(palavra.slice(i, i + pedaco));
    }
    return partes;
  };
}
