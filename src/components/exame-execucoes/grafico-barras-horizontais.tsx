import { formatarNumeroGrafico } from "@/lib/relatorio-comparativo";
import { cn } from "@/lib/utils";

/** Azul = avaliação, laranja = retorno — mesma convenção dos PDFs. */
export type TipoBarra = "avaliacao" | "retorno";

const COR_BARRA: Record<TipoBarra, string> = {
  avaliacao: "bg-primary",
  retorno: "bg-accent",
};
const COR_TEXTO: Record<TipoBarra, string> = {
  avaliacao: "text-primary",
  retorno: "text-amber-700 dark:text-amber-400",
};

export type BarraHorizontal = {
  chave: string;
  valor: number | null;
  tipo: TipoBarra;
};

export type ItemBarrasHorizontais = {
  chave: string;
  rotulo: string;
  sufixo: string;
  /** Valor que equivale à barra cheia. */
  maximo: number;
  barras: BarraHorizontal[];
};

/** Quanto da faixa a maior barra ocupa (o resto fica para o valor escrito). */
const BARRA_MAX_PCT = 80;

/**
 * Gráfico de barras horizontais (deitadas): uma linha por item, rótulo à
 * esquerda e uma barra por execução, com o valor na ponta. Fica logo abaixo
 * da tabela da seção em `/comparar` — mesmo formato do PDF comparativo. Em telas estreitas o
 * rótulo vai para cima das barras.
 */
export function GraficoBarrasHorizontais({
  titulo,
  legenda,
  itens,
  className,
}: {
  titulo?: string;
  legenda: { rotulo: string; tipo: TipoBarra }[];
  itens: ItemBarrasHorizontais[];
  className?: string;
}) {
  if (itens.length === 0) return null;

  return (
    <div className={cn("flex break-inside-avoid flex-col gap-3 rounded-lg border bg-card p-3 sm:p-4", className)}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        {titulo && <p className="text-sm font-medium text-primary">{titulo}</p>}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground sm:ml-auto">
          {legenda.map((item) => (
            <span key={`${item.tipo}-${item.rotulo}`} className="flex items-center gap-1.5">
              <span className={cn("inline-block size-2.5 rounded-sm", COR_BARRA[item.tipo])} />
              {item.rotulo}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {itens.map((item) => (
          <div
            key={item.chave}
            className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3"
          >
            <p className="text-xs leading-tight font-medium break-words sm:w-1/4 sm:shrink-0 sm:text-right">
              {item.rotulo}
            </p>
            <div className="flex min-w-0 flex-1 flex-col gap-1 border-l border-muted-foreground/40 py-0.5">
              {item.barras.map((barra) =>
                barra.valor === null ? null : (
                  <div key={barra.chave} className="flex min-w-0 items-center gap-1.5">
                    <div
                      className={cn("h-3 shrink-0 rounded-r-sm", COR_BARRA[barra.tipo])}
                      style={{
                        width: `${Math.max((Math.abs(barra.valor) / item.maximo) * BARRA_MAX_PCT, 0.5)}%`,
                      }}
                    />
                    <span
                      className={cn(
                        "truncate text-xs font-semibold tabular-nums",
                        COR_TEXTO[barra.tipo],
                      )}
                    >
                      {formatarNumeroGrafico(barra.valor)}
                      {item.sufixo}
                    </span>
                  </div>
                ),
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
