"use client";

import { useActionState, useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormActions } from "@/components/ui/form-actions";
import { RegiaoSelect } from "@/components/regioes/regiao-select";
import type { TesteEspecialActionState } from "@/actions/testes-especiais";
import {
  CAMPOS_AVALIACAO,
  CHAVES_CAMPOS_AVALIACAO,
  mesmosCampos,
  normalizarCamposAvaliacao,
  sugerirCamposAvaliacao,
  youtubeEmbedUrl,
  type CampoAvaliacaoChave,
} from "@/lib/testes-especiais";

const ROUTE = "/biblioteca-testes-especiais";
const initialState: TesteEspecialActionState = {};

export type TesteEspecialFormValores = {
  camposAvaliacao: string[];
  nome: string;
  regiao: string;
  indicacao: string;
  passos: string[];
  interpretacao: string;
  videoUrl: string | null;
};

type Passo = { chave: number; texto: string };

export function TesteEspecialForm({
  action,
  defaultValues,
  mode,
}: {
  action: (prev: TesteEspecialActionState, formData: FormData) => Promise<TesteEspecialActionState>;
  defaultValues?: TesteEspecialFormValores;
  mode: "create" | "edit";
}) {
  const router = useRouter();
  const idBase = useId();
  const [state, formAction] = useActionState(action, initialState);

  const [indicacao, setIndicacao] = useState(defaultValues?.indicacao ?? "");
  const [interpretacao, setInterpretacao] = useState(defaultValues?.interpretacao ?? "");
  const [videoUrl, setVideoUrl] = useState(defaultValues?.videoUrl ?? "");
  const [passos, setPassos] = useState<Passo[]>(() =>
    (defaultValues?.passos.length ? defaultValues.passos : ["", "", ""]).map((texto, i) => ({
      chave: i,
      texto,
    })),
  );
  const [proximaChave, setProximaChave] = useState(passos.length);

  // Campos da avaliação: no cadastro novo seguem o texto até a pessoa mexer neles.
  // A leitura automática pode errar — qualquer campo da lista pode ser marcado/desmarcado.
  const sugestao = sugerirCamposAvaliacao({
    indicacao,
    passos: passos.map((p) => p.texto),
    interpretacao,
  });
  const [seguirSugestao, setSeguirSugestao] = useState(mode === "create");
  const [camposManuais, setCamposManuais] = useState<CampoAvaliacaoChave[]>(() =>
    normalizarCamposAvaliacao(defaultValues?.camposAvaliacao ?? []),
  );
  const campos = seguirSugestao ? sugestao : camposManuais;
  const sugestaoDiferente = !seguirSugestao && !mesmosCampos(sugestao, campos);

  function marcar(chave: CampoAvaliacaoChave, marcado: boolean) {
    setCamposManuais(
      normalizarCamposAvaliacao(marcado ? [...campos, chave] : campos.filter((c) => c !== chave)),
    );
    setSeguirSugestao(false);
  }

  function alterarPasso(chave: number, texto: string) {
    setPassos((lista) => lista.map((p) => (p.chave === chave ? { ...p, texto } : p)));
  }
  function adicionarPasso() {
    setPassos((lista) => [...lista, { chave: proximaChave, texto: "" }]);
    setProximaChave((c) => c + 1);
  }
  function removerPasso(chave: number) {
    setPassos((lista) => lista.filter((p) => p.chave !== chave));
  }
  function moverPasso(indice: number, delta: -1 | 1) {
    setPassos((lista) => {
      const destino = indice + delta;
      if (destino < 0 || destino >= lista.length) return lista;
      const nova = [...lista];
      [nova[indice], nova[destino]] = [nova[destino], nova[indice]];
      return nova;
    });
  }

  const embed = youtubeEmbedUrl(videoUrl);

  useEffect(() => {
    if (state.success) {
      toast.success(mode === "create" ? "Teste criado com sucesso." : "Teste atualizado com sucesso.");
      router.push(ROUTE);
    }
  }, [state.success, mode, router]);

  return (
    <form action={formAction} className="flex max-w-2xl flex-col gap-5 pb-24">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_220px]">
        <div className="flex flex-col gap-2">
          <Label htmlFor="nome">Nome</Label>
          <Input id="nome" name="nome" defaultValue={defaultValues?.nome} required />
        </div>
        <RegiaoSelect defaultValue={defaultValues?.regiao} />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="indicacao">Indicação</Label>
        <Textarea
          id="indicacao"
          name="indicacao"
          rows={2}
          value={indicacao}
          onChange={(e) => setIndicacao(e.target.value)}
          required
        />
      </div>

      <fieldset className="flex flex-col gap-3 rounded-lg border p-4">
        <legend className="px-1 text-sm font-medium">Procedimento</legend>
        {passos.map((passo, i) => {
          const id = `${idBase}-passo-${passo.chave}`;
          return (
            <div key={passo.chave} className="flex flex-col gap-1.5">
              <Label htmlFor={id} className="text-xs">
                Passo {i + 1}
              </Label>
              <div className="flex gap-2">
                <Textarea
                  id={id}
                  name="passos"
                  rows={2}
                  value={passo.texto}
                  onChange={(e) => alterarPasso(passo.chave, e.target.value)}
                  className="min-h-0 flex-1"
                />
                <div className="flex shrink-0 flex-col gap-1 sm:flex-row sm:items-start">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={i === 0}
                    onClick={() => moverPasso(i, -1)}
                  >
                    <ArrowUp className="size-4" />
                    <span className="sr-only">Mover passo {i + 1} para cima</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={i === passos.length - 1}
                    onClick={() => moverPasso(i, 1)}
                  >
                    <ArrowDown className="size-4" />
                    <span className="sr-only">Mover passo {i + 1} para baixo</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={passos.length === 1}
                    onClick={() => removerPasso(passo.chave)}
                  >
                    <Trash2 className="size-4 text-destructive" />
                    <span className="sr-only">Remover passo {i + 1}</span>
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
        <Button type="button" variant="outline" className="self-start" onClick={adicionarPasso}>
          <Plus />
          Adicionar passo
        </Button>
      </fieldset>

      <div className="flex flex-col gap-2">
        <Label htmlFor="interpretacao">Interpretação</Label>
        <Textarea
          id="interpretacao"
          name="interpretacao"
          rows={3}
          value={interpretacao}
          onChange={(e) => setInterpretacao(e.target.value)}
          required
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="videoUrl">Vídeo do YouTube (opcional)</Label>
        <Input
          id="videoUrl"
          name="videoUrl"
          type="url"
          inputMode="url"
          placeholder="https://www.youtube.com/watch?v=..."
          value={videoUrl}
          onChange={(e) => setVideoUrl(e.target.value)}
        />
        {videoUrl.trim() !== "" &&
          (embed ? (
            <div className="aspect-video w-full max-w-sm overflow-hidden rounded-lg ring-1 ring-foreground/10">
              <iframe src={embed} title="Prévia do vídeo" className="size-full" allowFullScreen />
            </div>
          ) : (
            <p className="text-xs text-destructive">Link não reconhecido como vídeo do YouTube.</p>
          ))}
      </div>

      <fieldset className="flex flex-col gap-3 rounded-lg border p-4">
        <legend className="px-1 text-sm font-medium">Campos na avaliação</legend>
        <p className="text-sm text-muted-foreground">
          Todo teste tem <strong>Resultado</strong> (Positivo/Negativo/Inconclusivo). Marque o que mais será
          perguntado ao aplicar o teste.
        </p>
        <div className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
          {CHAVES_CAMPOS_AVALIACAO.map((chave) => {
            const id = `${idBase}-campo-${chave}`;
            const sugerido = sugestao.includes(chave);
            return (
              <Label key={chave} htmlFor={id} className="flex min-h-10 items-center gap-2">
                <Checkbox
                  id={id}
                  name="camposAvaliacao"
                  value={chave}
                  checked={campos.includes(chave)}
                  onCheckedChange={(v) => marcar(chave, v === true)}
                />
                <span className="flex-1">{CAMPOS_AVALIACAO[chave].rotulo}</span>
                {sugerido && (
                  <Sparkles className="size-3.5 shrink-0 text-sidebar-primary" aria-label="Sugerido pelo texto" />
                )}
              </Label>
            );
          })}
        </div>
        {seguirSugestao ? (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Sparkles className="size-3.5 text-sidebar-primary" />
            Marcados automaticamente pelo texto — confira e ajuste se a leitura errou.
          </p>
        ) : (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <Sparkles className="size-3.5 text-sidebar-primary" />
            Sugerido pelo texto.
            {sugestaoDiferente && (
              <Button
                type="button"
                variant="link"
                size="sm"
                className="h-auto p-0 text-xs"
                onClick={() => setSeguirSugestao(true)}
              >
                Aplicar sugestão
              </Button>
            )}
          </p>
        )}
      </fieldset>

      {state.error && <p className="text-sm text-destructive">{state.error}</p>}

      <FormActions
        submitLabel={mode === "create" ? "Criar teste" : "Salvar alterações"}
        onCancel={() => router.push(ROUTE)}
      />
    </form>
  );
}
