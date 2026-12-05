"use client";

import { useState, type ReactNode } from "react";
import { ExternalLink, PlayCircle, VideoOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  RESULTADO_VAZIO,
  TesteEspecialResultadoCampos,
} from "@/components/testes-especiais/teste-especial-resultado-campos";
import type { ResultadoTesteValor } from "@/lib/teste-especial-valor";
import { youtubeEmbedUrl, type TesteEspecialVisao } from "@/lib/testes-especiais";

/**
 * Resultado controlado de fora: aberto a partir do exame, o que for marcado no modal
 * já vale para o teste no exame. Sem ele, o modal é só prévia (nada é salvo).
 */
export type ResultadoControlado = {
  valor: ResultadoTesteValor;
  onChange: (valor: ResultadoTesteValor) => void;
  /** Campos copiados no valor do exame (prevalecem sobre os atuais do teste). */
  camposAvaliacao?: readonly string[];
};

/** Corpo do modal: vídeo, indicação, passos, interpretação e prévia dos campos. */
export function TesteEspecialApoio({
  teste,
  resultado,
}: {
  teste: TesteEspecialVisao;
  resultado?: ResultadoControlado;
}) {
  const embed = youtubeEmbedUrl(teste.videoUrl);
  const [valorLocal, setValorLocal] = useState(RESULTADO_VAZIO);
  const valor = resultado?.valor ?? valorLocal;
  const setValor = resultado?.onChange ?? setValorLocal;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-3">
        {embed ? (
          <div className="aspect-video w-full overflow-hidden rounded-lg bg-black ring-1 ring-foreground/10">
            <iframe
              src={embed}
              title={`Vídeo: ${teste.nome}`}
              className="size-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-lg bg-muted text-sm text-muted-foreground">
            <VideoOff className="size-6" />
            Sem vídeo cadastrado.
          </div>
        )}
        {teste.videoUrl && (
          <a
            href={teste.videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 self-start text-sm text-primary underline-offset-4 hover:underline"
          >
            <ExternalLink className="size-4" />
            Abrir no YouTube
          </a>
        )}
        <section className="rounded-lg bg-primary/5 p-3 ring-1 ring-primary/15">
          <h3 className="text-xs font-semibold tracking-wide text-primary uppercase">Indicação</h3>
          <p className="mt-1 text-sm">{teste.indicacao}</p>
        </section>
      </div>

      <div className="flex flex-col gap-4">
        <section>
          <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Procedimento
          </h3>
          <ol className="mt-2 flex flex-col gap-2">
            {teste.passos.map((passo, i) => (
              <li key={i} className="flex gap-3 text-sm">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                  {i + 1}
                </span>
                <span className="pt-0.5">{passo}</span>
              </li>
            ))}
          </ol>
        </section>
        <section className="rounded-lg bg-muted/60 p-3 ring-1 ring-foreground/10">
          <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Interpretação
          </h3>
          <p className="mt-1 text-sm">{teste.interpretacao}</p>
        </section>
        <section className="flex flex-col gap-3 rounded-lg border border-dashed p-3">
          <div>
            <h3 className="text-sm font-semibold">
              {resultado ? "Resultado no exame" : "Campos na avaliação"}
            </h3>
            <p className="text-xs text-muted-foreground">
              {resultado
                ? "O que você marcar aqui já fica preenchido neste teste do exame."
                : "Prévia do que será preenchido no exame — nada é salvo aqui."}
            </p>
          </div>
          <TesteEspecialResultadoCampos
            idBase={`previa-${teste.id}`}
            camposAvaliacao={resultado?.camposAvaliacao ?? teste.camposAvaliacao}
            valor={valor}
            onChange={setValor}
          />
        </section>
      </div>
    </div>
  );
}

/** Botão + modal de apoio para o fisioterapeuta executar o teste. */
export function TesteEspecialPreviewDialog({
  teste,
  trigger,
  titulo,
  resultado,
}: {
  teste: TesteEspecialVisao;
  trigger?: ReactNode;
  /** Título no lugar do nome (ex.: com o lado, no exame). */
  titulo?: string;
  resultado?: ResultadoControlado;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="outline" size="icon">
            <PlayCircle className="size-4 text-primary" />
            <span className="sr-only">Ver teste</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[94vh] overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 pr-8">
            <DialogTitle className="text-lg">{titulo ?? teste.nome}</DialogTitle>
            <Badge variant="secondary">{teste.regiao}</Badge>
          </div>
          <DialogDescription className="sr-only">
            Vídeo e procedimento do {teste.nome}.
          </DialogDescription>
        </DialogHeader>
        <TesteEspecialApoio teste={teste} resultado={resultado} />
        {resultado && (
          <div className="flex justify-end">
            <Button type="button" onClick={() => setOpen(false)}>
              Concluir
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
