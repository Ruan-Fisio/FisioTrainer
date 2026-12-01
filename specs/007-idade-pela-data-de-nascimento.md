# 007 — Idade calculada pela data de nascimento
Status: implementado

## Spec
### Problema
Hoje o paciente tem dois campos independentes, `idade` (número digitado) e `dataNascimento`. A idade digitada não acompanha o tempo, pode contradizer a data de nascimento e é ela que alimenta `{Idade}` nas fórmulas/tabelas de referência dos exames. O pedido: trabalhar **sempre com a data de nascimento** e o sistema calcular a idade sozinho.

### Critérios de aceite
- **CA1** Dado o formulário de paciente (novo, editar, efetivar pré-cadastro), então não existe mais o campo "Idade"; só "Data de Nascimento".
- **CA2** Dado um paciente com data de nascimento, quando abro o detalhe (`/pacientes/[id]`) ou a listagem (`/pacientes`, card e tabela), então vejo a idade em anos completos **calculada na data de hoje** (Brasília), ex. "34 anos · 10/05/1991".
- **CA3** Dado um paciente sem data de nascimento, então a idade aparece como "—" na listagem e não aparece no detalhe; nenhuma tela quebra.
- **CA4** Dado uma avaliação ou retorno **novo**, quando salvo, então a idade do paciente naquele momento (pela data de nascimento) fica **congelada na execução** (`ExameExecucao.idadePaciente`) e é ela que `{Idade}` usa — no formulário, `{Idade}` já mostra essa idade.
- **CA5** Dado um exame já registrado (detalhe, edição, portal `/compartilhado`, comparativo, Comparação Rápida, PDFs individual/comparativo/comparação rápida), então cada execução usa a **sua** idade congelada; editar o exame ou a data de nascimento do paciente depois não muda o resultado.
- **CA6** Dado as execuções que já existem antes da mudança, então os resultados delas **não mudam**: a idade congelada é a idade digitada que elas usavam até hoje (`Paciente.idade`).
- **CA7** Dado um paciente sem data de nascimento, quando uma fórmula usa `{Idade}`, então a mensagem pede a data de nascimento: "Preencha a data de nascimento do paciente para calcular" (hoje: "Preencha Idade para calcular").
- **CA8** Dado o cabeçalho "Dados do paciente" dos PDFs individual/comparativo e da tela `/comparar` (o PDF da Comparação Rápida só traz o nome), então a linha "Idade" é a idade congelada da execução impressa (individual) ou da execução **mais recente** do relatório (comparativo) e some quando não há idade.
- **CA9** Dado uma data de nascimento no futuro ou anterior a 01/01/1900, quando salvo o paciente, então recebo erro de validação (client e server).
- **CA10** Dado um paciente que hoje só tem idade (sem data de nascimento), então após a migração ele tem data de nascimento **01/01/(ano atual − idade)** e continua mostrando a mesma idade.
- **CA11** A coluna `Paciente.idade` deixa de existir no banco.

### Regras de negócio
- **RN1** Idade = anos completos entre a data de nascimento (data pura, UTC) e o **dia** de referência no fuso `America/Sao_Paulo`. Faz aniversário no próprio dia em Brasília.
- **RN2** Nascido em 29/02: em ano não bissexto completa ano em **01/03** (28/02 ainda não completou) — mesmo resultado do `age()` do Postgres.
- **RN3** Referência por contexto: cadastro/detalhe/listagem → hoje; execução → congelada na criação (`data` da execução). Execução sem idade congelada (criada quando o paciente não tinha nascimento) cai para a idade na `data` da execução pela data de nascimento atual — nunca para a idade de hoje.
- **RN4** O nome da variável nas fórmulas continua `{Idade}` — nenhum modelo de exame muda. Coluna do exame chamada "Idade" continua tendo precedência (comportamento atual).
- **RN5** Data de nascimento continua **opcional** no cadastro.
- **RN6** A idade do paciente nunca é gravada no cadastro; a única idade gravada é o retrato da execução (`ExameExecucao.idadePaciente`), escrito só na criação e nunca na edição.

### Fora de escopo
- Coletar data de nascimento no pré-cadastro público (`PreCadastro` não tem o campo).
- Tornar a data de nascimento obrigatória.
- Mudar o nome `{Idade}` ou criar outras variáveis derivadas.

### Decisões (usuário, 26/11/2026)
- Paciente só com idade: inventar a data de nascimento como 01/01 do ano (ano atual − idade).
- Cabeçalho do comparativo/Comparação Rápida: idade da execução mais recente.
- Resultados antigos não podem mudar: congelar a idade na execução.

### Levantamento do impacto (estado atual)
Banco (10 pacientes ativos): 9 com `idade`, 7 com `dataNascimento`, **2 só com idade**, 1 sem nenhum.

| Onde | Uso atual de `idade` |
|---|---|
| `prisma/schema.prisma` (`Paciente.idade Int?`) | coluna armazenada |
| `src/lib/validations/paciente.ts` | `idade: z.coerce.number()…`; `dataNascimento` sem validação de faixa |
| `src/actions/pacientes.ts` | lê/grava `idade`; nascimento com `new Date("YYYY-MM-DD")` |
| `src/components/pacientes/paciente-form.tsx` | input "Idade" |
| `pacientes/novo/page.tsx`, `pacientes/[id]/editar/page.tsx` | defaults com `idade` |
| `pacientes/[id]/page.tsx` | cabeçalho "`{idade} anos`" |
| `pacientes-table.tsx`, `paciente-list-item.tsx` | coluna/linha "Idade" |
| `src/lib/exame-formula.ts` (`DadosPacienteFormula`, `variaveisDoPaciente`) | `{Idade}` vem de `paciente.idade` |
| `src/actions/exame-execucoes.ts` | `getExecucao`, `getComparativo`, `getRelatorioIndividual`, `getComparacaoRapida` passam um único `{sexo, idade}` para todas as execuções |
| `src/lib/comparacao-rapida.ts` (`acrescentarValoresCalculados`) | um `paciente` para todas as execuções |
| `exames/novo`, `[execucaoId]/editar`, `[execucaoId]/retorno` pages | `paciente={{ sexo, idade }}` |
| `execucao-detalhe.tsx` (também no portal) | `execucao.paciente.idade` |
| `src/lib/relatorio-comparativo.ts` (`PacienteInfo`, `montarDadosPaciente`) | linha "Idade" nos PDFs e em `/comparar` |
| `formula-dialog.tsx` | descrição "idade do paciente (anos)" |
| `docs/exames.md` | `{Idade}` = "campo idade do cadastro" |

Sem impacto: contratos e documentos já usam a data de nascimento; seed e E2E não usam `idade`; análise postural por IA não usa idade.

## Plano
### Abordagem
Helper puro `src/lib/idade.ts`: `idadeEmAnos(nascimento, referencia)`, `formatarIdade`, `idadeDaExecucao(congelada, nascimento, dataExecucao)` (RN3). Na criação de avaliação/retorno o server grava `idadePaciente` (e `data` explícita do mesmo instante). Leituras (`getExecucao`, comparativo, relatório, comparação rápida) resolvem a idade de **cada** execução com `idadeDaExecucao`; `acrescentarValoresCalculados` passa a aceitar dados do paciente por execução. `DadosPacienteFormula` continua `{ sexo, idade }`.

### Dados
Uma migration `20261126180000_idade_pela_data_nascimento`:
1. `ALTER TABLE "ExameExecucao" ADD COLUMN "idadePaciente" INTEGER`.
2. Congela com a idade que as fórmulas usavam: `UPDATE ExameExecucao SET idadePaciente = Paciente.idade` (onde não nulo) — CA6.
3. Restantes com nascimento: `date_part('year', age((data AT TIME ZONE 'UTC' AT TIME ZONE 'America/Sao_Paulo')::date, dataNascimento::date))`.
4. Inventa nascimento: `make_date(ano_atual_brasilia − idade, 1, 1)` onde `idade` não nulo e `dataNascimento` nulo — CA10.
5. `ALTER TABLE "Paciente" DROP COLUMN "idade"` — CA11.

Destrutiva (UPDATE em massa + DROP) → `pg_dump` em `backups/` antes de aplicar em qualquer banco; em produção, `prisma migrate status` antes. `MODULO_LABEL`: sem mudança.

### Arquivos
| Arquivo | Mudança | Cobre |
|---|---|---|
| `src/lib/idade.ts` + `idade.test.ts` (novo) | helpers de idade | RN1–RN3 |
| `src/lib/validations/paciente.ts` + teste | remove `idade`; `dataNascimento` `YYYY-MM-DD` válido, ≥ 1900-01-01, ≤ hoje | CA1, CA9 |
| `src/actions/pacientes.ts` | remove `idade`; nascimento como data pura UTC | CA1 |
| `paciente-form.tsx`, `pacientes/novo`, `pacientes/[id]/editar` | remove input/defaults de idade; `max` = hoje | CA1, CA9 |
| `pacientes/[id]/page.tsx`, `pacientes-table.tsx`, `paciente-list-item.tsx` | idade calculada hoje | CA2, CA3 |
| `src/lib/exame-formula.ts` | mensagem de `Idade` faltando | CA7 |
| `src/lib/comparacao-rapida.ts` | paciente por execução (objeto ou função) | CA5 |
| `src/actions/exame-execucoes.ts` | grava `idadePaciente` na criação; resolve idade por execução nas leituras | CA4–CA6, CA8 |
| `exames/novo`, `[execucaoId]/editar`, `[execucaoId]/retorno`, `execucao-detalhe.tsx` | `{Idade}` = idade de hoje (nova) ou congelada (existente) | CA4, CA5 |
| `src/lib/relatorio-comparativo.ts` + rotas/página `/comparar` | `montarDadosPaciente(paciente, idade)` | CA8 |
| `formula-dialog.tsx` | descrição de `{Idade}` | RN4 |
| `prisma/schema.prisma` + migration | `ExameExecucao.idadePaciente`; remove `Paciente.idade` | CA6, CA10, CA11 |

### Testes
- Unit `idade.test.ts`: véspera/dia/dia seguinte do aniversário; 29/02; referência 23h30 e 00h30 de Brasília; congelada × fallback (RN1–RN3).
- Unit `validations/paciente.test.ts`: futura, < 1900, formato inválido, inexistente (31/02), vazio permitido (CA9).
- Unit `comparacao-rapida.test.ts`: idade diferente por execução (CA5).
- Unit `exame-formula.test.ts`: mensagem de `Idade` ausente (CA7).
- Unit `relatorio-comparativo.test.ts`: linha "Idade" (CA8).
- E2E `paciente-idade.spec.ts`: sem campo Idade, idade ao vivo no form, data futura bloqueada, detalhe "N anos" (CA1, CA2, CA9); `{Idade} * 2` = 60 na execução e continua 60 depois de mudar a data de nascimento (CA4, CA5).
- Migration testada num banco descartável com dados: congelamento com idade digitada, fuso (23h30 de 28/02), 29/02, data inventada, DROP.

### Riscos
- Deploy: código e migration juntos (código antigo seleciona `idade`).
- Fuso no aniversário — coberto pelos testes de 23h30/00h30.

### Revisão da spec (26/11/2026)
- Ordem da migration importa: congelar (2) antes de inventar a data (4), senão a execução antiga usaria a data inventada em vez da idade digitada.
- `ExameExecucao.data` tem `@default(now())` e não é editável: a criação passa `data` explícita junto com `idadePaciente` para usar o mesmo instante.
- Portal usa `getExecucao`: a idade resolvida vai pronta do server (o client não recebe lógica de data).

## Tarefas
- [x] T0 Resolver as questões em aberto com o usuário
- [x] T1 `src/lib/idade.ts` + testes (RN1–RN3)
- [x] T2 Validação do nascimento + remover `idade` de zod, actions, form e páginas de cadastro (CA1, CA9)
- [x] T3 Detalhe e listagem com idade calculada (CA2, CA3)
- [x] T4 Schema + migration (`idadePaciente`, backfill, data inventada, DROP) e client regenerado (CA6, CA10, CA11)
- [x] T5 Execuções: grava idade congelada; leituras por execução; `comparacao-rapida.ts`; páginas do form; `execucao-detalhe.tsx`; mensagem (CA4, CA5, CA7)
- [x] T6 Cabeçalho "Dados do paciente" (CA8)
- [x] T7 E2E
- [x] T8 Verificar: `npm test`, `npx tsc --noEmit`, `npx next build`
- [x] T9 Backup + aplicar migration no banco de dev (Neon) — `backups/backup_pre_migrations_idade_construtor_20261126_224458.dump`; ensaiada antes numa cópia restaurada do espelho
- [x] T10 Atualizar `docs/exames.md` e `docs/fuso-horario.md`
