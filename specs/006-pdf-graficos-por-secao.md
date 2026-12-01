# 006 — PDF da avaliação: gráficos e imagens junto de cada seção
Status: implementado

## Spec
### Problema
No PDF (individual e comparativo) os gráficos ficavam todos em "Gráficos Consolidados" no fim, e as imagens também no fim: o paciente via a mesma informação duas vezes. Pedido do Ruan (áudios de 25/11/2026 + modelo "Avaliação Física Funcional — Modelo Profissional"): dado e gráfico juntos, gráficos deitados para economizar folha, azul = avaliação e laranja = reavaliação, com as datas.

### Critérios de aceite
- **CA1** Cada seção do PDF mostra a tabela e, logo abaixo, o(s) gráfico(s) dela; não existe mais bloco de gráficos no fim.
- **CA2** Gráficos de barras horizontais, empilhados um abaixo do outro (não lado a lado), com o valor escrito na ponta da barra.
- **CA3** Cor por momento: azul = avaliação, laranja = retorno; a legenda de cada gráfico traz a data. No individual de um Retorno a barra é laranja.
- **CA4** No PDF individual, as imagens (com anotações) aparecem na seção a que pertencem, logo abaixo do gráfico; seção que só tem imagens ganha seu título, que nunca fica sozinho no pé da página.
- **CA5** "Outros anexos" (não-imagem ou imagem ilegível) e imagens de coluna removida continuam no fim.

### Fora de escopo
- Gráficos da tela `/comparar` (web) — continuam como estão.
- Conteúdo extra do modelo do Ruan (conferência técnica, referências bibliográficas): ele pediu para desconsiderar.

## Plano
- `relatorio-imagens.ts`: imagens ganham `secaoId` e `legendaNaSecao`; nova `montarBlocosRelatorio` intercala tabelas e imagens na ordem do exame.
- `relatorio-documento.tsx`: `GraficoBarras` horizontal; corpo montado por blocos; props `series` (rótulo + tipo) e `ordemSecoes` no lugar de `graficos`.
- Rotas `relatorio` e `relatorio-individual` passam as séries com a data (Brasília, `formatarData`).

### Testes
- Unit: `relatorio-imagens.test.ts` (seção/legenda das imagens, blocos na ordem, órfãs, sem ordem) e `relatorio-comparativo.test.ts` (`formatarNumeroGrafico`).
- Visual: PDF de amostra renderizado e conferido (comparativo e individual de Retorno).

## Tarefas
- [x] T1 Imagens por seção + `montarBlocosRelatorio` + testes (CA4, CA5)
- [x] T2 Gráfico horizontal e cores por momento (CA2, CA3)
- [x] T3 Corpo do PDF por seção e rotas (CA1, CA3, CA4)
- [x] T4 Docs (`docs/exames.md`)
