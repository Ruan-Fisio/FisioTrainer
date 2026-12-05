# 010 — Biblioteca de Testes Especiais
Status: implementado (biblioteca). Uso nos exames: próxima etapa, a definir com o usuário.

## Spec
### Problema
Assim como a Goniometria, o fisioterapeuta precisa de uma biblioteca fixa de testes especiais (ortopédicos/neurológicos), cada um com procedimento definido e vídeo de apoio, e com campos de avaliação que dependem do teste: se o teste fala em dor → escala de dor EVA; se fala em formigamento → "Houve formigamento?". Fonte: *Manual Ilustrado de Testes Ortopédicos e Neurológicos* (43 testes, cada um com link do YouTube).

### Critérios de aceite
- **CA1** Menu **Biblioteca de Testes Especiais** (`/biblioteca-testes-especiais`): lista com busca por nome, filtro por região e paginação; cards no mobile, tabela no desktop.
- **CA2** Botão de cada teste abre um modal com o vídeo do YouTube embutido, indicação, passos, interpretação e prévia dos campos da avaliação.
- **CA3** Cadastro/edição/exclusão: nome, região, indicação, passos (adicionar, remover, reordenar), interpretação, link do YouTube (opcional, com prévia) e os campos da avaliação.
- **CA4** Campos da avaliação: Resultado (Positivo/Negativo) sempre; Dor (EVA 0–10) se o teste fala em dor; "Houve formigamento?" se fala em formigamento. No cadastro novo vêm marcados pelo texto. (Generalizado pelo CA6.)
- **CA5** Os 43 testes do manual entram pelo seed e por um botão "Importar testes do manual", sem sobrescrever os existentes.
- **CA6** (revisão 04/12) Campos da avaliação editáveis dentre opções pré-definidas (EVA, formigamento, dormência, fraqueza, instabilidade, estalido, apreensão, limitação, assimetria, tontura, medida em cm), para corrigir quando a leitura automática errar. Substitui os dois booleanos por `camposAvaliacao String[]`.
- **CA7** (revisão 04/12) Goniometria ganha região (mesma lista); filtro por região nas duas listagens; no exame, o seletor de movimento tem pré-filtro por região (pílulas) e a lista agrupada. Testes Especiais usarão o mesmo pré-filtro quando entrarem no exame.
- **CA8** (revisão 04/12) Spec 008 (Construtor) abandonada: tabelas, enums, valor `BIBLIOTECA` e código removidos.

### Regras de negócio
- **RN1** Detecção de dor por palavra inteira ("dorsal", "dorsiflexão", "dormência" não contam).
- **RN2** Vídeo só do YouTube; gravado normalizado (`watch?v=ID`).
- **RN3** Região é uma de `REGIOES_CORPO` (`src/lib/regioes-corpo.ts`, compartilhada com a Goniometria), validada no zod (client e server).

### Fora de escopo
- Uso nos exames (tipo de campo, preenchimento, PDF) — o usuário vai explicar depois.
- Imagens do manual (só o vídeo).

## Plano
### Dados
Model `TesteEspecial` (migration `20261204120000_testes_especiais`, só CREATE) + `MODULO_LABEL`.
### Arquivos
| Arquivo | Mudança | Cobre |
|---|---|---|
| `src/lib/testes-especiais.ts` (+ test) | regiões, detecção, campos de resultado, YouTube | CA4, RN1, RN2 |
| `src/lib/validations/teste-especial.ts` | zod do formulário | CA3, RN2, RN3 |
| `src/lib/testes-especiais-catalogo.ts` | 43 testes do manual | CA5 |
| `src/actions/testes-especiais.ts` | list/create/update/delete/importar | CA1, CA3, CA5 |
| `src/components/testes-especiais/*` | tabela, form, modal, EVA, importar | CA1–CA5 |
| `src/app/(app)/biblioteca-testes-especiais/**` | rotas | CA1, CA3 |
### Testes
- Unit: `src/lib/testes-especiais.test.ts` (detecção, campos, EVA, YouTube, zod, catálogo).
- E2E: `e2e/tests/testes-especiais.spec.ts` (filtro + modal, teste sem dor, vídeo inválido, CRUD com sugestão).

## Tarefas
- [x] T1 Model + migration + `MODULO_LABEL`
- [x] T2 Lógica pura + validação + catálogo + testes unitários
- [x] T3 Actions + telas + modal + menu + métricas
- [x] T4 Seed + E2E
- [x] T5 Verificar: `npm test`, `npx tsc --noEmit`, `npx next build`
- [x] T6 `docs/biblioteca-testes-especiais.md` + índice no CLAUDE.md
- [x] T7 Campos de avaliação pré-definidos editáveis (`CAMPOS_AVALIACAO`, migration `20261204140000`) (CA6)
- [x] T8 Região na Goniometria + filtro + pré-filtro no exame (migration `20261204150000`, `regioes-corpo.ts`) (CA7)
- [x] T9 Remover spec 008 (migration `20261204130000`, backup antes) (CA8)
