import fs from "node:fs";
import path from "node:path";
import { Fragment } from "react";
import {
  Document,
  Page,
  View,
  Text,
  Image,
  StyleSheet,
} from "@react-pdf/renderer";
import {
  formatarNumeroGrafico,
  graficosDaSecao,
  ITENS_POR_GRAFICO_DEITADO,
  type Classificacao,
  type GraficoSecao,
  type LinhaInfo,
  type SecaoComparativo,
} from "@/lib/relatorio-comparativo";
import { encaixarNaCaixa, montarBlocosRelatorio } from "@/lib/relatorio-imagens";
import type { AnexosRelatorio, ImagemRelatorio } from "@/lib/pdf/imagens-relatorio";
import { CartaoPdf } from "@/lib/pdf/cartao-pdf";
import { estimarAlturaLinha, estimarAlturaTexto, quebrarPalavras } from "@/lib/pdf/quebra-pagina";
import { AnotacoesPdf } from "@/lib/pdf/anotacoes-pdf";

const CORES = {
  primary: "#1d3b86",
  accent: "#f19c09",
  texto: "#111827",
  mutedTexto: "#6b7280",
  borda: "#e5e7eb",
  proximoBg: "#d1fae5",
  proximoTexto: "#047857",
  moderadoBg: "#fef3c7",
  moderadoTexto: "#b45309",
  distanteBg: "#fee2e2",
  distanteTexto: "#b91c1c",
};

const styles = StyleSheet.create({
  page: {
    padding: 32,
    paddingBottom: 48, // reserva o rodapé fixo
    fontSize: 9,
    color: CORES.texto,
    fontFamily: "Helvetica",
  },
  logo: { width: 150, height: 98, objectFit: "contain", alignSelf: "center" },
  tituloBox: {
    marginTop: 12,
    paddingBottom: 8,
    borderBottomWidth: 2,
    borderBottomColor: CORES.primary,
  },
  titulo: { fontSize: 14, fontWeight: 700 },
  card: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: CORES.borda,
  },
  cardTitulo: {
    fontSize: 10,
    fontWeight: 700,
    padding: 8,
    backgroundColor: CORES.primary,
    color: "#ffffff",
  },
  linhaLabel: { width: "33%", paddingRight: 6, fontWeight: 700, color: CORES.primary },
  linhaValor: { width: "67%" },
  tabelaHeader: {
    flexDirection: "row",
    backgroundColor: "#f3f4f6",
    paddingVertical: 5,
    paddingHorizontal: 8,
  },
  tabelaHeaderCel: { fontWeight: 700, fontSize: 8, color: CORES.mutedTexto },
  legenda: {
    flexDirection: "row",
    gap: 14,
    marginTop: 10,
    fontSize: 8,
    color: CORES.mutedTexto,
  },
  legendaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  legendaSwatch: { width: 7, height: 7, borderRadius: 1 },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 32,
    right: 32,
    borderTopWidth: 1,
    borderTopColor: CORES.borda,
    paddingTop: 6,
    fontSize: 7,
    color: CORES.mutedTexto,
  },
  // No fluxo (empurrado para o pé da página): nunca fica por cima do conteúdo.
  carimbo: {
    flexGrow: 1,
    justifyContent: "flex-end",
    alignItems: "center",
    paddingTop: 24,
  },
  carimboNome: {
    fontSize: 9,
    fontWeight: 400,
    textAlign: "center",
  },
  carimboRegistro: {
    marginTop: 2,
    fontSize: 8,
    color: CORES.mutedTexto,
    textAlign: "center",
  },
});

function classificacaoCores(classificacao: Classificacao | null) {
  if (classificacao === "proximo")
    return { bg: CORES.proximoBg, texto: CORES.proximoTexto };
  if (classificacao === "moderado")
    return { bg: CORES.moderadoBg, texto: CORES.moderadoTexto };
  if (classificacao === "distante")
    return { bg: CORES.distanteBg, texto: CORES.distanteTexto };
  return { bg: "transparent", texto: CORES.mutedTexto };
}

function formatarSinal(valor: number) {
  const arredondado = Math.round(valor * 10) / 10;
  return arredondado > 0 ? `+${arredondado}` : `${arredondado}`;
}

function InfoCard({ titulo, linhas }: { titulo: string; linhas: LinhaInfo[] }) {
  if (linhas.length === 0) return null;
  return (
    <CartaoPdf
      titulo={titulo}
      linhas={linhas.map((linha, i) => ({
        chave: `${i}-${linha.label}`,
        altura: estimarAlturaLinha([
          { texto: linha.label, largura: 33 },
          { texto: linha.valor, largura: 67 },
        ]),
        conteudo: (
          <>
            <Text style={styles.linhaLabel} hyphenationCallback={quebrarPalavras(33)}>
              {linha.label}
            </Text>
            <Text style={styles.linhaValor} hyphenationCallback={quebrarPalavras(67)}>
              {linha.valor}
            </Text>
          </>
        ),
      }))}
    />
  );
}

export type ModoRelatorio = "comparativo" | "individual";

function SecaoTabela({
  secao,
  modo,
}: {
  secao: SecaoComparativo;
  modo: ModoRelatorio;
}) {
  const individual = modo === "individual";
  const temIdeal = secao.linhas.some((linha) => linha.valorIdeal !== null);
  // Individual: Campo + Valor (+ Ideal e Dist.); comparativo: + Retorno/Progr.
  const larguraCampo = individual ? (temIdeal ? 46 : 55) : temIdeal ? 34 : 40;
  const larguraValor = individual ? (temIdeal ? 18 : 45) : temIdeal ? 11 : 20;
  const colCampoStyle = { width: `${larguraCampo}%`, paddingRight: 6 };
  const colValorStyle = { width: `${larguraValor}%`, paddingRight: 4 };
  const quebrarCampo = quebrarPalavras(larguraCampo);
  const quebrarValor = quebrarPalavras(larguraValor);

  return (
    <CartaoPdf
      titulo={secao.nome}
      centralizar
      cabecalho={
      <View style={styles.tabelaHeader}>
        <Text style={[styles.tabelaHeaderCel, colCampoStyle]}>Campo</Text>
        {temIdeal && (
          <Text style={[styles.tabelaHeaderCel, colValorStyle]}>Ideal</Text>
        )}
        <Text style={[styles.tabelaHeaderCel, colValorStyle]}>
          {individual ? "Valor" : "Avaliação"}
        </Text>
        {temIdeal && (
          <Text style={[styles.tabelaHeaderCel, colValorStyle]}>Dist.</Text>
        )}
        {!individual && (
          <Text style={[styles.tabelaHeaderCel, colValorStyle]}>Retorno</Text>
        )}
        {!individual && temIdeal && (
          <>
            <Text style={[styles.tabelaHeaderCel, colValorStyle]}>Dist.</Text>
            <Text style={[styles.tabelaHeaderCel, colValorStyle]}>Progr.</Text>
          </>
        )}
      </View>
      }
      linhas={secao.linhas.map((linha) => {
        const cores = classificacaoCores(linha.classificacaoAvaliacao);
        const coresRetorno = classificacaoCores(linha.classificacaoRetorno);
        const progressoCor =
          linha.progresso === null
            ? CORES.mutedTexto
            : linha.progresso > 0
              ? CORES.proximoTexto
              : linha.progresso < 0
                ? CORES.distanteTexto
                : CORES.texto;
        return {
          chave: linha.chave,
          altura:
            estimarAlturaLinha([
              { texto: linha.rotulo, largura: larguraCampo },
              { texto: linha.valorIdeal, largura: larguraValor },
              { texto: linha.avaliacaoValor, largura: larguraValor },
              { texto: linha.retornoValor, largura: larguraValor },
            ]) +
            (linha.lado ? 13 : 0) +
            (linha.contexto
              ? 2 + estimarAlturaTexto({ texto: linha.contexto, largura: larguraCampo, fonte: 7 })
              : 0),
          conteudo: (
            <>
            <View style={colCampoStyle}>
              <Text style={{ fontWeight: 700 }} hyphenationCallback={quebrarCampo}>
                {linha.rotulo}
              </Text>
              {linha.lado && (
                <Text
                  style={{
                    marginTop: 2,
                    alignSelf: "flex-start",
                    backgroundColor: "#f3f4f6",
                    color: CORES.mutedTexto,
                    fontSize: 6,
                    fontWeight: 700,
                    paddingVertical: 1,
                    paddingHorizontal: 3,
                    borderRadius: 2,
                  }}
                >
                  {linha.lado}
                </Text>
              )}
              {linha.contexto && (
                <Text
                  style={{ color: CORES.mutedTexto, fontSize: 7, marginTop: 2 }}
                  hyphenationCallback={quebrarCampo}
                >
                  {linha.contexto}
                </Text>
              )}
            </View>
            {temIdeal && (
              <Text style={colValorStyle} hyphenationCallback={quebrarValor}>
                {/* A Helvetica do PDF não tem o glifo "→" (saía "'"). */}
                {linha.valorIdeal?.replace(/\s*→\s*/g, " a ") ?? "—"}
              </Text>
            )}
            <Text style={colValorStyle} hyphenationCallback={quebrarValor}>
                {linha.avaliacaoValor ?? "—"}
              </Text>
            {temIdeal && (
              <View style={colValorStyle}>
                <Text
                  style={{
                    backgroundColor: cores.bg,
                    color: cores.texto,
                    fontWeight: 700,
                    paddingVertical: 2,
                    paddingHorizontal: 4,
                    borderRadius: 3,
                    alignSelf: "flex-start",
                  }}
                >
                  {linha.avaliacaoDist !== null
                    ? formatarSinal(linha.avaliacaoDist)
                    : "—"}
                </Text>
              </View>
            )}
            {!individual && (
              <Text style={colValorStyle} hyphenationCallback={quebrarValor}>
                {linha.retornoValor ?? "—"}
              </Text>
            )}
            {!individual && temIdeal && (
              <>
                <View style={colValorStyle}>
                  <Text
                    style={{
                      backgroundColor: coresRetorno.bg,
                      color: coresRetorno.texto,
                      fontWeight: 700,
                      paddingVertical: 2,
                      paddingHorizontal: 4,
                      borderRadius: 3,
                      alignSelf: "flex-start",
                    }}
                  >
                    {linha.retornoDist !== null
                      ? formatarSinal(linha.retornoDist)
                      : "—"}
                  </Text>
                </View>
                <Text
                  style={[
                    colValorStyle,
                    { color: progressoCor, fontWeight: 700 },
                  ]}
                >
                  {linha.progresso !== null
                    ? formatarSinal(linha.progresso)
                    : "—"}
                </Text>
              </>
            )}
            </>
          ),
        };
      })}
    />
  );
}

/** Azul = avaliação, laranja = retorno (reavaliação), em todo o relatório. */
const CORES_SERIE = {
  avaliacao: { barra: CORES.primary, texto: CORES.primary },
  retorno: { barra: CORES.accent, texto: "#b06f06" },
} as const;

export type SerieGrafico = {
  /** Ex.: "Avaliação — 25/11/2026". */
  rotulo: string;
  tipo: keyof typeof CORES_SERIE;
};

/** Quanto da faixa a maior barra ocupa (o resto fica para o valor escrito). */
const BARRA_MAX_PCT = 80;

/**
 * Barras horizontais (deitadas) com flexbox: cada item é uma linha com o
 * rótulo à esquerda e uma barra por série (avaliação, retorno) à direita,
 * com o valor escrito na ponta. Gráficos empilhados um abaixo do outro, logo
 * abaixo da tabela da seção. Flex em vez de SVG: um viewBox fixo não acompanha
 * a largura da página.
 */
function GraficoBarras({
  grafico,
  series,
  mostrarTitulo,
}: {
  grafico: GraficoSecao;
  series: SerieGrafico[];
  mostrarTitulo: boolean;
}) {
  const maiorValor = Math.max(
    1,
    ...grafico.itens.flatMap((item) => [
      Math.abs(item.avaliacao ?? 0),
      Math.abs(item.retorno ?? 0),
    ]),
  );

  return (
    <View
      style={{
        borderWidth: 1,
        borderTopWidth: 0,
        borderColor: CORES.borda,
        paddingVertical: 8,
        paddingHorizontal: 10,
      }}
      wrap={false}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: mostrarTitulo ? "space-between" : "flex-end",
          alignItems: "center",
          marginBottom: 6,
        }}
      >
        {mostrarTitulo && (
          <Text style={{ fontSize: 8, fontWeight: 700, color: CORES.primary }}>
            {grafico.titulo}
          </Text>
        )}
        <View style={{ flexDirection: "row", gap: 10 }}>
          {series.map((serie) => (
            <View key={serie.rotulo} style={styles.legendaItem}>
              <View
                style={[
                  styles.legendaSwatch,
                  { backgroundColor: CORES_SERIE[serie.tipo].barra },
                ]}
              />
              <Text style={{ fontSize: 7, color: CORES.mutedTexto }}>
                {serie.rotulo}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {grafico.itens.map((item) => (
        <View
          key={item.chave}
          style={{ flexDirection: "row", alignItems: "center", marginBottom: 3 }}
          wrap={false}
        >
          <Text
            style={{
              width: "30%",
              paddingRight: 6,
              fontSize: 7,
              color: CORES.texto,
              textAlign: "right",
            }}
            hyphenationCallback={quebrarPalavras(28, 7)}
          >
            {item.rotulo}
          </Text>
          <View
            style={{
              width: "70%",
              borderLeftWidth: 1,
              borderLeftColor: CORES.mutedTexto,
              paddingVertical: 1,
            }}
          >
            {[item.avaliacao, item.retorno].map((valor, i) => {
              const serie = series[i];
              if (!serie || valor === null) return null;
              const cores = CORES_SERIE[serie.tipo];
              return (
                <View
                  key={serie.tipo}
                  style={{ flexDirection: "row", alignItems: "center", marginVertical: 1 }}
                >
                  <View
                    style={{
                      width: `${Math.max((Math.abs(valor) / maiorValor) * BARRA_MAX_PCT, 0.5)}%`,
                      height: 7,
                      backgroundColor: cores.barra,
                      borderTopRightRadius: 2,
                      borderBottomRightRadius: 2,
                    }}
                  />
                  <Text
                    style={{
                      marginLeft: 3,
                      fontSize: 6.5,
                      fontWeight: 700,
                      color: cores.texto,
                    }}
                  >
                    {`${formatarNumeroGrafico(valor)}${grafico.sufixo}`}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

export type ProfissionalInfo = {
  nome: string;
  cref?: string | null;
  crefito?: string | null;
} | null;

export type RelatorioPdfProps = {
  titulo: string;
  pacienteNome: string;
  dadosPaciente: LinhaInfo[];
  historico: LinhaInfo[];
  sessao: LinhaInfo[];
  secoes: SecaoComparativo[];
  /**
   * Séries dos gráficos, na ordem dos valores (avaliação, retorno), com a
   * data no rótulo. No individual há uma só — laranja se a execução é Retorno.
   */
  series: SerieGrafico[];
  /** Seções do exame na ordem, para intercalar seções que só têm imagens. */
  ordemSecoes?: { id: string; nome: string }[];
  temLinhaComIdeal: boolean;
  geradoEm: string;
  profissional?: ProfissionalInfo;
  historicoClinico?: string | null;
  /** "individual": uma execução só, sem colunas de retorno/progresso. */
  modo?: ModoRelatorio;
  /** Imagens (com anotações) vão na seção delas; os demais anexos no fim. */
  anexos?: AnexosRelatorio;
};

// Duas imagens por linha (fotos posturais são retrato); largura útil da A4 = 531pt.
const IMAGEM_MAX_LARGURA = 255;
const IMAGEM_MAX_ALTURA = 330;

function ImagemAnexo({ imagem }: { imagem: ImagemRelatorio }) {
  const caixa = encaixarNaCaixa(
    imagem.largura,
    imagem.altura,
    IMAGEM_MAX_LARGURA,
    IMAGEM_MAX_ALTURA,
  );
  return (
    <View style={{ width: "50%", padding: 4, alignItems: "center" }} wrap={false}>
      <View style={{ width: caixa.largura, height: caixa.altura, position: "relative" }}>
        {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image, not an HTML img */}
        <Image
          src={{ data: imagem.data, format: "jpg" }}
          style={{ width: caixa.largura, height: caixa.altura }}
        />
        {imagem.anotacoes && imagem.anotacoes.formas.length > 0 && (
          <AnotacoesPdf
            anotacoes={imagem.anotacoes}
            largura={caixa.largura}
            altura={caixa.altura}
          />
        )}
      </View>
      <Text
        style={{
          marginTop: 4,
          fontSize: 8,
          fontWeight: 700,
          color: CORES.primary,
          textAlign: "center",
        }}
      >
        {imagem.legendaNaSecao}
      </Text>
      <Text style={{ fontSize: 7, color: CORES.mutedTexto, textAlign: "center" }}>
        {imagem.nomeOriginal}
      </Text>
    </View>
  );
}

function GradeImagens({ imagens }: { imagens: ImagemRelatorio[] }) {
  if (imagens.length === 0) return null;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 6 }}>
      {imagens.map((imagem, i) => (
        <ImagemAnexo key={i} imagem={imagem} />
      ))}
    </View>
  );
}

function OutrosAnexos({ outros }: { outros: AnexosRelatorio["outros"] }) {
  if (outros.length === 0) return null;
  return (
    <InfoCard
      titulo="Outros anexos"
      linhas={outros.map((anexo) => ({
        label: anexo.legenda,
        valor: `${anexo.nomeOriginal}${anexo.falhou ? " (não foi possível incluir a imagem)" : ""}`,
      }))}
    />
  );
}

function Carimbo({
  profissional,
  noFluxo = false,
}: {
  profissional: ProfissionalInfo;
  /** No fim do conteúdo (não fixo no rodapé), para não sobrepor imagens. */
  noFluxo?: boolean;
}) {
  if (!profissional) return null;
  const registro = [
    profissional.cref ? `CREF ${profissional.cref}` : null,
    profissional.crefito ? `CREFITO ${profissional.crefito}` : null,
  ]
    .filter(Boolean)
    .join(" — ");

  return (
    <View
      style={noFluxo ? { marginTop: 40, alignItems: "center" } : styles.carimbo}
      wrap={false}
    >
      <Text style={styles.carimboNome}>{profissional.nome}</Text>
      {registro && <Text style={styles.carimboRegistro}>{registro}</Text>}
    </View>
  );
}

export function RelatorioPdfDocument({
  titulo,
  pacienteNome,
  dadosPaciente,
  historico,
  sessao,
  secoes,
  series,
  ordemSecoes,
  temLinhaComIdeal,
  geradoEm,
  profissional,
  historicoClinico,
  modo = "comparativo",
  anexos,
}: RelatorioPdfProps) {
  const temAnexos =
    !!anexos && (anexos.imagens.length > 0 || anexos.outros.length > 0);
  const blocos = montarBlocosRelatorio(
    ordemSecoes ?? [],
    secoes,
    anexos?.imagens ?? [],
  );

  const logoBuffer = fs.readFileSync(
    path.join(process.cwd(), "public", "logo.png"),
  );

  return (
    <Document>
      <Page
        size="A4"
        style={styles.page}
        wrap
      >
        {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image, not an HTML img */}
        <Image src={{ data: logoBuffer, format: "png" }} style={styles.logo} />
        <View style={styles.tituloBox}>
          <Text style={styles.titulo}>
            {titulo} — {pacienteNome}
          </Text>
        </View>

        {historicoClinico && (
          <CartaoPdf
            titulo="Histórico clínico"
            linhas={[
              {
                chave: "historico",
                altura: estimarAlturaLinha([{ texto: historicoClinico, largura: 100 }]),
                conteudo: (
                  <Text style={{ width: "100%" }} hyphenationCallback={quebrarPalavras(100)}>
                    {historicoClinico}
                  </Text>
                ),
              },
            ]}
          />
        )}

        <InfoCard titulo="Dados do paciente" linhas={dadosPaciente} />
        <InfoCard titulo="Histórico clínico" linhas={historico} />
        <InfoCard titulo="Sessão" linhas={sessao} />

        {blocos.length === 0 && (
          <Text style={{ marginTop: 14, color: CORES.mutedTexto }}>
            {modo === "individual"
              ? "Nenhum valor preenchido neste exame."
              : "Nenhum valor preenchido em comum entre a avaliação e o retorno selecionado."}
          </Text>
        )}

        {temLinhaComIdeal && (
          <View style={styles.legenda}>
            <View style={styles.legendaItem}>
              <View
                style={[
                  styles.legendaSwatch,
                  { backgroundColor: CORES.proximoTexto },
                ]}
              />
              <Text>Próximo do ideal (dist. até 5)</Text>
            </View>
            <View style={styles.legendaItem}>
              <View
                style={[
                  styles.legendaSwatch,
                  { backgroundColor: CORES.moderadoTexto },
                ]}
              />
              <Text>Distância moderada (5–15)</Text>
            </View>
            <View style={styles.legendaItem}>
              <View
                style={[
                  styles.legendaSwatch,
                  { backgroundColor: CORES.distanteTexto },
                ]}
              />
              <Text>Distante do ideal (&gt; 15)</Text>
            </View>
          </View>
        )}

        {/* Cada seção: tabela → gráfico(s) → imagens, sem repetir nada no fim. */}
        {blocos.map((bloco) => {
          const graficos = bloco.secao
            ? graficosDaSecao(bloco.secao, ITENS_POR_GRAFICO_DEITADO)
            : [];
          return (
            <Fragment key={bloco.secaoId ?? "outras"}>
              {bloco.secao ? (
                <>
                  <SecaoTabela secao={bloco.secao} modo={modo} />
                  {graficos.map((grafico) => (
                    <GraficoBarras
                      key={grafico.titulo}
                      grafico={grafico}
                      series={series}
                      mostrarTitulo={graficos.length > 1}
                    />
                  ))}
                  <GradeImagens imagens={bloco.imagens} />
                </>
              ) : (
                <>
                  {/* Título preso à 1ª linha de imagens: nunca fica sozinho no pé da página. */}
                  <View wrap={false}>
                    <View style={styles.card}>
                      <Text style={styles.cardTitulo}>{bloco.nome}</Text>
                    </View>
                    <GradeImagens imagens={bloco.imagens.slice(0, 2)} />
                  </View>
                  <GradeImagens imagens={bloco.imagens.slice(2)} />
                </>
              )}
            </Fragment>
          );
        })}

        {anexos && <OutrosAnexos outros={anexos.outros} />}

        <Carimbo profissional={profissional ?? null} noFluxo={temAnexos} />

        <Text style={styles.footer} fixed>
          {`Gerado automaticamente em ${geradoEm} — FisioTrainer Centro de Reabilitação e Performance`}
        </Text>
      </Page>
    </Document>
  );
}
