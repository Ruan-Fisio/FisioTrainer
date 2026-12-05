-- Remove o Construtor de Testes Especiais (spec 008, abandonada — substituída pela
-- Biblioteca de Testes Especiais, spec 010). Nunca teve tela: as tabelas estavam
-- vazias e nenhuma coluna de exame usava o tipo BIBLIOTECA (conferido antes; backup
-- em backups/). Se alguma coluna usar BIBLIOTECA, o cast abaixo falha e nada muda.

-- Coluna de exame → biblioteca
ALTER TABLE "ExameCampoColuna" DROP CONSTRAINT "ExameCampoColuna_bibliotecaId_fkey";
ALTER TABLE "ExameCampoColuna" DROP COLUMN "bibliotecaId";

-- Tabelas e enums do construtor
DROP TABLE "BibliotecaTesteItem";
DROP TABLE "BibliotecaTesteCampo";
DROP TABLE "BibliotecaTeste";
DROP TYPE "EscopoCampoBiblioteca";
DROP TYPE "TipoCampoBiblioteca";

-- TipoCampoExame sem BIBLIOTECA (Postgres não remove valor de enum: recria o tipo)
ALTER TYPE "TipoCampoExame" RENAME TO "TipoCampoExame_old";
CREATE TYPE "TipoCampoExame" AS ENUM ('NUMERO', 'TEXTO', 'MULTIPLA_ESCOLHA', 'SIM_NAO', 'GONIOMETRIA', 'MEMBRO', 'CALCULADO');
ALTER TABLE "ExameCampoColuna" ALTER COLUMN "tipo" TYPE "TipoCampoExame" USING ("tipo"::text::"TipoCampoExame");
DROP TYPE "TipoCampoExame_old";
