-- Goniometria: movimento ganha região do corpo (mesma lista dos Testes Especiais,
-- REGIOES_CORPO em src/lib/regioes-corpo.ts) para o pré-filtro no exame.
-- Os existentes são classificados pelo nome com as MESMAS regras de
-- `inferirRegiaoPeloNome` (testada); sem correspondência fica NULL (corrigir na tela).
-- Mudou uma regra → mudar nos dois lugares.
ALTER TABLE "Movimento" ADD COLUMN "regiao" TEXT;
CREATE INDEX "Movimento_regiao_idx" ON "Movimento"("regiao");

WITH normalizado AS (
  SELECT id,
         translate(lower(nome),
                   'áàâãäéèêëíìîïóòôõöúùûüç',
                   'aaaaaeeeeiiiiooooouuuuc') AS n
  FROM "Movimento"
)
UPDATE "Movimento" m
SET "regiao" = CASE
  WHEN x.n ~ 'cervical'                           THEN 'Coluna Cervical'
  WHEN x.n ~ 'toracic'                            THEN 'Coluna Torácica'
  WHEN x.n ~ 'lombar'                             THEN 'Coluna Lombar'
  WHEN x.n ~ 'ombro|escapul'                      THEN 'Ombro'
  WHEN x.n ~ 'cotovelo|radioulnar|antebraco'      THEN 'Cotovelo'
  WHEN x.n ~ 'punho|\mmao\M|dedo|polegar|carp'    THEN 'Punho e Mão'
  WHEN x.n ~ 'quadril'                            THEN 'Quadril'
  WHEN x.n ~ 'joelho'                             THEN 'Joelho'
  WHEN x.n ~ 'tornozelo|\mpe\M|halux|tars'        THEN 'Pé e Tornozelo'
  WHEN x.n ~ 'mandibula|\matm\M'                  THEN 'Mandíbula (ATM)'
END
FROM normalizado x
WHERE x.id = m.id;
