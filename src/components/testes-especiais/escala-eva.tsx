"use client";

import { cn } from "@/lib/utils";
import { EVA_MAX, EVA_MIN, classificarEva } from "@/lib/testes-especiais";

/** Cor de cada nota: verde (0) → amarelo (5) → vermelho (10), em oklch. */
function corDaNota(nota: number) {
  const t = (nota - EVA_MIN) / (EVA_MAX - EVA_MIN);
  const hue = 145 - t * 120; // 145 verde → 25 vermelho
  return `oklch(0.68 0.17 ${hue})`;
}

/**
 * Escala Visual Analógica de dor (EVA 0–10) como grupo de botões de rádio.
 * Reutilizável: no modal da biblioteca é só prévia (`disabled`), no exame vira entrada.
 */
export function EscalaEva({
  id,
  rotulo = "Dor (EVA)",
  value,
  onChange,
  onLimpar,
  disabled = false,
  ocultarRotulo = false,
}: {
  id: string;
  rotulo?: string;
  value: number | null;
  onChange?: (valor: number) => void;
  /** Com ele, aparece "Limpar" quando há nota marcada (entrada opcional). */
  onLimpar?: () => void;
  disabled?: boolean;
  /** O rótulo continua para leitores de tela, mas some da tela (quem usa já mostra um). */
  ocultarRotulo?: boolean;
}) {
  const notas = Array.from({ length: EVA_MAX - EVA_MIN + 1 }, (_, i) => EVA_MIN + i);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <span id={`${id}-rotulo`} className={ocultarRotulo ? "sr-only" : "text-sm font-medium"}>
          {rotulo}
        </span>
        <span className="flex items-baseline gap-2 text-xs text-muted-foreground" aria-live="polite">
          {value === null ? "Não preenchido" : `${value} — ${classificarEva(value)}`}
          {onLimpar && value !== null && !disabled && (
            <button
              type="button"
              onClick={onLimpar}
              className="rounded underline underline-offset-2 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              Limpar
            </button>
          )}
        </span>
      </div>
      <div
        role="radiogroup"
        aria-labelledby={`${id}-rotulo`}
        className="grid grid-cols-11 gap-1"
      >
        {notas.map((nota) => {
          const selecionada = value === nota;
          return (
            <button
              key={nota}
              type="button"
              role="radio"
              aria-checked={selecionada}
              aria-label={`${nota} — ${classificarEva(nota)}`}
              disabled={disabled}
              onClick={() => onChange?.(nota)}
              className={cn(
                "flex h-10 min-w-0 items-center justify-center rounded-md text-sm font-semibold tabular-nums ring-1 ring-foreground/10 transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default",
                selecionada ? "text-white shadow-sm ring-2 ring-foreground/40" : "text-foreground/80",
              )}
              style={{
                background: selecionada
                  ? corDaNota(nota)
                  : `color-mix(in oklch, ${corDaNota(nota)} 22%, var(--card))`,
              }}
            >
              {nota}
            </button>
          );
        })}
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>Sem dor</span>
        <span>Dor máxima</span>
      </div>
    </div>
  );
}
