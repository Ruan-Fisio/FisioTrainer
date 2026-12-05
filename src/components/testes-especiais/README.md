# Testes Especiais Components

## Overview
UI for the special tests library (`docs/biblioteca-testes-especiais.md`), backed by `@/actions/testes-especiais`. The modal, EVA scale and result fields are meant to be reused when the library is wired into exams.

## Interface
- `[testes-especiais-table.tsx:TestesEspeciaisTable]`: async server component `{ filters: TesteEspecialFiltros; page: number }`; mobile cards / desktop table (field badges column only from `lg`); empty library shows `ImportarCatalogoButton`.
- `[teste-especial-row-actions.tsx:TesteEspecialRowActions]`: client `{ teste: TesteEspecialVisao }`; "Ver teste" modal, edit link, delete confirmation.
- `[teste-especial-preview-dialog.tsx:TesteEspecialPreviewDialog]`: client `{ teste; trigger?; titulo?; resultado? }` — with `resultado` (`{ valor, onChange, camposAvaliacao? }`) the result fields are controlled by the caller (exam) and a "Concluir" button closes it; without it, a local preview; `[teste-especial-preview-dialog.tsx:TesteEspecialApoio]` is the modal body (YouTube embed, indication, numbered steps, interpretation, result fields preview).
- `[teste-especial-resultado-campos.tsx:TesteEspecialResultadoCampos]`: controlled `{ idBase; camposAvaliacao: readonly string[]; valor: ResultadoTesteValor; onChange }` (`ResultadoTesteValor` = `Record<chave, string | number | boolean | null>`), fields from `camposResultadoDoTeste`: Resultado radio, EVA, Sim/Não radios, number with unit.
- `[escala-eva.tsx:EscalaEva]`: controlled 0–10 radio group `{ id; rotulo?; value: number | null; onChange?; disabled? }`.
- `[teste-especial-form.tsx:TesteEspecialForm]`: client `{ action; defaultValues?; mode }`; steps list (add/remove/move), YouTube preview, one checkbox per `CAMPOS_AVALIACAO` entry (submitted as repeated `camposAvaliacao`), marked from `sugerirCamposAvaliacao` in create mode until touched; ✦ marks suggested ones.
- `[importar-catalogo-button.tsx:ImportarCatalogoButton]`: client `{ destaque? }`; confirm dialog → `importarCatalogoTestesEspeciais`.

## Invariants
- Steps are submitted as repeated `passos` fields, in display order.

## Side Effects
- Form success → toast + `router.push("/biblioteca-testes-especiais")`.

## Verification
- Run: `npm test`; E2E: `e2e/tests/testes-especiais.spec.ts`
