"use client";

import { useContext, useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Plus,
  Trash2,
  Copy,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Sigma,
  Hash,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { FormActions } from "@/components/ui/form-actions";
import { ItemReordenavel, ListaReordenavel } from "@/components/ui/lista-reordenavel";
import {
  indiceAposMover,
  moverItem,
  registrarChavesEstaveis,
  remapearIndicesAposMover,
} from "@/lib/reordenar";
import type { ExameActionState } from "@/actions/exames";
import {
  colunaComLadoPorItem,
  novoIdLocal,
  type CampoDraft,
  type ColunaDraft,
  type DirecaoIdealDraft,
  type ExameDraft,
  alvosDeAgregacao,
  colunasReferenciaveis,
  chavesDeTabelaDisponiveis,
  renomearColunaNoExame,
  renomearSecaoNoExame,
  renomearVariavelEmSecoes,
  type SecaoDraft,
  type TipoColunaDraft,
} from "@/lib/exame-draft";
import {
  mesclarSecoes,
  mesclarTabelas,
  mesclarValor,
  remapearSecoes,
} from "@/lib/exame-merge";
import { useEdicaoTempoReal } from "@/components/exames/use-edicao-tempo-real";
import { StatusEdicaoFlutuante } from "@/components/exames/status-edicao-flutuante";
import {
  ehSomaPontuacoes,
  extrairReferencias,
  normalizarTitulo,
  parseAgregacao,
  VARIAVEIS_PACIENTE,
  type VariavelExame,
} from "@/lib/exame-formula";
import { AlvosAgregacaoContext, FormulaDialog } from "@/components/exames/formula-dialog";
import {
  TabelasReferenciaEditor,
  useVariaveisTabelas,
  VariaveisTabelasContext,
} from "@/components/exames/tabelas-referencia-editor";
import {
  compilarTabelas,
  type TabelaReferencia,
} from "@/lib/tabela-referencia";
import { CorOpcaoSelect } from "@/components/exames/cor-opcao-select";
import { PressaoArterialField } from "@/components/exame-execucoes/pressao-arterial-field";
import { UNIDADE_PRESSAO } from "@/lib/pressao-arterial";
import { EscalaEva } from "@/components/testes-especiais/escala-eva";
import { COR_OPCAO_CLASSES, ehCorOpcao } from "@/lib/cor-opcao";

const initialState: ExameActionState = {};
const semAcao = async (estado: ExameActionState) => estado;

type TipoColuna = TipoColunaDraft;
type DirecaoIdeal = DirecaoIdealDraft;

const TIPO_COLUNA_LABELS: Record<TipoColuna, string> = {
  TEXTO: "Texto",
  NUMERO: "Número",
  MULTIPLA_ESCOLHA: "Múltipla escolha",
  SIM_NAO: "Sim/Não",
  GONIOMETRIA: "Goniometria",
  TESTE_ESPECIAL: "Testes especiais",
  DOR_EVA: "Dor (EVA 0–10)",
  PRESSAO_ARTERIAL: "Pressão arterial",
  CALCULADO: "Calculado (fórmula)",
};

/**
 * Fórmula/condição em uma linha, para o cadastro continuar legível. Referências,
 * operadores, funções, variáveis e prévia ficam no modal.
 */
function FormulaEditor({
  value,
  onChange,
  colunasDisponiveis,
  incluirComparadores = false,
  placeholder,
  rotulo,
  titulo,
  variaveis,
  onVariaveisChange,
  onRenomearVariavel,
}: {
  value: string;
  onChange: (value: string) => void;
  colunasDisponiveis: string[];
  incluirComparadores?: boolean;
  placeholder?: string;
  rotulo: string;
  /** Contexto mostrado no cabeçalho do modal (coluna/opção sendo editada). */
  titulo: string;
  variaveis: VariavelExame[];
  onVariaveisChange: (variaveis: VariavelExame[]) => void;
  onRenomearVariavel: (antigo: string, novo: string) => void;
}) {
  const [modalAberto, setModalAberto] = useState(false);
  const variaveisTabelas = useVariaveisTabelas();
  const alvosAgregacao = useContext(AlvosAgregacaoContext);

  const referenciasInvalidas = extrairReferencias(value).filter((nome) => {
    const agregacao = parseAgregacao(nome);
    if (agregacao) {
      const semEspacos = (texto: string) =>
        normalizarTitulo(texto).replace(/\s*>\s*/g, ">");
      return !alvosAgregacao.some((a) => semEspacos(a) === semEspacos(agregacao.alvo));
    }
    return (
      !colunasDisponiveis.some((c) => normalizarTitulo(c) === normalizarTitulo(nome)) &&
      !VARIAVEIS_PACIENTE.some((v) => normalizarTitulo(v) === normalizarTitulo(nome)) &&
      !ehSomaPontuacoes(nome) &&
      !variaveis.some((v) => normalizarTitulo(v.nome) === normalizarTitulo(nome)) &&
      !variaveisTabelas.some((v) => normalizarTitulo(v.nome) === normalizarTitulo(nome))
    );
  });

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        {/* Input aninhado no Label: o form é renderizado em duplicata (ver "Pontos"). */}
        <Label className="flex min-w-0 flex-1 flex-col items-stretch gap-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Sigma className="size-3.5 shrink-0 text-violet-600 dark:text-violet-400" />
            {rotulo}
          </span>
          <input
            value={value}
            title={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={
              placeholder ??
              (incluirComparadores
                ? "Ex: {Seção > IMC} < 18.5"
                : "Ex: {Seção > Peso} / ({Seção > Altura} ^ 2)")
            }
            className={selectClassName() + " font-mono"}
          />
        </Label>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="shrink-0"
          title="Colunas, operadores, funções, variáveis e prévia do cálculo"
          onClick={() => setModalAberto(true)}
        >
          <Sigma className="size-3.5" />
          Abrir editor
        </Button>
      </div>
      {modalAberto && (
        <FormulaDialog
          titulo={titulo}
          modo={incluirComparadores ? "condicao" : "formula"}
          valorInicial={value}
          colunasDisponiveis={colunasDisponiveis}
          variaveis={variaveis}
          onVariaveisChange={onVariaveisChange}
          onRenomearVariavel={onRenomearVariavel}
          onAplicar={onChange}
          onFechar={() => setModalAberto(false)}
        />
      )}
      {referenciasInvalidas.length > 0 && (
        <p className="text-xs text-destructive">
          Referencia {referenciasInvalidas.map((n) => `"${n}"`).join(", ")},
          que não existe neste exame.
        </p>
      )}
    </div>
  );
}

const DIRECAO_IDEAL_LABELS: Record<DirecaoIdeal, string> = {
  MAIOR_MELHOR: "Maior é melhor",
  MENOR_MELHOR: "Menor é melhor",
  PROXIMO_IDEAL: "Mais próximo do valor ideal",
};

function novaColuna(): ColunaDraft {
  return {
    id: novoIdLocal(),
    titulo: "",
    tipo: "TEXTO",
    formatacao: "",
    opcoes: [],
    multiplaSelecao: false,
    opcoesCondicionais: [],
    coresOpcoes: [],
    usaPontuacao: false,
    pontuacoes: [],
    permiteAnexo: false,
    valorIdeal: "",
    direcaoIdeal: "PROXIMO_IDEAL",
    formula: "",
  };
}


function novoCampo(): CampoDraft {
  return {
    id: novoIdLocal(),
    nome: "",
    repetivel: false,
    identificarMembro: false,
    colunas: [novaColuna()],
  };
}

function novaSecao(): SecaoDraft {
  return { id: novoIdLocal(), nome: "", campos: [novoCampo()] };
}

/** Ids novos para uma cópia de campo (e suas colunas), para que duplicar não reaproveite o registro original. */
function semIdsCampo(campo: CampoDraft): CampoDraft {
  return {
    ...campo,
    id: novoIdLocal(),
    colunas: campo.colunas.map((coluna) => ({ ...coluna, id: novoIdLocal() })),
  };
}

/** Ids novos para uma cópia de seção (e seus campos/colunas), para que duplicar não reaproveite o registro original. */
function semIds(secao: SecaoDraft): SecaoDraft {
  return {
    ...secao,
    id: novoIdLocal(),
    campos: secao.campos.map(semIdsCampo),
  };
}

function selectClassName() {
  return "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30";
}

type SecaoCardProps = {
  variaveis: VariavelExame[];
  onVariaveisChange: (variaveis: VariavelExame[]) => void;
  onRenomearVariavel: (antigo: string, novo: string) => void;
  secoes: SecaoDraft[];
  secao: SecaoDraft;
  secaoIndex: number;
  totalSecoes: number;
  permitirRetrair: boolean;
  retraida: boolean;
  onToggleRetraida: () => void;
  /** Alça para reordenar a seção (ausente quando a seção é mostrada sozinha). */
  alcaArraste?: React.ReactNode;
  /** Chave estável do item, que não muda quando o id local vira id do banco. */
  chaveItem: (id: string | undefined, indice: number) => string;
  moverColuna: (
    secaoIndex: number,
    campoIndex: number,
    origem: number,
    destino: number,
  ) => void;
  updateSecao: (index: number, patch: Partial<SecaoDraft>) => void;
  duplicarSecao: (index: number) => void;
  removeSecao: (index: number) => void;
  updateCampo: (
    secaoIndex: number,
    campoIndex: number,
    patch: Partial<CampoDraft>,
  ) => void;
  addCampo: (secaoIndex: number) => void;
  removeCampo: (secaoIndex: number, campoIndex: number) => void;
  duplicarCampo: (secaoIndex: number, campoIndex: number) => void;
  updateColuna: (
    secaoIndex: number,
    campoIndex: number,
    colunaIndex: number,
    patch: Partial<ColunaDraft>,
  ) => void;
  addColuna: (secaoIndex: number, campoIndex: number) => void;
  removeColuna: (
    secaoIndex: number,
    campoIndex: number,
    colunaIndex: number,
  ) => void;
  duplicarColuna: (
    secaoIndex: number,
    campoIndex: number,
    colunaIndex: number,
  ) => void;
  updateOpcao: (
    secaoIndex: number,
    campoIndex: number,
    colunaIndex: number,
    opcaoIndex: number,
    value: string,
  ) => void;
  addOpcao: (
    secaoIndex: number,
    campoIndex: number,
    colunaIndex: number,
  ) => void;
  removeOpcao: (
    secaoIndex: number,
    campoIndex: number,
    colunaIndex: number,
    opcaoIndex: number,
  ) => void;
  toggleOpcoesAutomaticas: (
    secaoIndex: number,
    campoIndex: number,
    colunaIndex: number,
  ) => void;
  updateFormulaOpcao: (
    secaoIndex: number,
    campoIndex: number,
    colunaIndex: number,
    opcaoIndex: number,
    formula: string,
  ) => void;
};

function SecaoCard({
  variaveis,
  onVariaveisChange,
  onRenomearVariavel,
  secoes,
  secao,
  secaoIndex,
  totalSecoes,
  permitirRetrair,
  retraida,
  onToggleRetraida,
  alcaArraste,
  chaveItem,
  moverColuna,
  updateSecao,
  duplicarSecao,
  removeSecao,
  updateCampo,
  addCampo,
  removeCampo,
  duplicarCampo,
  updateColuna,
  addColuna,
  removeColuna,
  duplicarColuna,
  updateOpcao,
  addOpcao,
  removeOpcao,
  toggleOpcoesAutomaticas,
  updateFormulaOpcao,
}: SecaoCardProps) {
  const aberta = !permitirRetrair || !retraida;

  const conteudoCampos = (
    <CardContent className="flex flex-col gap-3 pt-4">
      {secao.campos.map((campo, campoIndex) => (
        <Card key={chaveItem(campo.id, campoIndex)} className="bg-muted/30">
          <CardContent className="flex flex-col gap-3 p-4">
            <div className="flex items-start gap-2">
              <div className="flex-1">
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs text-muted-foreground">
                    Nome do campo{" "}
                    <span className="text-muted-foreground">(opcional)</span>
                  </Label>
                  <Input
                    value={campo.nome}
                    onChange={(e) =>
                      updateCampo(secaoIndex, campoIndex, {
                        nome: e.target.value,
                      })
                    }
                    placeholder="Ex: Circunferência do Braço — deixe em branco para não exibir"
                  />
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => duplicarCampo(secaoIndex, campoIndex)}
              >
                <Copy className="size-4" />
                <span className="sr-only">Duplicar campo</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => removeCampo(secaoIndex, campoIndex)}
                disabled={secao.campos.length === 1}
              >
                <Trash2 className="size-4 text-destructive" />
                <span className="sr-only">Remover campo</span>
              </Button>
            </div>

            <label
              onClick={(e) => {
                e.preventDefault();
                updateCampo(secaoIndex, campoIndex, {
                  repetivel: !campo.repetivel,
                });
              }}
              className="flex min-h-8 cursor-pointer items-center gap-2 text-xs text-muted-foreground select-none"
            >
              <Checkbox
                checked={campo.repetivel}
                tabIndex={-1}
                className="pointer-events-none"
              />
              Permitir múltiplas entradas deste campo (ex: um por membro)
            </label>

            {(campo.repetivel ||
              campo.colunas.some((c) => colunaComLadoPorItem(c.tipo))) && (
              <label
                onClick={(e) => {
                  e.preventDefault();
                  updateCampo(secaoIndex, campoIndex, {
                    identificarMembro: !campo.identificarMembro,
                  });
                }}
                className="flex min-h-8 cursor-pointer items-center gap-2 text-xs text-muted-foreground select-none"
              >
                <Checkbox
                  checked={campo.identificarMembro}
                  tabIndex={-1}
                  className="pointer-events-none"
                />
                {campo.colunas.some((c) => c.tipo === "GONIOMETRIA")
                  ? "Identificar o lado (Esquerdo/Direito/Bilateral) de cada movimento"
                  : campo.colunas.some((c) => c.tipo === "TESTE_ESPECIAL")
                    ? "Identificar o lado (Esquerdo/Direito/Bilateral) de cada teste"
                  : "Identificar o membro de cada entrada (Esquerdo/Direito/Bilateral)"}
              </label>
            )}

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs text-muted-foreground">
                  Colunas
                </Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => addColuna(secaoIndex, campoIndex)}
                >
                  <Plus className="size-3.5" />
                  Adicionar coluna
                </Button>
              </div>

              <ListaReordenavel
                ids={campo.colunas.map((coluna, i) => chaveItem(coluna.id, i))}
                onMover={(origem, destino) =>
                  moverColuna(secaoIndex, campoIndex, origem, destino)
                }
                rotuloDe={(id) =>
                  campo.colunas.find((coluna, i) => chaveItem(coluna.id, i) === id)
                    ?.titulo.trim() || "Coluna sem título"
                }
              >
              {campo.colunas.map((coluna, colunaIndex) => (
                <ItemReordenavel
                  key={chaveItem(coluna.id, colunaIndex)}
                  id={chaveItem(coluna.id, colunaIndex)}
                  rotuloAlca={`Arrastar para reordenar a coluna ${coluna.titulo.trim() || colunaIndex + 1}`}
                >
                {(alcaColuna) => (
                <div
                  id={`exame-coluna-${secaoIndex}-${campoIndex}-${colunaIndex}`}
                  className="flex scroll-mt-24 flex-col gap-2 rounded-lg border border-input bg-background p-2 transition-shadow"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 items-center gap-1 sm:flex-1">
                      {alcaColuna}
                      <Input
                        className="min-w-0 flex-1"
                        value={coluna.titulo}
                        onChange={(e) =>
                          updateColuna(secaoIndex, campoIndex, colunaIndex, {
                            titulo: e.target.value,
                          })
                        }
                        placeholder="Ex: Nome do membro"
                        required
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        className={
                          selectClassName() +
                          " min-w-0 flex-1 sm:w-40 sm:flex-none"
                        }
                        value={coluna.tipo}
                        onChange={(e) => {
                          const tipo = e.target.value as TipoColuna;
                          updateColuna(secaoIndex, campoIndex, colunaIndex, {
                            tipo,
                            ...(tipo === "PRESSAO_ARTERIAL"
                              ? { formatacao: UNIDADE_PRESSAO }
                              : {}),
                            opcoes:
                              tipo === "MULTIPLA_ESCOLHA" &&
                              coluna.opcoes.length < 2
                                ? ["", ""]
                                : coluna.opcoes,
                            opcoesCondicionais:
                              tipo === "MULTIPLA_ESCOLHA"
                                ? coluna.opcoesCondicionais
                                : [],
                            usaPontuacao:
                              tipo === "MULTIPLA_ESCOLHA"
                                ? coluna.usaPontuacao
                                : false,
                          });
                        }}
                      >
                        {Object.entries(TIPO_COLUNA_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                      {(coluna.tipo === "NUMERO" ||
                        coluna.tipo === "TEXTO" ||
                        coluna.tipo === "CALCULADO") && (
                        <Input
                          className="min-w-0 flex-1 sm:w-32 sm:flex-none"
                          value={coluna.formatacao}
                          onChange={(e) =>
                            updateColuna(
                              secaoIndex,
                              campoIndex,
                              colunaIndex,
                              {
                                formatacao: e.target.value,
                              },
                            )
                          }
                          placeholder="Ex: kg, cm"
                        />
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="shrink-0"
                        onClick={() =>
                          duplicarColuna(secaoIndex, campoIndex, colunaIndex)
                        }
                      >
                        <Copy className="size-3.5" />
                        <span className="sr-only">Duplicar coluna</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="shrink-0"
                        onClick={() =>
                          removeColuna(secaoIndex, campoIndex, colunaIndex)
                        }
                        disabled={campo.colunas.length === 1}
                      >
                        <Trash2 className="size-3.5 text-destructive" />
                        <span className="sr-only">Remover coluna</span>
                      </Button>
                    </div>
                  </div>

                  {coluna.tipo !== "CALCULADO" && (
                    <label
                      onClick={(e) => {
                        e.preventDefault();
                        updateColuna(secaoIndex, campoIndex, colunaIndex, {
                          permiteAnexo: !coluna.permiteAnexo,
                        });
                      }}
                      className="flex min-h-8 cursor-pointer items-center gap-2 pl-0 text-xs text-muted-foreground select-none sm:pl-6"
                    >
                      <Checkbox
                        checked={coluna.permiteAnexo}
                        tabIndex={-1}
                        className="pointer-events-none"
                      />
                      Permitir anexar arquivos nesta coluna
                    </label>
                  )}

                  {coluna.tipo === "MULTIPLA_ESCOLHA" && (
                    <div className="flex flex-col gap-2 pl-0 sm:pl-6">
                      <label
                        onClick={(e) => {
                          e.preventDefault();
                          updateColuna(secaoIndex, campoIndex, colunaIndex, {
                            multiplaSelecao: !coluna.multiplaSelecao,
                          });
                        }}
                        className="flex min-h-8 cursor-pointer items-center gap-2 text-xs text-muted-foreground select-none"
                      >
                        <Checkbox
                          checked={coluna.multiplaSelecao}
                          tabIndex={-1}
                          className="pointer-events-none"
                        />
                        Permitir selecionar mais de uma opção
                      </label>
                      <label
                        onClick={(e) => {
                          e.preventDefault();
                          toggleOpcoesAutomaticas(
                            secaoIndex,
                            campoIndex,
                            colunaIndex,
                          );
                        }}
                        className="flex min-h-8 cursor-pointer items-center gap-2 text-xs text-muted-foreground select-none"
                      >
                        <Checkbox
                          checked={coluna.opcoesCondicionais.length > 0}
                          tabIndex={-1}
                          className="pointer-events-none"
                        />
                        <Sigma className="size-3.5 text-violet-600 dark:text-violet-400" />
                        Marcar opção automaticamente por fórmula (em vez de
                        preenchimento manual)
                      </label>
                      <label
                        onClick={(e) => {
                          e.preventDefault();
                          updateColuna(secaoIndex, campoIndex, colunaIndex, {
                            usaPontuacao: !coluna.usaPontuacao,
                            pontuacoes: coluna.opcoes.map(
                              (_, oi) => coluna.pontuacoes[oi] ?? "",
                            ),
                          });
                        }}
                        className="flex min-h-8 cursor-pointer items-center gap-2 text-xs text-muted-foreground select-none"
                      >
                        <Checkbox
                          checked={coluna.usaPontuacao}
                          tabIndex={-1}
                          className="pointer-events-none"
                        />
                        <Hash className="size-3.5 text-violet-600 dark:text-violet-400" />
                        Esta coluna funciona como pontuação (cada opção vale um
                        número, usado em fórmulas)
                      </label>
                      {coluna.usaPontuacao && campo.repetivel && (
                        <p className="text-xs text-destructive">
                          Pontuação não pode ser usada em campo com múltiplas
                          entradas.
                        </p>
                      )}
                      <Label className="text-xs text-muted-foreground">
                        Opções
                      </Label>
                      {coluna.opcoes.map((opcao, opcaoIndex) => (
                        <div
                          key={opcaoIndex}
                          id={`exame-opcao-${secaoIndex}-${campoIndex}-${colunaIndex}-${opcaoIndex}`}
                          className="flex scroll-mt-24 flex-col gap-1.5 rounded-md transition-shadow"
                        >
                          <div className="flex flex-wrap items-end gap-2">
                            <Input
                              className="min-w-0 flex-1 basis-40"
                              value={opcao}
                              onChange={(e) =>
                                updateOpcao(
                                  secaoIndex,
                                  campoIndex,
                                  colunaIndex,
                                  opcaoIndex,
                                  e.target.value,
                                )
                              }
                              placeholder={`Opção ${opcaoIndex + 1}`}
                              required
                            />
                            {coluna.usaPontuacao && (
                              // Input aninhado no Label: o form é renderizado em
                              // duplicata (wizard mobile + desktop), então `htmlFor`
                              // por id apontaria para o elemento escondido.
                              <Label className="flex w-20 shrink-0 flex-col items-start gap-0.5 text-[11px] text-muted-foreground">
                                Pontos
                                <Input
                                  inputMode="decimal"
                                  value={coluna.pontuacoes[opcaoIndex] ?? ""}
                                  onChange={(e) =>
                                    updateColuna(
                                      secaoIndex,
                                      campoIndex,
                                      colunaIndex,
                                      {
                                        pontuacoes: coluna.opcoes.map((_, oi) =>
                                          oi === opcaoIndex
                                            ? e.target.value
                                            : (coluna.pontuacoes[oi] ?? ""),
                                        ),
                                      },
                                    )
                                  }
                                  placeholder="0"
                                />
                              </Label>
                            )}
                            <CorOpcaoSelect
                              value={coluna.coresOpcoes[opcaoIndex] ?? ""}
                              rotulo={opcao || `Opção ${opcaoIndex + 1}`}
                              onChange={(cor) =>
                                updateColuna(
                                  secaoIndex,
                                  campoIndex,
                                  colunaIndex,
                                  {
                                    coresOpcoes: coluna.opcoes.map((_, oi) =>
                                      oi === opcaoIndex
                                        ? cor
                                        : (coluna.coresOpcoes[oi] ?? ""),
                                    ),
                                  },
                                )
                              }
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="shrink-0"
                              onClick={() =>
                                removeOpcao(
                                  secaoIndex,
                                  campoIndex,
                                  colunaIndex,
                                  opcaoIndex,
                                )
                              }
                              disabled={coluna.opcoes.length <= 2}
                            >
                              <Trash2 className="size-3.5 text-destructive" />
                              <span className="sr-only">Remover opção</span>
                            </Button>
                          </div>
                          {coluna.opcoesCondicionais.length > 0 && (
                            <FormulaEditor
                              value={
                                coluna.opcoesCondicionais[opcaoIndex]
                                  ?.formula ?? ""
                              }
                              onChange={(formula) =>
                                updateFormulaOpcao(
                                  secaoIndex,
                                  campoIndex,
                                  colunaIndex,
                                  opcaoIndex,
                                  formula,
                                )
                              }
                              colunasDisponiveis={colunasReferenciaveis(
                                secoes,
                                secaoIndex,
                                campoIndex,
                                colunaIndex,
                              )}
                              incluirComparadores
                              rotulo="Condição para marcar esta opção"
                              titulo={`Condição da opção "${opcao || `Opção ${opcaoIndex + 1}`}" — coluna "${coluna.titulo || "sem título"}"`}
                              variaveis={variaveis}
                              onVariaveisChange={onVariaveisChange}
                              onRenomearVariavel={onRenomearVariavel}
                              placeholder={`Condição para marcar "${opcao || `Opção ${opcaoIndex + 1}`}" — ex: {Seção > IMC} < 18.5`}
                            />
                          )}
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="w-fit"
                        onClick={() =>
                          addOpcao(secaoIndex, campoIndex, colunaIndex)
                        }
                      >
                        <Plus className="size-3.5" />
                        Adicionar opção
                      </Button>
                    </div>
                  )}

                  {coluna.tipo === "CALCULADO" && (
                    <div className="flex flex-col gap-2 pl-0 sm:pl-6">
                      <FormulaEditor
                        value={coluna.formula}
                        onChange={(formula) =>
                          updateColuna(secaoIndex, campoIndex, colunaIndex, {
                            formula,
                          })
                        }
                        colunasDisponiveis={colunasReferenciaveis(
                          secoes,
                          secaoIndex,
                          campoIndex,
                          colunaIndex,
                        )}
                        rotulo={
                          campo.repetivel
                            ? "Fórmula (calculada em cada entrada, com os valores dela)"
                            : "Fórmula"
                        }
                        titulo={`Coluna calculada "${coluna.titulo || "sem título"}"`}
                        variaveis={variaveis}
                        onVariaveisChange={onVariaveisChange}
                        onRenomearVariavel={onRenomearVariavel}
                      />
                    </div>
                  )}

                  {coluna.tipo === "PRESSAO_ARTERIAL" && (
                    <p className="text-xs text-muted-foreground sm:pl-6">
                      Nas fórmulas, cite{" "}
                      <span className="font-mono">
                        {`{${secao.nome.trim() || "Seção"} > ${coluna.titulo.trim() || "Coluna"}.Sistólica}`}
                      </span>{" "}
                      e <span className="font-mono">.Diastólica</span>. Para “e/ou”, una
                      as condições com <span className="font-mono">||</span>.
                    </p>
                  )}

                  {(coluna.tipo === "NUMERO" ||
                    coluna.tipo === "DOR_EVA" ||
                    coluna.tipo === "CALCULADO") && (
                    <div className="flex flex-col gap-2 pl-0 sm:flex-row sm:items-center sm:pl-6">
                      <div className="flex-1">
                        <Label className="text-xs text-muted-foreground">
                          Valor ideal (opcional, usado no relatório comparativo)
                        </Label>
                        <Input
                          value={coluna.valorIdeal}
                          onChange={(e) =>
                            updateColuna(secaoIndex, campoIndex, colunaIndex, {
                              valorIdeal: e.target.value,
                            })
                          }
                          placeholder="Ex: 120 ou 90-120"
                        />
                      </div>
                      <div className="sm:w-56">
                        <Label className="text-xs text-muted-foreground">
                          Direção
                        </Label>
                        <select
                          className={selectClassName()}
                          value={coluna.direcaoIdeal}
                          onChange={(e) =>
                            updateColuna(secaoIndex, campoIndex, colunaIndex, {
                              direcaoIdeal: e.target.value as DirecaoIdeal,
                            })
                          }
                        >
                          {Object.entries(DIRECAO_IDEAL_LABELS).map(
                            ([value, label]) => (
                              <option key={value} value={value}>
                                {label}
                              </option>
                            ),
                          )}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
                )}
                </ItemReordenavel>
              ))}
              </ListaReordenavel>
            </div>
          </CardContent>
        </Card>
      ))}

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-fit"
        onClick={() => addCampo(secaoIndex)}
      >
        <Plus />
        Adicionar campo
      </Button>
    </CardContent>
  );

  const cabecalho = (
    <CardHeader className="flex flex-row items-start justify-between gap-2">
      <div className="flex-1">
        <div className="flex flex-col gap-1.5">
          <Label className="text-sm font-semibold">Nome da seção</Label>
          <Input
            value={secao.nome}
            onChange={(e) =>
              updateSecao(secaoIndex, { nome: e.target.value })
            }
            placeholder="Ex: Membros Superiores"
            required
          />
        </div>
      </div>
      <div className="flex items-center gap-1">
        {permitirRetrair && (
          <CollapsibleTrigger asChild>
            <Button type="button" variant="ghost" size="icon">
              <ChevronDown
                className={cn(
                  "size-4 transition-transform",
                  retraida && "-rotate-90",
                )}
              />
              <span className="sr-only">
                {retraida ? "Expandir seção" : "Retrair seção"}
              </span>
            </Button>
          </CollapsibleTrigger>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => duplicarSecao(secaoIndex)}
        >
          <Copy className="size-4" />
          <span className="sr-only">Duplicar seção</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => removeSecao(secaoIndex)}
          disabled={totalSecoes === 1}
        >
          <Trash2 className="size-4 text-destructive" />
          <span className="sr-only">Remover seção</span>
        </Button>
      </div>
    </CardHeader>
  );

  const card = permitirRetrair ? (
    <Card className="flex-1 border-dashed">
      <Collapsible open={aberta} onOpenChange={onToggleRetraida}>
        {cabecalho}
        <CollapsibleContent>{conteudoCampos}</CollapsibleContent>
      </Collapsible>
    </Card>
  ) : (
    <Card className="flex-1 border-dashed">
      {cabecalho}
      {conteudoCampos}
    </Card>
  );

  if (!alcaArraste) {
    return card;
  }

  return (
    <div className="flex items-start gap-1">
      <div className="mt-5">{alcaArraste}</div>
      {card}
    </div>
  );
}

/**
 * Leva o usuário até o campo problemático de um erro de validação — expande a
 * seção se estiver retraída (desktop) / troca de passo (mobile) e rola até a
 * coluna ou opção exata, com um destaque temporário. Sem isso o usuário só via
 * uma frase solta, sem saber onde no exame (que pode ter várias
 * seções/campos) o problema estava.
 */
function destacarErroNoForm(
  path: (string | number)[] | undefined,
  setSecoesRetraidas: React.Dispatch<React.SetStateAction<Set<number>>>,
  setPassoAtual: React.Dispatch<React.SetStateAction<number>>,
): (() => void) | undefined {
  // Erro numa variável: o toast já traz a mensagem com o nome da variável.
  if (path?.[0] === "variaveis") return;
  if (path?.[0] === "tabelas" && typeof path[1] === "number") {
    const tabelaIndex = path[1];
    const timerTabela = setTimeout(() => {
      const el = document.getElementById(`tabela-ref-${tabelaIndex}`);
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("ring-2", "ring-destructive", "ring-offset-2");
      setTimeout(() => el.classList.remove("ring-2", "ring-destructive", "ring-offset-2"), 2500);
    }, 100);
    return () => clearTimeout(timerTabela);
  }
  if (!path || path[0] !== "secoes" || typeof path[1] !== "number") return;
  const secaoIndex = path[1];
  const campoIndex = typeof path[3] === "number" ? path[3] : undefined;
  const colunaIndex = typeof path[5] === "number" ? path[5] : undefined;
  const opcaoIndex =
    (path[6] === "opcoesCondicionais" || path[6] === "pontuacoes") &&
    typeof path[7] === "number"
      ? path[7]
      : undefined;

  // setState roda dentro do timeout (não sincronamente no corpo do efeito)
  // pra não disparar o lint de cascata de render — e de quebra já serve
  // pra dar tempo do toast aparecer antes da seção mudar embaixo dele.
  const timer = setTimeout(() => {
    setSecoesRetraidas((prev) => {
      if (!prev.has(secaoIndex)) return prev;
      const next = new Set(prev);
      next.delete(secaoIndex);
      return next;
    });
    setPassoAtual(secaoIndex);

    if (campoIndex === undefined || colunaIndex === undefined) return;
    const elementId =
      opcaoIndex !== undefined
        ? `exame-opcao-${secaoIndex}-${campoIndex}-${colunaIndex}-${opcaoIndex}`
        : `exame-coluna-${secaoIndex}-${campoIndex}-${colunaIndex}`;

    // Espera dois paints (seção expandida / passo trocado já refletidos no
    // DOM) antes de rolar até o elemento.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const el = document.getElementById(elementId);
        if (!el) return;
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.add(
          "ring-2",
          "ring-destructive",
          "ring-offset-2",
          "ring-offset-background",
        );
        setTimeout(() => {
          el.classList.remove(
            "ring-2",
            "ring-destructive",
            "ring-offset-2",
            "ring-offset-background",
          );
        }, 2500);
      });
    });
  }, 150);
  return () => clearTimeout(timer);
}

export function ExameForm({
  action,
  defaultValues,
  mode,
  edicao,
}: {
  /** Só no cadastro: a edição salva sozinha (ver `edicao`). */
  action?: (
    prevState: ExameActionState,
    formData: FormData,
  ) => Promise<ExameActionState>;
  defaultValues?: ExameDraft;
  mode: "create" | "edit";
  /** Edição em tempo real: salva automaticamente e mescla o que os outros salvam. */
  edicao?: { exameId: string; carregadoEm: string; editores: string[] };
}) {
  const router = useRouter();
  const [state, formAction] = useActionState(action ?? semAcao, initialState);
  const [nomeExame, setNomeExame] = useState(defaultValues?.nome ?? "");
  const [tipoExame, setTipoExame] = useState<
    "FISIOTERAPIA" | "EDUCACAO_FISICA"
  >(defaultValues?.tipo ?? "FISIOTERAPIA");
  const [sombra, setSombra] = useState(defaultValues?.sombra ?? false);
  const [descricao, setDescricao] = useState(defaultValues?.descricao ?? "");
  const [variaveis, setVariaveis] = useState<VariavelExame[]>(
    defaultValues?.variaveis ?? [],
  );

  const [tabelas, setTabelas] = useState<TabelaReferencia[]>(defaultValues?.tabelas ?? []);
  const variaveisTabelas = compilarTabelas(tabelas);

  function renomearVariavelNasColunas(antigo: string, novo: string) {
    setSecoes((prev) => renomearVariavelEmSecoes(prev, antigo, novo));
  }
  const [secoes, setSecoes] = useState<SecaoDraft[]>(
    defaultValues?.secoes && defaultValues.secoes.length > 0
      ? defaultValues.secoes
      : [novaSecao()],
  );
  const [secoesRetraidas, setSecoesRetraidas] = useState<Set<number>>(
    () =>
      new Set(
        defaultValues?.secoes && defaultValues.secoes.length > 0
          ? defaultValues.secoes.map((_, i) => i)
          : [],
      ),
  );
  const [chavesEstaveis, setChavesEstaveis] = useState<Record<string, string>>({});
  const [passoAtual, setPassoAtual] = useState(0);

  const draftAtual: ExameDraft = {
    nome: nomeExame,
    descricao,
    tipo: tipoExame,
    sombra,
    variaveis,
    tabelas,
    secoes,
  };

  // Merge three-way do que os outros salvaram no rascunho local (setters
  // funcionais: roda sobre o estado mais recente) — ver src/lib/exame-merge.ts.
  function aplicarMerge(base: ExameDraft, deles: ExameDraft, mapaIds: Record<string, string>) {
    setNomeExame((m) => mesclarValor(base.nome, m, deles.nome));
    setDescricao((m) => mesclarValor(base.descricao, m, deles.descricao));
    setTipoExame((m) => mesclarValor(base.tipo, m, deles.tipo));
    setSombra((m) => mesclarValor(base.sombra, m, deles.sombra));
    setVariaveis((m) => mesclarValor(base.variaveis, m, deles.variaveis));
    setTabelas((m) => mesclarTabelas(base.tabelas, m, deles.tabelas));
    setSecoes((m) => {
      const mescladas = mesclarSecoes(
        remapearSecoes(base.secoes, mapaIds),
        remapearSecoes(m, mapaIds),
        deles.secoes,
      );
      return mescladas.length > 0 ? mescladas : m;
    });
    setPassoAtual((p) => Math.min(p, Math.max(0, deles.secoes.length - 1)));
    if (Object.keys(mapaIds).length > 0) {
      setChavesEstaveis((chaves) => registrarChavesEstaveis(chaves, mapaIds));
    }
  }

  function chaveItem(id: string | undefined, indice: number) {
    return id ? (chavesEstaveis[id] ?? id) : `sem-id-${indice}`;
  }

  const tempoReal = useEdicaoTempoReal({
    ativo: mode === "edit" && Boolean(edicao),
    inicial:
      edicao && defaultValues
        ? { id: edicao.exameId, carregadoEm: edicao.carregadoEm, draft: defaultValues }
        : null,
    editoresIniciais: edicao?.editores ?? [],
    draftAtual,
    aplicarMerge,
  });
  const [concluindo, setConcluindo] = useState(false);

  async function concluir() {
    setConcluindo(true);
    try {
      const tudoSalvo = await tempoReal.sincronizarAgora();
      if (tudoSalvo) {
        toast.success("Exame salvo.");
        router.push("/exames");
        return;
      }
      toast.error("Há alterações que não puderam ser salvas — veja o aviso no topo do formulário.", {
        duration: 8000,
      });
    } finally {
      setConcluindo(false);
    }
  }

  function toggleSecaoRetraida(index: number) {
    setSecoesRetraidas((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }

  useEffect(() => {
    if (state.success) {
      toast.success("Exame criado com sucesso.");
      router.push("/exames");
    }
  }, [state.success, router]);

  // Notifica o erro de validação de forma destacada (toast, não só o texto
  // discreto no rodapé) e leva o usuário até o campo problemático — expande a
  // seção se estiver retraída (desktop) / troca de passo (mobile) e rola até
  // a coluna ou opção exata, com um destaque temporário. Sem isso o usuário só
  // via uma frase solta embaixo do formulário, sem saber onde no exame (que
  // pode ter várias seções/campos) o problema estava.
  useEffect(() => {
    if (!state.error) return;
    toast.error(state.error, { duration: 8000 });
    return destacarErroNoForm(state.errorPath, setSecoesRetraidas, setPassoAtual);
  }, [state]);

  function updateSecao(index: number, patch: Partial<SecaoDraft>) {
    const atualizar = (lista: SecaoDraft[]) =>
      lista.map((secao, i) => (i === index ? { ...secao, ...patch } : secao));

    // As referências `{Seção > Coluna}` (diretas, agregações, variáveis e chaves
    // de tabela) acompanham a renomeação da seção.
    const nomeAnterior = secoes[index]?.nome ?? "";
    const nomeNovo = patch.nome ?? "";
    if (
      nomeNovo.trim() &&
      nomeAnterior.trim() &&
      normalizarTitulo(nomeNovo) !== normalizarTitulo(nomeAnterior)
    ) {
      const renomeado = renomearSecaoNoExame(
        { secoes: atualizar(secoes), variaveis, tabelas },
        index,
        nomeAnterior,
        nomeNovo,
      );
      setVariaveis(renomeado.variaveis);
      setTabelas(renomeado.tabelas);
      setSecoes((prev) =>
        renomearSecaoNoExame(
          { secoes: atualizar(prev), variaveis: [], tabelas: [] },
          index,
          nomeAnterior,
          nomeNovo,
        ).secoes,
      );
      return;
    }
    setSecoes(atualizar);
  }

  function addSecao() {
    setSecoesRetraidas(new Set(secoes.map((_, i) => i)));
    setPassoAtual(secoes.length);
    setSecoes((prev) => [...prev, novaSecao()]);
  }

  function removeSecao(index: number) {
    setSecoes((prev) => prev.filter((_, i) => i !== index));
    setSecoesRetraidas((prev) => {
      const next = new Set<number>();
      prev.forEach((i) => {
        if (i < index) next.add(i);
        else if (i > index) next.add(i - 1);
      });
      return next;
    });
    setPassoAtual((p) => Math.max(0, Math.min(p, secoes.length - 2)));
  }

  function duplicarSecao(index: number) {
    setSecoes((prev) => {
      const copia = semIds(structuredClone(prev[index]));
      return [...prev.slice(0, index + 1), copia, ...prev.slice(index + 1)];
    });
    const next = new Set<number>();
    for (let i = 0; i < secoes.length + 1; i++) {
      if (i !== index + 1) next.add(i);
    }
    setSecoesRetraidas(next);
    setPassoAtual(index + 1);
  }

  function moverSecao(origem: number, destino: number) {
    setSecoes((prev) => moverItem(prev, origem, destino));
    setSecoesRetraidas((prev) => remapearIndicesAposMover(prev, origem, destino));
    setPassoAtual((p) => indiceAposMover(p, origem, destino));
  }

  function moverColuna(
    secaoIndex: number,
    campoIndex: number,
    origem: number,
    destino: number,
  ) {
    setSecoes((prev) =>
      prev.map((secao, si) =>
        si !== secaoIndex
          ? secao
          : {
              ...secao,
              campos: secao.campos.map((campo, ci) =>
                ci !== campoIndex
                  ? campo
                  : { ...campo, colunas: moverItem(campo.colunas, origem, destino) },
              ),
            },
      ),
    );
  }

  function updateCampo(
    secaoIndex: number,
    campoIndex: number,
    patch: Partial<CampoDraft>,
  ) {
    setSecoes((prev) =>
      prev.map((secao, si) =>
        si !== secaoIndex
          ? secao
          : {
              ...secao,
              campos: secao.campos.map((campo, ci) =>
                ci === campoIndex ? { ...campo, ...patch } : campo,
              ),
            },
      ),
    );
  }

  function addCampo(secaoIndex: number) {
    setSecoes((prev) =>
      prev.map((secao, si) =>
        si !== secaoIndex
          ? secao
          : { ...secao, campos: [...secao.campos, novoCampo()] },
      ),
    );
  }

  function removeCampo(secaoIndex: number, campoIndex: number) {
    setSecoes((prev) =>
      prev.map((secao, si) =>
        si !== secaoIndex
          ? secao
          : {
              ...secao,
              campos: secao.campos.filter((_, ci) => ci !== campoIndex),
            },
      ),
    );
  }

  function duplicarCampo(secaoIndex: number, campoIndex: number) {
    setSecoes((prev) =>
      prev.map((secao, si) => {
        if (si !== secaoIndex) return secao;
        const copia = semIdsCampo(structuredClone(secao.campos[campoIndex]));
        return {
          ...secao,
          campos: [
            ...secao.campos.slice(0, campoIndex + 1),
            copia,
            ...secao.campos.slice(campoIndex + 1),
          ],
        };
      }),
    );
  }

  function updateColuna(
    secaoIndex: number,
    campoIndex: number,
    colunaIndex: number,
    patch: Partial<ColunaDraft>,
  ) {
    // Variáveis e chaves de tabela acompanham a renomeação da coluna.
    const tituloAnterior = secoes[secaoIndex]?.campos[campoIndex]?.colunas[colunaIndex]?.titulo;
    const origem = { secaoIndex, campoIndex, colunaIndex };
    const comTitulo = (lista: SecaoDraft[], titulo: string) =>
      lista.map((secao, si) =>
        si !== secaoIndex
          ? secao
          : {
              ...secao,
              campos: secao.campos.map((campo, ci) =>
                ci !== campoIndex
                  ? campo
                  : {
                      ...campo,
                      colunas: campo.colunas.map((coluna, coi) =>
                        coi === colunaIndex ? { ...coluna, titulo } : coluna,
                      ),
                    },
              ),
            },
      );
    if (
      typeof patch.titulo === "string" &&
      tituloAnterior &&
      patch.titulo.trim() &&
      normalizarTitulo(patch.titulo) !== normalizarTitulo(tituloAnterior)
    ) {
      const renomeado = renomearColunaNoExame(
        { secoes: comTitulo(secoes, patch.titulo), variaveis, tabelas },
        origem,
        tituloAnterior,
        patch.titulo,
      );
      setVariaveis(renomeado.variaveis);
      setTabelas(renomeado.tabelas);
    }

    setSecoes((prev) => {
      const tituloAntigo =
        prev[secaoIndex]?.campos[campoIndex]?.colunas[colunaIndex]?.titulo;

      const proximo = prev.map((secao, si) =>
        si !== secaoIndex
          ? secao
          : {
              ...secao,
              campos: secao.campos.map((campo, ci) =>
                ci !== campoIndex
                  ? campo
                  : {
                      ...campo,
                      colunas: campo.colunas.map((coluna, coi) =>
                        coi === colunaIndex
                          ? { ...coluna, ...patch }
                          : coluna,
                      ),
                    },
              ),
            },
      );

      // Renomear uma coluna atualiza sozinho as fórmulas que a referenciavam
      // pelo nome antigo — sem isso o usuário teria que caçar cada fórmula
      // manualmente toda vez que renomeasse uma coluna Número/Calculado.
      if (
        typeof patch.titulo === "string" &&
        tituloAntigo &&
        patch.titulo.trim() &&
        normalizarTitulo(patch.titulo) !== normalizarTitulo(tituloAntigo)
      ) {
        return renomearColunaNoExame(
          { secoes: proximo, variaveis: [], tabelas: [] },
          origem,
          tituloAntigo,
          patch.titulo,
        ).secoes;
      }

      return proximo;
    });
  }

  function addColuna(secaoIndex: number, campoIndex: number) {
    setSecoes((prev) =>
      prev.map((secao, si) =>
        si !== secaoIndex
          ? secao
          : {
              ...secao,
              campos: secao.campos.map((campo, ci) =>
                ci !== campoIndex
                  ? campo
                  : { ...campo, colunas: [...campo.colunas, novaColuna()] },
              ),
            },
      ),
    );
  }

  function removeColuna(
    secaoIndex: number,
    campoIndex: number,
    colunaIndex: number,
  ) {
    setSecoes((prev) =>
      prev.map((secao, si) =>
        si !== secaoIndex
          ? secao
          : {
              ...secao,
              campos: secao.campos.map((campo, ci) =>
                ci !== campoIndex
                  ? campo
                  : {
                      ...campo,
                      colunas: campo.colunas.filter(
                        (_, coi) => coi !== colunaIndex,
                      ),
                    },
              ),
            },
      ),
    );
  }

  function duplicarColuna(
    secaoIndex: number,
    campoIndex: number,
    colunaIndex: number,
  ) {
    setSecoes((prev) =>
      prev.map((secao, si) =>
        si !== secaoIndex
          ? secao
          : {
              ...secao,
              campos: secao.campos.map((campo, ci) => {
                if (ci !== campoIndex) return campo;
                const copia = { ...structuredClone(campo.colunas[colunaIndex]), id: novoIdLocal() };
                return {
                  ...campo,
                  colunas: [
                    ...campo.colunas.slice(0, colunaIndex + 1),
                    copia,
                    ...campo.colunas.slice(colunaIndex + 1),
                  ],
                };
              }),
            },
      ),
    );
  }

  function updateOpcao(
    secaoIndex: number,
    campoIndex: number,
    colunaIndex: number,
    opcaoIndex: number,
    value: string,
  ) {
    setSecoes((prev) =>
      prev.map((secao, si) =>
        si !== secaoIndex
          ? secao
          : {
              ...secao,
              campos: secao.campos.map((campo, ci) =>
                ci !== campoIndex
                  ? campo
                  : {
                      ...campo,
                      colunas: campo.colunas.map((coluna, coi) =>
                        coi !== colunaIndex
                          ? coluna
                          : {
                              ...coluna,
                              opcoes: coluna.opcoes.map((opcao, oi) =>
                                oi === opcaoIndex ? value : opcao,
                              ),
                              // Enquanto o preenchimento automático está
                              // ligado, opcoesCondicionais fica sempre
                              // alinhado por índice com opcoes (mesmo
                              // tamanho, mesma ordem) — renomear a opção
                              // aqui já propaga pra condição dela.
                              opcoesCondicionais:
                                coluna.opcoesCondicionais.length > 0
                                  ? coluna.opcoesCondicionais.map((c, oi) =>
                                      oi === opcaoIndex
                                        ? { ...c, opcao: value }
                                        : c,
                                    )
                                  : coluna.opcoesCondicionais,
                            },
                      ),
                    },
              ),
            },
      ),
    );
  }

  function addOpcao(
    secaoIndex: number,
    campoIndex: number,
    colunaIndex: number,
  ) {
    setSecoes((prev) =>
      prev.map((secao, si) =>
        si !== secaoIndex
          ? secao
          : {
              ...secao,
              campos: secao.campos.map((campo, ci) =>
                ci !== campoIndex
                  ? campo
                  : {
                      ...campo,
                      colunas: campo.colunas.map((coluna, coi) =>
                        coi !== colunaIndex
                          ? coluna
                          : {
                              ...coluna,
                              opcoes: [...coluna.opcoes, ""],
                              pontuacoes: [
                                ...coluna.opcoes.map(
                                  (_, oi) => coluna.pontuacoes[oi] ?? "",
                                ),
                                "",
                              ],
                              coresOpcoes: [
                                ...coluna.opcoes.map(
                                  (_, oi) => coluna.coresOpcoes[oi] ?? "",
                                ),
                                "",
                              ],
                              opcoesCondicionais:
                                coluna.opcoesCondicionais.length > 0
                                  ? [
                                      ...coluna.opcoesCondicionais,
                                      { opcao: "", formula: "" },
                                    ]
                                  : coluna.opcoesCondicionais,
                            },
                      ),
                    },
              ),
            },
      ),
    );
  }

  function removeOpcao(
    secaoIndex: number,
    campoIndex: number,
    colunaIndex: number,
    opcaoIndex: number,
  ) {
    setSecoes((prev) =>
      prev.map((secao, si) =>
        si !== secaoIndex
          ? secao
          : {
              ...secao,
              campos: secao.campos.map((campo, ci) =>
                ci !== campoIndex
                  ? campo
                  : {
                      ...campo,
                      colunas: campo.colunas.map((coluna, coi) =>
                        coi !== colunaIndex
                          ? coluna
                          : {
                              ...coluna,
                              opcoes: coluna.opcoes.filter(
                                (_, oi) => oi !== opcaoIndex,
                              ),
                              coresOpcoes: coluna.opcoes
                                .map((_, oi) => coluna.coresOpcoes[oi] ?? "")
                                .filter((_, oi) => oi !== opcaoIndex),
                              pontuacoes: coluna.opcoes
                                .map((_, oi) => coluna.pontuacoes[oi] ?? "")
                                .filter((_, oi) => oi !== opcaoIndex),
                              opcoesCondicionais:
                                coluna.opcoesCondicionais.length > 0
                                  ? coluna.opcoesCondicionais.filter(
                                      (_, oi) => oi !== opcaoIndex,
                                    )
                                  : coluna.opcoesCondicionais,
                            },
                      ),
                    },
              ),
            },
      ),
    );
  }

  /** Liga/desliga o preenchimento automático por fórmula da coluna inteira —
   * ao ligar, cria uma condição (vazia) alinhada a cada opção existente; ao
   * desligar, descarta todas (volta a ser seleção manual). */
  function toggleOpcoesAutomaticas(
    secaoIndex: number,
    campoIndex: number,
    colunaIndex: number,
  ) {
    setSecoes((prev) =>
      prev.map((secao, si) =>
        si !== secaoIndex
          ? secao
          : {
              ...secao,
              campos: secao.campos.map((campo, ci) =>
                ci !== campoIndex
                  ? campo
                  : {
                      ...campo,
                      colunas: campo.colunas.map((coluna, coi) =>
                        coi !== colunaIndex
                          ? coluna
                          : {
                              ...coluna,
                              opcoesCondicionais:
                                coluna.opcoesCondicionais.length > 0
                                  ? []
                                  : coluna.opcoes.map((opcao) => ({
                                      opcao,
                                      formula: "",
                                    })),
                            },
                      ),
                    },
              ),
            },
      ),
    );
  }

  function updateFormulaOpcao(
    secaoIndex: number,
    campoIndex: number,
    colunaIndex: number,
    opcaoIndex: number,
    formula: string,
  ) {
    setSecoes((prev) =>
      prev.map((secao, si) =>
        si !== secaoIndex
          ? secao
          : {
              ...secao,
              campos: secao.campos.map((campo, ci) =>
                ci !== campoIndex
                  ? campo
                  : {
                      ...campo,
                      colunas: campo.colunas.map((coluna, coi) =>
                        coi !== colunaIndex
                          ? coluna
                          : {
                              ...coluna,
                              opcoesCondicionais: coluna.opcoesCondicionais.map(
                                (c, oi) =>
                                  oi === opcaoIndex ? { ...c, formula } : c,
                              ),
                            },
                      ),
                    },
              ),
            },
      ),
    );
  }

  const alvosAgregacao = alvosDeAgregacao(secoes);
  const colunasNumericas = chavesDeTabelaDisponiveis(secoes);

  const passoClamped = Math.min(passoAtual, secoes.length - 1);
  const secaoAtualMobile = secoes[passoClamped];

  const idsSecoes = secoes.map((secao, i) => chaveItem(secao.id, i));
  const nomeDaSecao = (id: string) =>
    secoes[idsSecoes.indexOf(id)]?.nome.trim() || "Seção sem nome";

  const secaoCardHandlers = {
    chaveItem,
    moverColuna,
    variaveis,
    onVariaveisChange: setVariaveis,
    onRenomearVariavel: renomearVariavelNasColunas,
    updateSecao,
    duplicarSecao,
    removeSecao,
    updateCampo,
    addCampo,
    removeCampo,
    duplicarCampo,
    updateColuna,
    addColuna,
    removeColuna,
    duplicarColuna,
    updateOpcao,
    addOpcao,
    removeOpcao,
    toggleOpcoesAutomaticas,
    updateFormulaOpcao,
  };

  return (
    <AlvosAgregacaoContext.Provider value={alvosAgregacao}>
    <VariaveisTabelasContext.Provider value={variaveisTabelas}>
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
    <form
      action={mode === "create" ? formAction : undefined}
      onSubmit={
        mode === "edit"
          ? (e) => {
              e.preventDefault();
              void concluir();
            }
          : undefined
      }
      className="flex max-w-3xl flex-1 flex-col gap-6 pb-24"
    >
      {mode === "edit" && (
        <StatusEdicaoFlutuante
          estado={tempoReal.estado}
          onSincronizarAgora={() => void tempoReal.sincronizarAgora()}
          onMostrarErro={(path) =>
            destacarErroNoForm(path, setSecoesRetraidas, setPassoAtual)
          }
        />
      )}
      <input type="hidden" name="secoes" value={JSON.stringify(secoes)} />
      <input type="hidden" name="variaveis" value={JSON.stringify(variaveis)} />
      <input type="hidden" name="tabelas" value={JSON.stringify(tabelas)} />
      <input type="hidden" name="sombra" value={sombra ? "true" : "false"} />

      <div className="flex flex-col gap-2">
        <Label htmlFor="nome">Nome do exame</Label>
        <Input
          id="nome"
          name="nome"
          value={nomeExame}
          onChange={(e) => setNomeExame(e.target.value)}
          placeholder="Ex: Avaliação Postural"
          required
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="descricao">Descrição</Label>
        <Textarea
          id="descricao"
          name="descricao"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          placeholder="Descrição opcional do exame"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="tipo">Tipo de exame</Label>
        <select
          id="tipo"
          name="tipo"
          className={selectClassName()}
          value={tipoExame}
          onChange={(e) =>
            setTipoExame(e.target.value as "FISIOTERAPIA" | "EDUCACAO_FISICA")
          }
        >
          <option value="FISIOTERAPIA">Fisioterapia</option>
          <option value="EDUCACAO_FISICA">Educação Física</option>
        </select>
      </div>

      <label
        onClick={(e) => {
          e.preventDefault();
          setSombra((v) => !v);
        }}
        className="flex min-h-8 cursor-pointer items-center gap-2 text-sm select-none"
      >
        <Checkbox checked={sombra} tabIndex={-1} className="pointer-events-none" />
        Exame sombra (retornos vêm pré-preenchidos com os valores do exame
        anterior)
      </label>

      <div className="flex flex-col gap-3 rounded-xl border bg-card p-3">
        <p className="text-sm font-semibold">Tabelas de referência</p>
        <TabelasReferenciaEditor
          tabelas={tabelas}
          onChange={setTabelas}
          colunasNumericas={colunasNumericas}
          onRenomearReferencia={renomearVariavelNasColunas}
        />
      </div>

      {/* Mobile: uma seção por vez, como um passo-a-passo */}
      <div className="flex flex-col gap-4 md:hidden">
        <div className="flex items-center justify-between">
          <Label>Seções</Label>
          <Button type="button" variant="outline" size="sm" onClick={addSecao}>
            <Plus />
            Adicionar seção
          </Button>
        </div>

        {secoes.length > 1 && (
          <p className="text-center text-xs font-medium text-muted-foreground">
            Seção {passoClamped + 1} de {secoes.length}
          </p>
        )}

        {secoes.length > 1 && (
          <div className="flex flex-col gap-1.5">
            <ListaReordenavel ids={idsSecoes} onMover={moverSecao} rotuloDe={nomeDaSecao}>
              {secoes.map((secao, secaoIndex) => (
                <ItemReordenavel
                  key={idsSecoes[secaoIndex]}
                  id={idsSecoes[secaoIndex]}
                  rotuloAlca={`Arrastar para reordenar a seção ${secao.nome.trim() || secaoIndex + 1}`}
                >
                  {(alca) => (
                    <div
                      className={cn(
                        "flex items-center gap-1 rounded-lg border bg-card pr-2",
                        secaoIndex === passoClamped && "border-primary",
                      )}
                    >
                      {alca}
                      <button
                        type="button"
                        className="min-h-8 min-w-0 flex-1 truncate text-left text-sm"
                        aria-current={secaoIndex === passoClamped ? "step" : undefined}
                        onClick={() => setPassoAtual(secaoIndex)}
                      >
                        {secaoIndex + 1}. {secao.nome.trim() || "Seção sem nome"}
                      </button>
                    </div>
                  )}
                </ItemReordenavel>
              ))}
            </ListaReordenavel>
          </div>
        )}

        {secaoAtualMobile && (
          <SecaoCard
            secoes={secoes}
            secao={secaoAtualMobile}
            secaoIndex={passoClamped}
            totalSecoes={secoes.length}
            permitirRetrair={false}
            retraida={false}
            onToggleRetraida={() => {}}
            {...secaoCardHandlers}
          />
        )}

        {secoes.length > 1 && (
          <div className="flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPassoAtual((p) => Math.max(0, p - 1))}
              disabled={passoClamped === 0}
            >
              <ChevronLeft />
              Anterior
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setPassoAtual((p) => Math.min(secoes.length - 1, p + 1))
              }
              disabled={passoClamped === secoes.length - 1}
            >
              Próxima
              <ChevronRight />
            </Button>
          </div>
        )}
      </div>

      {/* Desktop: todas as seções visíveis, reordenáveis por drag */}
      <div className="hidden flex-col gap-4 md:flex">
        <div className="flex items-center justify-between">
          <Label>Seções</Label>
          <Button type="button" variant="outline" size="sm" onClick={addSecao}>
            <Plus />
            Adicionar seção
          </Button>
        </div>

        <ListaReordenavel ids={idsSecoes} onMover={moverSecao} rotuloDe={nomeDaSecao}>
          {secoes.map((secao, secaoIndex) => (
            <ItemReordenavel
              key={idsSecoes[secaoIndex]}
              id={idsSecoes[secaoIndex]}
              rotuloAlca={`Arrastar para reordenar a seção ${secao.nome.trim() || secaoIndex + 1}`}
            >
              {(alca) => (
                <SecaoCard
                  secoes={secoes}
                  secao={secao}
                  secaoIndex={secaoIndex}
                  totalSecoes={secoes.length}
                  permitirRetrair
                  retraida={secoesRetraidas.has(secaoIndex)}
                  onToggleRetraida={() => toggleSecaoRetraida(secaoIndex)}
                  alcaArraste={alca}
                  {...secaoCardHandlers}
                />
              )}
            </ItemReordenavel>
          ))}
        </ListaReordenavel>
      </div>

      {state.error && (
        <p className="text-sm text-destructive">{state.error}</p>
      )}

      <FormActions
        submitLabel={mode === "create" ? "Criar exame" : "Concluir"}
        cancelLabel={mode === "create" ? "Cancelar" : "Voltar"}
        submitDisabled={concluindo}
        submitDisabledLabel="Salvando..."
        onCancel={() => router.push("/exames")}
      />
    </form>

    <aside className="hidden lg:sticky lg:top-6 lg:block lg:w-96 lg:shrink-0">
      <ExamePreview nome={nomeExame} secoes={secoes} />
    </aside>
    </div>
    </VariaveisTabelasContext.Provider>
    </AlvosAgregacaoContext.Provider>
  );
}

function ExamePreview({ nome, secoes }: { nome: string; secoes: SecaoDraft[] }) {
  return (
    <Card>
      <CardHeader>
        <p className="text-xs font-medium text-muted-foreground">Preview</p>
        <p className="text-lg font-semibold">{nome || "Nome do exame"}</p>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {secoes.map((secao, secaoIndex) => (
          <div key={secaoIndex} className="flex flex-col gap-3">
            <p className="text-sm font-semibold">
              {secao.nome || "Nome da seção"}
            </p>
            {secao.campos.map((campo, campoIndex) => (
              <div key={campoIndex} className="flex flex-col gap-2 pl-2">
                {(campo.nome || campo.repetivel) && (
                  <p className="text-xs font-medium text-muted-foreground">
                    {campo.nome}
                    {campo.repetivel && (
                      <span className="ml-1 text-muted-foreground/70">
                        (repetível)
                      </span>
                    )}
                  </p>
                )}
                <div className="flex flex-col gap-2">
                  {campo.colunas.map((coluna, colunaIndex) => (
                    <div key={colunaIndex} className="flex flex-col gap-1">
                      <Label className="flex items-center gap-1 text-xs text-muted-foreground">
                        {coluna.titulo || "Título da coluna"}
                        {coluna.formatacao ? ` (${coluna.formatacao})` : ""}
                        {coluna.opcoesCondicionais.length > 0 && (
                          <Sigma className="size-3 text-violet-600 dark:text-violet-400" />
                        )}
                      </Label>

                      {coluna.tipo === "MULTIPLA_ESCOLHA" ? (
                        <div className="flex flex-col gap-1 rounded-lg border border-input p-2">
                          {coluna.opcoes.length === 0 && (
                            <span className="text-xs text-muted-foreground">
                              Nenhuma opção adicionada
                            </span>
                          )}
                          {coluna.opcoes.map((opcao, opcaoIndex) => {
                            const cor = coluna.coresOpcoes[opcaoIndex];
                            return (
                              <label
                                key={opcaoIndex}
                                className="flex items-center gap-2 text-xs"
                              >
                                {coluna.multiplaSelecao ? (
                                  <Checkbox disabled />
                                ) : (
                                  <input
                                    type="radio"
                                    disabled
                                    className="size-3.5"
                                  />
                                )}
                                {ehCorOpcao(cor) && (
                                  <span
                                    className={`size-2 shrink-0 rounded-full ${COR_OPCAO_CLASSES[cor].ponto}`}
                                  />
                                )}
                                {opcao || `Opção ${opcaoIndex + 1}`}
                                {coluna.usaPontuacao &&
                                  coluna.pontuacoes[opcaoIndex]?.trim() && (
                                    <span className="text-muted-foreground">
                                      ({coluna.pontuacoes[opcaoIndex].trim()} pts)
                                    </span>
                                  )}
                              </label>
                            );
                          })}
                        </div>
                      ) : coluna.tipo === "SIM_NAO" ? (
                        <select
                          disabled
                          className={selectClassName() + " opacity-70"}
                        >
                          <option>Selecione</option>
                        </select>
                      ) : coluna.tipo === "GONIOMETRIA" ? (
                        <div className="rounded-lg border border-input p-2 text-xs text-muted-foreground">
                          Multisseleção de movimentos (Biblioteca de
                          Movimento)
                        </div>
                      ) : coluna.tipo === "TESTE_ESPECIAL" ? (
                        <div className="rounded-lg border border-input p-2 text-xs text-muted-foreground">
                          Multisseleção de testes (Biblioteca de Testes
                          Especiais), com resultado, vídeo de apoio e os campos
                          de avaliação de cada teste
                        </div>
                      ) : coluna.tipo === "DOR_EVA" ? (
                        <EscalaEva
                          id={`previa-eva-${coluna.id ?? colunaIndex}`}
                          rotulo={coluna.titulo || "Dor (EVA)"}
                          ocultarRotulo
                          value={null}
                          disabled
                        />
                      ) : coluna.tipo === "PRESSAO_ARTERIAL" ? (
                        <PressaoArterialField
                          rotulo={coluna.titulo || "Pressão arterial"}
                          value=""
                          disabled
                        />
                      ) : coluna.tipo === "CALCULADO" ? (
                        <div className="flex items-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-500/5 px-2.5 py-1.5 text-xs text-violet-700 dark:text-violet-300">
                          <Sigma className="size-3.5 shrink-0" />
                          <span className="truncate font-mono">
                            {coluna.formula || "Fórmula não definida"}
                          </span>
                        </div>
                      ) : (
                        <Input
                          disabled
                          type={coluna.tipo === "NUMERO" ? "number" : "text"}
                          placeholder={
                            coluna.tipo === "NUMERO" ? "0" : "Resposta"
                          }
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
