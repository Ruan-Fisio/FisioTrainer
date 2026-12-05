# Regiões Components

## Overview
Body-region UI shared by the Goniometria and Testes Especiais libraries. Region list and pure helpers live in `src/lib/regioes-corpo.ts` (`REGIOES_CORPO`, `regioesPresentes`, `filtrarPorRegiao`, `ordenarPorRegiao`, `inferirRegiaoPeloNome`).

## Interface
- `[regiao-select.tsx:RegiaoSelect]`: `{ id?; defaultValue? }`; labelled required `NativeSelect` named `regiao`.
- `[regiao-filter.tsx:RegiaoFilter]`: `{ selecionadas: string[] }`; `MultiSelectFilter` bound to the `regioes` URL param.
- `[regiao-chips.tsx:RegiaoChips]`: client `{ regioes; selecionada: string | null; onChange }`; "Todas" + one pill per region (`aria-pressed`), hidden when fewer than 2 regions. Used as the exam picker pre-filter (`goniometria-field.tsx`).

## Invariants
- Listing filters go through the URL; the exam pre-filter is local component state.

## Side Effects
- `RegiaoFilter` navigates via `router.push` (inside `MultiSelectFilter`).

## Verification
- Run: `npm test` (`src/lib/regioes-corpo.test.ts`); E2E: `e2e/tests/goniometria.spec.ts`
