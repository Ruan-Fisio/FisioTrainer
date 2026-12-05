-- Testes Especiais: os campos da avaliação deixam de ser dois booleanos fixos
-- (avaliaDor, avaliaFormigamento) e viram uma lista de chaves de campos
-- pré-definidos (CAMPOS_AVALIACAO em src/lib/testes-especiais.ts).
ALTER TABLE "TesteEspecial" ADD COLUMN "camposAvaliacao" TEXT[] DEFAULT ARRAY[]::TEXT[];

UPDATE "TesteEspecial"
SET "camposAvaliacao" = array_remove(
  ARRAY[
    CASE WHEN "avaliaDor" THEN 'dor' END,
    CASE WHEN "avaliaFormigamento" THEN 'formigamento' END
  ],
  NULL
);

ALTER TABLE "TesteEspecial" DROP COLUMN "avaliaDor", DROP COLUMN "avaliaFormigamento";
