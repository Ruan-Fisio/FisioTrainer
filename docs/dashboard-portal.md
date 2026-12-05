# Dashboard e portal público do paciente

## Dashboard — resumo de compromissos

Aba "Agenda" do dashboard tem **só** o card **"Meus compromissos"** (`agenda-resumo-card.tsx`) — sem KPIs (os cards de contagem "Pacientes/Avaliações/Evoluções" foram removidos dessa aba; `KpiGrid` segue só na aba Financeiro). O card tem 3 chips de contagem (Hoje / Semana / Mês, via `getContagensAgenda`) que também trocam o período da lista; a lista (`getProximosAgendamentos`, do início do dia até o fim do período, exclui só `CANCELADO`) vem em ordem cronológica, agrupada por dia (cabeçalho de dia aparece em Semana/Mês), cada item com pílula de horário (início/fim), nome do paciente, badge de modalidade colorida (`MODALIDADE_COR`: Educação Física = âmbar, Fisioterapia = azul/primary, Avaliação = violeta, Terapia Manual = teal) e profissional. Ações Compareceu/Faltou/Remarcar só em itens `AGENDADO`.

## Dashboard — aba Financeiro (análise financeira)

Aba "Financeiro" do dashboard = `AnaliseFinanceira` (`src/components/dashboard/analise-financeira.tsx`, client, usa **recharts** + o wrapper `src/components/ui/chart.tsx` do shadcn). Dados de `getAnaliseFinanceira()` (`src/actions/dashboard.ts`): uma única query de `Cobranca` (PAGO dos últimos 12 meses ∪ todas PENDENTE) com `planoAtribuicao.plano.tipos`, mapeada para `CobrancaLinha[]` e agregada por `analisarFinanceiro` (puro, testado).

- **Toda a lógica de agregação fica em `src/lib/financeiro.ts`** (puro, sem Prisma) + `financeiro.test.ts`. Bucketing por mês é sempre no fuso de Brasília via `Intl` (`mesReferencia` → "YYYY-MM", `rotuloMes` → "jan/25", `sequenciaMeses`) — nunca `getMonth()`. Ver seção de fuso horário.
- **Categorias de receita** (`CategoriaReceita`, `categoriaReceita(tipos)`): classifica cada cobrança pelos `Plano.tipos` da atribuição — `null`/`[]` (cobrança avulsa, sem plano) → **AVULSO**; 1 tipo → `FISIOTERAPIA`/`EDUCACAO_FISICA`; **≥ 2 tipos → COMBINADO** (não se tenta ratear plano que atende as duas modalidades). Labels/cores em `LABEL_CATEGORIA_RECEITA`/`COR_CATEGORIA_RECEITA` (Fisio = `--chart-1` azul, EF = `--chart-2` âmbar, Combinado = violet, Avulso = muted).
- Seções: KPIs (recebido no mês, a receber no mês, em atraso, ticket médio 12m, recebido 12m) · área "Receita por mês" (12m) · donut "De onde vem o dinheiro" (split do mês) · barra empilhada "Evolução por modalidade" (6m) · "A receber nos próximos meses" (6m, **só cobranças PENDENTE já lançadas e ainda não vencidas**, agrupadas por mês do vencimento — sem projeção de renovação) · rankings "Planos/Pacientes que mais faturam" (recebido 12m) · "Cobranças em atraso".
- Navegação a partir dos atrasos: o KPI **"Em atraso"** é link para a âncora `#cobrancas-em-atraso` (`KpiGrid` aceita `href: "#id"`, rolagem suave via `KpiAncora`). Cada item de "Cobranças em atraso" abre `/pacientes/[id]?tab=financeiro&cobranca=<id>`: `PacienteCobrancasList` recebe `destacarId`, abre o grupo da cobrança mesmo se estiver fechado e envolve o card em `CobrancaDestaque` (rola até ele e tira `cobranca=` da URL via `history.replaceState`, senão o parâmetro acompanharia a troca de abas).
- `getResumoFinanceiro` foi **substituído** por `getAnaliseFinanceira`. `KpiGrid` foi extraído para `src/components/dashboard/kpi-grid.tsx` (aceita `hint` e `tone: "danger"`).

## Dashboard — aba Despesas e receita x despesas

Aba "Despesas" do dashboard (`src/components/despesas/despesas-tab.tsx`): gestão dos gastos da clínica (conta de luz, equipamento comprado etc.), para controle fiscal. KPIs do mês, categorias, contas atrasadas de outros meses e listagem com filtros na URL (`?mes=YYYY-MM&categorias=&status=&q=&page=`). Formulários em `/dashboard/despesas/nova` e `/dashboard/despesas/[id]`.

- **Lógica pura em `src/lib/despesas.ts`** + `despesas.test.ts`; validação em `src/lib/validations/despesa.ts`. Actions (`src/actions/despesas.ts`) exigem sessão.
- **Duas datas**: `data` (compra/vencimento, gravada ao meio-dia de Brasília) define o mês da despesa e é a base da aba Despesas; `pagoEm` define quando o dinheiro saiu e é a base do comparativo. Por isso uma conta de outubro paga em novembro aparece em outubro na aba Despesas e em novembro em "Receita x despesas" — é intencional.
- **Na aba Financeiro** (`receita-despesas.tsx`, dados de `compararReceitaDespesa`): regime de caixa, igual à receita. `Saldo` = recebido − despesas pagas. `Saldo previsto` = saldo + a receber não vencido − pendências com data até o fim do mês, inclusive atrasadas de meses anteriores. Cobranças atrasadas ficam de fora do previsto (podem não entrar), contas atrasadas ficam dentro (ainda precisam sair).

## Compartilhar acesso — portal público do paciente

Botão **"Compartilhar acesso"** no header do paciente (`compartilhar-acesso-dialog.tsx`) gera um link **sem login** onde o paciente vê avaliações, evoluções, treinos, planos e financeiro e agenda pelos planos ativos.

- Model `AcessoCompartilhadoPaciente` (`token @unique`, `ativo`, `expiraEm?`) — link **revogável**. Actions em `src/actions/acessos-compartilhados.ts` (exigem sessão). `resolverPacientePorToken` (`src/lib/acesso-compartilhado.ts`) valida token/ativo/expiração e faz `notFound()`.
- Rota `src/app/compartilhado/paciente/[token]/` (já liberada no `proxy.ts` por `/compartilhado`). `layout.tsx` é o shell público (logo + gradiente de marca). A `page.tsx` reusa `PacienteTabs` (sem `action`) + as actions de leitura já existentes (`getAvaliacoesByPaciente`, `getEvolucoesByPaciente`, `listPlanoAtribuicoesByPaciente`, `getCobrancasByPaciente`, `getConsumoPlanoPaciente`) e a query de treinos ativos.
- Componentes read-only: `src/components/compartilhado/{avaliacoes-publicas,evolucoes-publicas}.tsx`; `PlanoAtribuicoesList` aceita `showActions={false}`; `PacienteCobrancasList` aceita `somenteLeitura` (esconde `CobrancaRowActions`, sem QR PIX); `PacienteAgendamentosTab` aceita `somenteLeitura` (esconde Compareceu/Faltou, mantém o `AgendamentoAssistidoDialog` de auto-agendamento). Treinos reusam `TreinoCompartilhadoView`.
- O auto-agendamento usa o mesmo `AgendamentoAssistidoDialog` + actions (`criarAgendamentoAssistido` etc.) — não leem `auth()`; a escrita é auditada como "Sistema".
- **Diretriz de navegação do portal: lista → detalhe, nunca tudo achatado numa tela só** (o paciente pode ter várias avaliações e vários planos). Aba **Avaliações** lista só nome do exame + data (`AvaliacoesPublicas`); clicar abre `/compartilhado/paciente/[token]/exames/[execucaoId]` com os valores preenchidos — reusa `ExecucaoValores` (`src/components/exame-execucoes/execucao-detalhe.tsx`, extraído do detalhe da clínica em `pacientes/[id]/exames/[execucaoId]/page.tsx`, mesmo componente nos dois lugares). Aba **Financeiro** lista só os planos (um card por atribuição + "Cobranças avulsas" quando houver, via `PlanosFinanceiroPublico`); clicar abre `/compartilhado/paciente/[token]/financeiro/[planoId]` (`planoId` = `planoAtribuicaoId` ou o literal `"avulsas"`) mostrando as cobranças **só daquele plano**, reusando `PacienteCobrancasList` filtrada para 1 atribuição. Aba **Agendamentos** segue a mesma diretriz (ver seção própria "Aba Agendamentos do paciente" mais abaixo), mas com drill-down local (`useState`), não rota — ver Gotcha de query param abaixo. Ao adicionar uma nova aba pública com múltiplos itens por paciente, seguir o mesmo padrão (lista enxuta + detalhe, local ou por rota), não uma tela única com tudo expandido.
- **Gotcha: nunca guardar seleção de item (drill-down) em query param dentro de uma aba do `PacienteTabs`.** `PacienteTabs.onValueChange` preserva todos os query params ao trocar de aba (só mexe em `?tab=`) — bug real: `TreinoCompartilhadoView` (usada tanto standalone em `/compartilhado/treinos/[pacienteId]` quanto embutida na aba **Treinos** do portal) guardava o treino selecionado em `?treino=id` via `router.push`. Isso pisava o `?tab=` (jogava de volta pra aba padrão "Avaliações" ao selecionar um treino) e, pior, o `?treino=` sobrevivia à troca de aba — voltar pra Treinos depois mostrava o treino ainda aberto. Corrigido trocando pra `useState` local: como o Radix `TabsContent` desmonta o painel inativo por padrão (sem `forceMount`), o estado zera sozinho ao trocar de aba e volta pra lista. Standalone (`/compartilhado/treinos/[pacienteId]`, sem abas) também usa `useState` agora — nunca precisou de URL. Regra geral: seleção de item dentro de uma aba usa `useState`; só use rota dedicada (como Financeiro/Avaliações acima) quando o link precisa ser compartilhável/voltar do navegador de fato importa.

### Aba Anexos (paciente envia exames pelo portal)

- Aba **Anexos** do portal (`AnexosLoader` em `compartilhado/paciente/[token]/page.tsx`): o paciente envia exames, laudos e fotos (qualquer tipo até 15 MB, exceto executáveis/scripts) e vê/exclui **só o que ele mesmo enviou** (`PacienteAnexo.origem = PACIENTE`). Os anexos que a clínica coloca no Histórico clínico **não** aparecem no portal. Sem aprovação prévia: o arquivo aparece direto na clínica, com a marca "Enviado pelo paciente".
- As actions públicas (`src/actions/portal-anexos.ts`) recebem o **token** (`.bind(null, token)`) e derivam o paciente dele com `buscarPacienteIdPorToken` (`src/lib/acesso-compartilhado.ts`, sem `notFound()`) — **nunca** aceitar `pacienteId` do client em escrita pública. Link revogado/expirado → "Link inválido ou expirado."
- Mesmo componente e mesma regra dos dois lados: `AnexosPaciente` (`src/components/pacientes/anexos-paciente.tsx`, upload imediato, agrupado por dia) + `src/lib/paciente-anexos.ts` (ticket de upload, registro, exclusão, listagem). Clínica: botão **Histórico clínico** → seção "Exames e anexos" (`src/actions/paciente-anexos.ts`, exige sessão).
- R2: `tmp/pacientes/{id}/…` → `pacientes/{id}/anexos/{uuid}.ext`; limite de 50 anexos por paciente; excluir o paciente não apaga os arquivos (exclusão lógica, ver `docs/ops.md`).

### Desmarcar pelo portal (regra das 2h — só o paciente)

Pelo portal, cada slot preenchido `AGENDADO` tem botão **"Desmarcar"** (`DesmarcarSlotButton` em `paciente-agendamentos-tab.tsx`, só quando `somenteLeitura`). Regra em `src/lib/agendamento-cancelamento.ts` (`pacientePodeDesmarcar`, `HORAS_ANTECEDENCIA_CANCELAMENTO = 2`):

- Só é possível desmarcar **até 2h antes** do início. Fora do prazo o diálogo explica a regra e **não** oferece ação — o agendamento fica `AGENDADO` e a falta é registrada pela clínica no fluxo normal (o "crédito" fica consumido).
- Desmarcar a tempo = `desmarcarAgendamentoPeloPaciente(agendamentoId, pacienteId, justificativa)` seta `status: "CANCELADO"` (+ nota em `observacao`). A vaga do plano no mês reabre sozinha porque `contarAgendamentosNoMes` / `getConsumoPlanoPaciente` ignoram `CANCELADO`, e a janela mês-calendário faz a vaga não usada expirar na virada do mês. O paciente reagenda pelo botão "Agendar" que já existe.
- **Justificativa é obrigatória** (`>= 3` chars) tanto para o paciente desmarcar quanto para a clínica remarcar (ver créditos abaixo).
- O lado da clínica **não** passa pela regra das 2h — cancela/exclui livremente. Mas o wizard **Remarcar** consome crédito (abaixo).

### Créditos de remarcação por plano

`Plano.creditosRemarcacao` (`Int`, campo no cadastro do Plano; **sem** override por atribuição — mas é copiado como snapshot para `PlanoAtribuicao.creditosRemarcacao` no create/update da atribuição, para resiliência). É o **máximo de remarcações por mês-calendário** de um atendimento ligado àquele plano. Contador **separado** do limite mensal de atendimentos (`atribuicao.atendimentos`).

- **Trilha de consumo**: model `CreditoRemarcacao` (`planoAtribuicaoId`, `agendamentoId?`, `origem` = `PACIENTE`|`CLINICA`, `justificativa`, `createdAt`). **1 linha = 1 crédito consumido**. Não há contador mutável nem cron: `contarCreditosRemarcacaoNoMes(atribuicaoId, ref)` (`src/actions/agendamentos.ts`) conta linhas por `createdAt` na janela mês-calendário de Brasília (`inicioDoMes`/`fimDoMes` de `datas-brasilia.ts`). Reset mensal é automático (nova contagem). Helpers puros em `src/lib/remarcacao-creditos.ts` (`creditosDisponiveis`, `semCreditos`).
- **O que debita 1 crédito** (só para agendamento com `planoAtribuicaoId`):
  - paciente desmarca pelo portal (dentro do prazo de 2h) — `origem: PACIENTE`. O ato de desmarcar já debita; reagendar depois **não** debita de novo.
  - clínica remarca pelo wizard **"Remarcar"** (`remarcarAgendamento`, calendário/lista/dashboard) — `origem: CLINICA`.
  - **Não** debitam: cancelar a atribuição do plano (`cancelarPlanoAtribuicao`), reconciliar a grade (`aplicarGradeRecorrente`), agendamento sem plano.
- **Sem saldo**:
  - paciente (dentro do prazo) → **bloqueado** com mensagem genérica ("Não é possível desmarcar por aqui neste momento. Entre em contato com a clínica."), **sem** revelar números; agendamento fica `AGENDADO`.
  - clínica → `remarcarAgendamento` retorna `{ requiresConfirmacao: true }`; o wizard (`RemarcarConteudo`) mostra confirmação inline e reenvia com `forcar: true`, remarcando mesmo assim (o mês fica no vermelho).
- **O paciente NUNCA vê o saldo** (nem na UI nem no payload RSC — a page do portal zera `creditos` antes de passar ao client). O saldo só aparece do lado da clínica: aba "Agendamentos" do paciente (`paciente-agendamentos-tab.tsx`, ramo `!somenteLeitura`) mostra "Remarcações: X de N neste mês" por plano; `getConsumoPlanoPaciente` devolve `creditos: { max, usados, disponiveis }` por atribuição.
- `RemarcarAlvo` (wizard) carrega `planoAtribuicaoId`; `EventoCalendario` também. Auditoria: `CreditoRemarcacao` em `MODULO_LABEL` (`src/lib/audit.ts`).


### Autorização das actions no portal

Toda action exige sessão (`exigirSessao`) ou contexto de portal (`exigirSessaoOuPortal`, `src/lib/sessao.ts`). No portal não há sessão:
- **Loaders da página** (server): chamam a action dentro de `comAcessoPortal(pacienteId, () => ...)`, com o `pacienteId` vindo do token.
- **Chamadas do navegador** (trocar mês, agendar, desmarcar): o portal injeta, via `AcoesPortalProvider` (`src/components/compartilhado/acoes-portal.tsx`), as versões de `src/actions/portal-agendamentos.ts` com `.bind(null, token)` — elas derivam o paciente do token, ignoram o `pacienteId` do client e conferem que o plano informado é dele. Componente compartilhado clínica/portal que chame action nova do navegador → usar `useAcoesAgendamento()` e criar a versão por token.
