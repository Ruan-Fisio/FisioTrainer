"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Envolve a cobrança que veio destacada pela URL (`?cobranca=<id>`, ex.: clique
 * em "Cobranças em atraso" no dashboard): rola até ela ao montar e tira o
 * parâmetro da URL — senão ele sobrevive à troca de abas (`PacienteTabs`
 * preserva a query) e a rolagem se repetiria. O destaque visual fica até o
 * próximo render do server (ex.: depois de marcar como paga).
 */
export function CobrancaDestaque({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Espera o layout assentar (Suspense/abas) antes de rolar.
    const t = window.setTimeout(() => {
      ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);

    const url = new URL(window.location.href);
    if (url.searchParams.has("cobranca")) {
      url.searchParams.delete("cobranca");
      window.history.replaceState(window.history.state, "", url);
    }
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div
      ref={ref}
      data-destacada="true"
      className="scroll-mt-20 rounded-xl ring-2 ring-destructive/60 ring-offset-2 ring-offset-background [&>[data-slot=card]]:bg-destructive/5"
    >
      {children}
    </div>
  );
}
