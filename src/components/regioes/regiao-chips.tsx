"use client";

import { cn } from "@/lib/utils";

/**
 * Pré-filtro por região no seletor do exame: "Todas" + uma pílula por região presente.
 * Estado local de quem usa (`null` = todas) — não é filtro de listagem, então não vai pra URL.
 */
export function RegiaoChips({
  regioes,
  selecionada,
  onChange,
}: {
  regioes: string[];
  selecionada: string | null;
  onChange: (regiao: string | null) => void;
}) {
  if (regioes.length < 2) return null;
  const opcoes: [string | null, string][] = [[null, "Todas"], ...regioes.map((r): [string, string] => [r, r])];
  return (
    <div role="group" aria-label="Filtrar por região" className="flex flex-wrap gap-1.5">
      {opcoes.map(([valor, rotulo]) => {
        const ativa = selecionada === valor;
        return (
          <button
            key={rotulo}
            type="button"
            aria-pressed={ativa}
            onClick={() => onChange(valor)}
            className={cn(
              "min-h-8 rounded-full px-3 text-xs font-medium ring-1 transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              ativa
                ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20 ring-primary"
                : "bg-background text-foreground ring-foreground/15 hover:bg-muted",
            )}
          >
            {rotulo}
          </button>
        );
      })}
    </div>
  );
}
