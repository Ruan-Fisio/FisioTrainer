# 008 — Construtor de Testes Especiais
Status: em implementação

## Spec
### Problema
Hoje só existe uma biblioteca de referência para exames (Goniometria), com campos fixos no código. Ruan quer cadastrar os testes especiais (ombro, cotovelo, coluna, quadril, joelho, tornozelo…) com imagem, descrição e "para que serve", e na avaliação: escolher a região → o teste → ver imagem/descrição → registrar o resultado (Positivo/Negativo, escala…). Em vez de mais uma biblioteca fixa, um **construtor**: o profissional monta bibliotecas ("como a Goniometria") definindo os campos de cada uma.

### Conceitos
- **Biblioteca** (ex.: "Testes Especiais"): nome, descrição e a lista de **campos**.
- **Campo de cadastro**: o que cada item da lista tem. Tipos: Texto curto, Texto longo, Número (com unidade), Faixa de graus (inicial + mín/máx, igual à Goniometria), Lista de opções, Imagem.
- **Campo de resultado**: o que se preenche na avaliação para cada item escolhido. Tipos: Lista de opções (ex.: Positivo / Negativo / Duvidoso), Escala (mín–máx, ex.: 0–10), Número (com unidade), Grau (°), Texto.
- **Agrupador**: um campo de cadastro do tipo Lista de opções pode ser marcado "agrupar por este campo" (ex.: Região = Ombro, Joelho…). Na avaliação escolhe-se primeiro o grupo e depois só aparecem os itens dele.
- **Item**: um registro da biblioteca (ex.: "Teste de Neer"), com os valores dos campos de cadastro.

### Critérios de aceite
- **CA1** Último item do menu: **Construtor de Testes Especiais** (`/construtor-testes`): lista as bibliotecas (busca, cards no mobile / tabela no desktop), botão "Nova biblioteca".
- **CA2** Na biblioteca, aba **Campos**: adicionar, editar, reordenar (arrastar) e remover campos de cadastro e de resultado; marcar obrigatório; definir opções/unidade/escala; marcar um campo de opções como agrupador (no máximo um).
- **CA3** Na biblioteca, aba **Itens**: CRUD dos itens com formulário gerado a partir dos campos de cadastro (upload de imagem incluso), busca e filtro pelo agrupador; listagem mostra miniatura da imagem.
- **CA4** No editor de exame, novo tipo de coluna **Biblioteca** que escolhe qual biblioteca usar.
- **CA5** Na execução (avaliação/retorno): escolhe grupo → item → aparecem imagem e campos de cadastro (descrição, para que serve…) e os campos de resultado para preencher; pode adicionar vários itens (como na Goniometria).
- **CA6** Detalhe da execução e PDF (individual e comparativo) mostram cada item com nome, grupo, resultados e — no PDF — a imagem do teste; resultados numéricos (escala/número/grau) entram nos gráficos; na comparação, avaliação × retorno lado a lado.
- **CA7** Remover campo: os valores já gravados em itens/execuções são preservados (só deixam de aparecer no formulário). Remover biblioteca usada em algum exame é bloqueado com mensagem.
- **CA8** Botão "Criar a partir do modelo Testes Especiais": já cria a biblioteca com Região (agrupador: Ombro, Cotovelo, Punho/Mão, Coluna, Quadril, Joelho, Tornozelo/Pé), Imagem, Descrição, Para que serve; resultado: Resultado (Positivo/Negativo/Duvidoso) e Escala (0–10).

### Regras de negócio
- **RN1** Valor gravado na execução é JSON `[{ itemId, nome, grupo, resultados: { [campoId]: valor } }]`, com nome/grupo copiados (o item pode mudar ou sumir depois); lido sempre por um parser tolerante em `src/lib/biblioteca-teste.ts`, nunca `JSON.parse` direto.
- **RN2** Valores dos itens validados por zod gerado dos campos (`montarSchemaItem`), no client e no server.
- **RN3** Imagens no R2 com o mesmo fluxo de upload presignado já usado nas execuções.
- **RN4** Models novos entram em `MODULO_LABEL` (auditoria). Coluna nova do exame → `exame-draft.ts` e `exame-merge.ts`.
- **RN5** Goniometria continua como está (não migra para o construtor nesta entrega).

### Fora de escopo
- Converter a Goniometria em biblioteca do construtor.
- Mostrar no portal do paciente (segue a regra atual do portal para exames).
- Fórmulas/cálculos entre campos de biblioteca.

### Dúvida em aberto
- No áudio: "Positivo, negativo, *vital* e escala de *dúvida*" — transcrição incerta. O modelo (CA8) usa Positivo/Negativo/Duvidoso + escala 0–10, e tudo é editável no construtor.

## Plano
### Dados (migration nova, só ADD)
- `BibliotecaTeste` (id, nome único, descricao?, timestamps).
- `BibliotecaTesteCampo` (id, bibliotecaId, nome, escopo `CADASTRO|RESULTADO`, tipo, ordem, obrigatorio, opcoes String[], unidade?, escalaMin?, escalaMax?, agrupador Boolean, excluidoEm? — exclusão lógica para preservar valores).
- `BibliotecaTesteItem` (id, bibliotecaId, nome, valores Json, timestamps; nome único por biblioteca).
- `TipoCampoExame += BIBLIOTECA`; `ExameCampoColuna.bibliotecaId String?` (FK, `onDelete: Restrict`).

### Arquivos principais
| Arquivo | Mudança | Cobre |
|---|---|---|
| `src/lib/biblioteca-teste.ts` (+ test) | tipos, `montarSchemaItem`, parser do valor da execução, linhas p/ relatório, modelo Testes Especiais | RN1, RN2, CA6, CA8 |
| `src/actions/bibliotecas-teste.ts` | CRUD biblioteca/campos/itens, upload, bloqueio de exclusão | CA1–CA3, CA7 |
| `src/app/(app)/construtor-testes/**` | lista, biblioteca (abas Campos/Itens), item novo/editar | CA1–CA3 |
| `src/components/layout/nav-items.ts`, `metricas-rota.ts` | menu + rota | CA1 |
| `exame-form.tsx`, `exame-draft.ts`, `exame-merge.ts`, `validations/exame.ts` | tipo BIBLIOTECA + seletor | CA4, RN4 |
| `exame-execucoes/biblioteca-field.tsx`, `execucao-detalhe.tsx` | preenchimento e visualização | CA5, CA6 |
| `relatorio-comparativo.ts`, `pdf/relatorio-documento.tsx`, `imagens-relatorio.ts` | linhas, gráficos, imagem do teste no PDF | CA6 |

### Testes
- Unit: schema do item por campo/tipo, parser tolerante, linhas do relatório (resultados, comparação, numéricos no gráfico), merge do exame com `bibliotecaId`.
- E2E: criar biblioteca pelo modelo → cadastrar item com imagem → usar num exame → preencher na avaliação → conferir no detalhe.

## Tarefas
- [x] T1 Models + migration + `MODULO_LABEL` (`20261126130000_construtor_testes`, aplicada no espelho)
- [x] T2 `biblioteca-teste.ts` + testes
- [ ] T3 Construtor: lista, campos (drag), modelo pronto
- [ ] T4 Itens: CRUD, formulário dinâmico, upload de imagem
- [ ] T5 Tipo BIBLIOTECA no editor de exame (draft/merge)
- [ ] T6 Preenchimento na execução + detalhe
- [ ] T7 Relatório/PDF (tabela, gráficos, imagem)
- [ ] T8 E2E + docs (`docs/construtor-testes.md` + índice no CLAUDE.md)
