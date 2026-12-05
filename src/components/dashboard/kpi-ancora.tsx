"use client";

import type { ReactNode } from "react";

/**
 * Envolve um card de KPI num link para uma âncora da mesma página (`#id`),
 * rolando suavemente até ela em vez do salto seco do navegador.
 */
export function KpiAncora({
  href,
  label,
  children,
}: {
  href: `#${string}`;
  label: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      aria-label={label}
      className="block rounded-xl transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring hover:-translate-y-0.5 [&>[data-slot=card]]:transition-shadow hover:[&>[data-slot=card]]:shadow-md"
      onClick={(e) => {
        const alvo = document.getElementById(href.slice(1));
        if (!alvo) return;
        e.preventDefault();
        alvo.scrollIntoView({ behavior: "smooth", block: "start" });
      }}
    >
      {children}
    </a>
  );
}
