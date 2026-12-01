-- Biblioteca de Goniometria: grau ideal deixa de ser texto livre ("0-30 a 45",
-- "60–75°", "145-0") e vira grau inicial + faixa ideal numérica.
-- Conversão com as MESMAS regras de `interpretarGrauIdealTexto`
-- (src/lib/goniometria-ideal.ts, testada):
--   1 número ("180")              → 0 → n
--   2 números começando em 0      → 0 → segundo          ("0-145")
--   2 números decrescentes        → inicial → final       ("145-0")
--   2 números crescentes          → 0 → faixa             ("60–75°", "5-10")
--   3+ números                    → inicial → faixa       ("0-30 a 45")
--   sem número                    → 0 → 0 (revisar na tela)

ALTER TABLE "Movimento"
  ADD COLUMN "grauInicial" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "grauIdealMin" INTEGER,
  ADD COLUMN "grauIdealMax" INTEGER;

WITH numeros AS (
  SELECT
    m.id,
    ARRAY(
      SELECT round(replace(x[1], ',', '.')::numeric)::int
      FROM regexp_matches(m."grauIdeal", '(\d+(?:[.,]\d+)?)', 'g') WITH ORDINALITY AS r(x, ord)
      ORDER BY ord
    ) AS n
  FROM "Movimento" m
),
convertido AS (
  SELECT
    id,
    CASE
      WHEN cardinality(n) = 0 THEN 0
      WHEN cardinality(n) = 1 THEN 0
      WHEN cardinality(n) = 2 AND n[1] = 0 THEN 0
      WHEN cardinality(n) = 2 AND n[1] > n[2] THEN n[1]
      WHEN cardinality(n) = 2 THEN 0
      ELSE n[1]
    END AS inicial,
    CASE
      WHEN cardinality(n) < 2 THEN NULL
      WHEN cardinality(n) = 2 AND (n[1] = 0 OR n[1] > n[2]) THEN NULL
      WHEN cardinality(n) = 2 THEN n[1]
      WHEN n[2] = n[cardinality(n)] THEN NULL
      ELSE LEAST(n[2], n[cardinality(n)])
    END AS minimo,
    CASE
      WHEN cardinality(n) = 0 THEN 0
      WHEN cardinality(n) = 1 THEN n[1]
      WHEN cardinality(n) = 2 THEN n[2]
      ELSE GREATEST(n[2], n[cardinality(n)])
    END AS maximo
  FROM numeros
)
UPDATE "Movimento" m
SET "grauInicial" = c.inicial, "grauIdealMin" = c.minimo, "grauIdealMax" = c.maximo
FROM convertido c
WHERE c.id = m.id;

ALTER TABLE "Movimento" ALTER COLUMN "grauIdealMax" SET NOT NULL;
ALTER TABLE "Movimento" DROP COLUMN "grauIdeal";
