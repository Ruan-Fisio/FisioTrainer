"use client";

import { useState } from "react";
import { ChevronDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

import { RegiaoChips } from "@/components/regioes/regiao-chips";
import type { MovimentoGrauEntry } from "@/lib/goniometria";
import { filtrarPorRegiao, regiaoOuSem, regioesPresentes } from "@/lib/regioes-corpo";

export type MovimentoOption = {
  id: string;
  nome: string;
  /** Região do corpo (pré-filtro); null em movimento antigo não classificado. */
  regiao: string | null;
  grauIdeal: string;
};

export type { MovimentoGrauEntry };

const OPCOES_LADO = ["Esquerdo", "Direito", "Bilateral"];

export function GoniometriaField({
  options,
  value,
  onChange,
  comLado = false,
}: {
  options: MovimentoOption[];
  value: MovimentoGrauEntry[];
  onChange: (entries: MovimentoGrauEntry[]) => void;
  comLado?: boolean;
}) {
  const [open, setOpen] = useState(false);
  // Pré-filtro por região: fica escolhido entre uma adição e outra (normalmente se
  // mede vários movimentos da mesma articulação em sequência).
  const [regiao, setRegiao] = useState<string | null>(null);
  const selecionados = new Set(value.map((entry) => entry.nome));
  const regioes = regioesPresentes(options);
  const visiveis = filtrarPorRegiao(options, regiao);
  const grupos = regioesPresentes(visiveis).map((r) => ({
    regiao: r,
    opcoes: visiveis.filter((o) => regiaoOuSem(o.regiao) === r),
  }));

  function addMovimento(nome: string) {
    if (!comLado && selecionados.has(nome)) return;
    onChange([...value, { nome, grauAlcancado: "", lado: comLado ? "" : undefined }]);
    setOpen(false);
  }

  function removeMovimento(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  function updateGrau(index: number, grauAlcancado: string) {
    onChange(
      value.map((entry, i) => (i === index ? { ...entry, grauAlcancado } : entry)),
    );
  }

  function updateLado(index: number, lado: string) {
    onChange(value.map((entry, i) => (i === index ? { ...entry, lado } : entry)));
  }

  return (
    <div className="flex flex-col gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="w-full justify-between font-normal"
          >
            Adicionar movimento
            <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        {/* Altura limitada à área visível (tablet em paisagem tem ~800px) e acima da
            barra fixa de Salvar; a lista rola dentro do popover. */}
        <PopoverContent
          className="flex max-h-(--radix-popover-content-available-height) w-(--radix-popover-trigger-width) min-w-72 flex-col p-0"
          align="start"
          collisionPadding={{ bottom: 80, top: 8 }}
        >
          {regioes.length > 1 && (
            <div className="border-b p-2">
              <RegiaoChips regioes={regioes} selecionada={regiao} onChange={setRegiao} />
            </div>
          )}
          <Command className="min-h-0 flex-1">
            <CommandInput placeholder="Buscar movimento..." />
            <CommandList className="min-h-0 flex-1">
              <CommandEmpty>Nenhum movimento encontrado.</CommandEmpty>
              {grupos.map((grupo) => (
                <CommandGroup key={grupo.regiao} heading={grupo.regiao}>
                  {grupo.opcoes.map((option) => (
                    <CommandItem
                      key={option.id}
                      value={option.nome}
                      data-checked={!comLado && selecionados.has(option.nome)}
                      onSelect={() => addMovimento(option.nome)}
                    >
                      <span className="flex-1 truncate">{option.nome}</span>
                      <span className="text-xs text-muted-foreground">
                        {option.grauIdeal}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {value.length > 0 && (
        <div className="flex flex-col gap-2">
          {value.map((entry, index) => {
            const grauIdeal = options.find(
              (option) => option.nome === entry.nome,
            )?.grauIdeal;
            return (
              <div
                key={`${entry.nome}-${index}`}
                className="flex flex-col gap-2 rounded-lg border border-input p-2"
              >
                <div className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {entry.nome}
                    </p>
                    {grauIdeal && (
                      <p className="text-xs text-muted-foreground">
                        Grau ideal: {grauIdeal}
                      </p>
                    )}
                  </div>
                  <Input
                    className="w-32 shrink-0"
                    placeholder="Grau alcançado"
                    value={entry.grauAlcancado}
                    onChange={(e) => updateGrau(index, e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="shrink-0"
                    onClick={() => removeMovimento(index)}
                  >
                    <X className="size-4 text-destructive" />
                    <span className="sr-only">Remover {entry.nome}</span>
                  </Button>
                </div>
                {comLado && (
                  <select
                    className="h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
                    value={entry.lado ?? ""}
                    onChange={(e) => updateLado(index, e.target.value)}
                  >
                    <option value="">Lado do membro</option>
                    {OPCOES_LADO.map((opcao) => (
                      <option key={opcao} value={opcao}>
                        {opcao}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
