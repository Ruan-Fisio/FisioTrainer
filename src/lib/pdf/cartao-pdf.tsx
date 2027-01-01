import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "@react-pdf/renderer";
import {
  ALTURA_MAX_CARTAO_INTEIRO,
  ALTURA_MAX_LINHA_INTEIRA,
} from "@/lib/pdf/quebra-pagina";

const BORDA = "#e5e7eb";
const ALTURA_TOPO = 50;

const styles = StyleSheet.create({
  topo: {
    marginTop: 14,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: BORDA,
  },
  titulo: {
    fontSize: 10,
    fontWeight: 700,
    padding: 8,
    backgroundColor: "#1d3b86",
    color: "#ffffff",
  },
  linha: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: BORDA,
    paddingVertical: 5,
    paddingHorizontal: 8,
  },
});

export type LinhaCartao = {
  chave: string;
  conteudo: ReactNode;
  /** Altura estimada (`estimarAlturaLinha`): decide se a linha pode ser partida. */
  altura: number;
};

/**
 * Cartão (título + linhas) que se adapta ao tamanho do texto: inteiro na página
 * quando cabe; senão quebra entre as linhas, e uma linha maior que a página quebra
 * no meio do texto. Precisa ser filho direto da `Page` (fragments são ok): é assim que o
 * `minPresenceAhead` impede o título de ficar sozinho no pé da página.
 */
export function CartaoPdf({
  titulo,
  cabecalho,
  linhas,
  centralizar = false,
  anexo,
  alturaAnexo = 0,
}: {
  titulo: string;
  cabecalho?: ReactNode;
  linhas: LinhaCartao[];
  /** Centraliza as células na vertical (só em linhas que não quebram). */
  centralizar?: boolean;
  /** Bloco preso à última linha (ex.: gráfico da seção). */
  anexo?: ReactNode;
  alturaAnexo?: number;
}) {
  const topo = (
    <>
      <Text style={styles.titulo}>{titulo}</Text>
      {cabecalho}
    </>
  );
  const renderLinha = (linha: LinhaCartao) => {
    const inteira = linha.altura <= ALTURA_MAX_LINHA_INTEIRA;
    return (
      <View
        key={linha.chave}
        style={[styles.linha, { alignItems: centralizar && inteira ? "center" : "flex-start" }]}
        wrap={!inteira}
      >
        {linha.conteudo}
      </View>
    );
  };

  const alturaTotal = linhas.reduce((t, l) => t + l.altura, ALTURA_TOPO + alturaAnexo);
  if (alturaTotal <= ALTURA_MAX_CARTAO_INTEIRO) {
    return (
      <View wrap={false}>
        <View style={styles.topo}>{topo}</View>
        {linhas.map(renderLinha)}
        {anexo}
      </View>
    );
  }

  const ehInteira = (l: LinhaCartao | undefined) => !!l && l.altura <= ALTURA_MAX_LINHA_INTEIRA;
  // Título preso à 1ª linha e anexo preso à última, sempre que elas não quebram.
  const primeira = linhas.length > 1 && ehInteira(linhas[0]) ? linhas[0] : null;
  const ultima =
    anexo && linhas.length > 1 && ehInteira(linhas.at(-1)) ? linhas.at(-1)! : null;
  const meio = linhas.slice(primeira ? 1 : 0, ultima ? -1 : undefined);

  return (
    <>
      <View wrap={false} minPresenceAhead={primeira ? 0 : 60}>
        <View style={styles.topo}>{topo}</View>
        {primeira && renderLinha(primeira)}
      </View>
      {meio.map(renderLinha)}
      {(ultima || anexo) && (
        <View wrap={false}>
          {ultima && renderLinha(ultima)}
          {anexo}
        </View>
      )}
    </>
  );
}
