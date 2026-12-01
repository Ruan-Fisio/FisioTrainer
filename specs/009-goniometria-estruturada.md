# 009 — Biblioteca de Goniometria unificada e grau ideal estruturado
Status: implementado

## Spec
### Problema
"Biblioteca de Movimento > Recovery Em Goniometria" era um grupo de menu com um item só, e o grau ideal era texto livre ("180", "0-30 a 45", "60–75°", "145-0"): ambíguo para quem lê e para o cálculo, que usava só o último número do texto como alvo.

### Critérios de aceite
- **CA1** Um único item de menu **Biblioteca de Goniometria** → `/biblioteca-goniometria` (lista, novo, editar). URLs antigas redirecionam.
- **CA2** O movimento tem **Grau inicial** (padrão 0°), **Ideal mínimo** (opcional) e **Ideal máximo**, numéricos (0–360, inteiros, mínimo < máximo), com prévia "0° → 30°–45°" no formulário.
- **CA3** Listagem mostra colunas Grau inicial e Grau ideal (faixa ou valor) separadas.
- **CA4** Relatório/PDF: Ideal exibido formatado; distância = 0 dentro da faixa, negativa abaixo, positiva acima.
- **CA5** Migration converte os 34 movimentos existentes do texto para a estrutura, sem perda (validada num banco descartável antes e aplicada no espelho com backup).
- **CA6** Importar CSV aceita o formato estruturado e o antigo.

## Tarefas
- [x] T1 Unificar rota/menu + redirects + métricas (CA1)
- [x] T2 `goniometria-ideal.ts` (interpretação, formatação, faixa, schema) + testes (CA2, CA4, CA5)
- [x] T3 Migration com conversão SQL (CA5)
- [x] T4 Form, tabela, actions, CSV (`movimentos-csv.ts` + testes) (CA2, CA3, CA6)
- [x] T5 Cálculo no comparativo/individual + testes (CA4)
- [x] T6 E2E `goniometria.spec.ts` (CA2, CA3) e docs
