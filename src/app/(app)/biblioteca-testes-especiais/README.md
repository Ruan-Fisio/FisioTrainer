# Biblioteca de Testes Especiais Route (`biblioteca-testes-especiais`)

## Overview
Server-rendered route for the special tests library (rules in `docs/biblioteca-testes-especiais.md`): search, region filter, pagination, video/procedure modal per test, manual catalog import, and create/edit pages.

## Interface
- `[page.tsx:BibliotecaTestesEspeciaisPage]` — reads `searchParams: Promise<{ page?, q?, regioes? }>`; renders `ImportarCatalogoButton`, link to `novo`, `SearchInput`, `MultiSelectFilter` (`regioes`), and `TestesEspeciaisTable` inside `Suspense` + `TableSkeleton`.
- `[loading.tsx:Loading]` — header placeholders + `TableSkeleton`.
- `[novo/page.tsx:NovoTesteEspecialPage]` — `TesteEspecialForm` in create mode with `createTesteEspecial`.
- `[[id]/page.tsx:EditarTesteEspecialPage]` — loads the test (404 if missing) and renders `TesteEspecialForm` in edit mode with `updateTesteEspecial.bind(null, id)`.

## Invariants
- Filters come only from the URL; `regioes` is a CSV parsed by `parseListParam`. The `Suspense` key includes page, `q` and `regioes`.

## Side Effects
- None

## Verification
- Run: `npm test`; E2E: `e2e/tests/testes-especiais.spec.ts`
