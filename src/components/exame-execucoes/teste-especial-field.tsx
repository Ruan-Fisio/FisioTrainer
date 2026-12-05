"use client";

import { useId, useState } from "react";
import { ChevronDown, PlayCircle, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { RegiaoChips } from "@/components/regioes/regiao-chips";
import { TesteEspecialPreviewDialog } from "@/components/testes-especiais/teste-especial-preview-dialog";
import { TesteEspecialResultadoCampos } from "@/components/testes-especiais/teste-especial-resultado-campos";
import { filtrarPorRegiao, regiaoOuSem, regioesPresentes } from "@/lib/regioes-corpo";
import type { TesteEspecialEntry } from "@/lib/teste-especial-valor";
import type { TesteEspecialVisao } from "@/lib/testes-especiais";

const OPCOES_LADO = ["Esquerdo", "Direito", "Bilateral"];

const selectClasse =
  "h-9 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30";

/**
 * Coluna `TESTE_ESPECIAL` do exame: escolhe testes da Biblioteca de Testes Especiais
 * (pré-filtro por região, como a Goniometria) e preenche, para cada um, o Resultado e
 * os campos de avaliação do teste. Nome, região e campos são copiados para o valor.
 */
export function TesteEspecialField({
  options,
  value,
  onChange,
  comLado = false,
}: {
  options: TesteEspecialVisao[];
  value: TesteEspecialEntry[];
  onChange: (entries: TesteEspecialEntry[]) => void;
  comLado?: boolean;
}) {
  // O form de execução renderiza a seção duas vezes (mobile e desktop): ids por instância.
  const idBase = useId();
  const [open, setOpen] = useState(false);
  // Pré-filtro por região: fica escolhido entre uma adição e outra.
  const [regiao, setRegiao] = useState<string | null>(null);
  const selecionados = new Set(value.map((entry) => entry.nome));
  const regioes = regioesPresentes(options);
  const visiveis = filtrarPorRegiao(options, regiao);
  const grupos = regioesPresentes(visiveis).map((r) => ({
    regiao: r,
    opcoes: visiveis.filter((o) => regiaoOuSem(o.regiao) === r),
  }));
  const testePorNome = new Map(options.map((o) => [o.nome, o]));

  function addTeste(teste: TesteEspecialVisao) {
    if (!comLado && selecionados.has(teste.nome)) return;
    onChange([
      ...value,
      {
        nome: teste.nome,
        regiao: teste.regiao,
        lado: comLado ? "" : undefined,
        camposAvaliacao: teste.camposAvaliacao,
        resultado: {},
      },
    ]);
    setOpen(false);
  }

  function update(index: number, patch: Partial<TesteEspecialEntry>) {
    onChange(value.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)));
  }

  return (
    <div className="flex flex-col gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" className="w-full justify-between font-normal">
            Adicionar teste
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
            <CommandInput placeholder="Buscar teste..." />
            <CommandList className="min-h-0 flex-1">
              <CommandEmpty>Nenhum teste encontrado.</CommandEmpty>
              {grupos.map((grupo) => (
                <CommandGroup key={grupo.regiao} heading={grupo.regiao}>
                  {grupo.opcoes.map((option) => (
                    <CommandItem
                      key={option.id}
                      value={option.nome}
                      data-checked={!comLado && selecionados.has(option.nome)}
                      onSelect={() => addTeste(option)}
                    >
                      <span className="flex-1 truncate">{option.nome}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {value.map((entry, index) => {
        const teste = testePorNome.get(entry.nome);
        const id = `${idBase}-${index}`;
        return (
          <div
            key={`${entry.nome}-${index}`}
            className="flex flex-col gap-3 rounded-lg border border-input p-3"
          >
            <div className="flex items-start gap-2">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                <p className="text-sm font-medium">{entry.nome}</p>
                {entry.regiao && <Badge variant="secondary">{entry.regiao}</Badge>}
              </div>
              {teste && (
                <TesteEspecialPreviewDialog
                  teste={teste}
                  titulo={entry.lado ? `${entry.nome} (${entry.lado})` : entry.nome}
                  resultado={{
                    valor: entry.resultado,
                    onChange: (resultado) => update(index, { resultado }),
                    camposAvaliacao: entry.camposAvaliacao,
                  }}
                  trigger={
                    <Button type="button" variant="ghost" size="icon" className="shrink-0">
                      <PlayCircle className="size-4 text-primary" />
                      <span className="sr-only">Ver teste {entry.nome}</span>
                    </Button>
                  }
                />
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="shrink-0"
                onClick={() => onChange(value.filter((_, i) => i !== index))}
              >
                <X className="size-4 text-destructive" />
                <span className="sr-only">Remover {entry.nome}</span>
              </Button>
            </div>
            {comLado && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`${id}-lado`} className="text-xs">
                  Lado
                </Label>
                <select
                  id={`${id}-lado`}
                  className={selectClasse}
                  value={entry.lado ?? ""}
                  onChange={(e) => update(index, { lado: e.target.value })}
                >
                  <option value="">Selecione</option>
                  {OPCOES_LADO.map((opcao) => (
                    <option key={opcao} value={opcao}>
                      {opcao}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <TesteEspecialResultadoCampos
              idBase={id}
              camposAvaliacao={entry.camposAvaliacao}
              valor={entry.resultado}
              onChange={(resultado) => update(index, { resultado })}
            />
          </div>
        );
      })}
    </div>
  );
}
