-- Construtor de Testes Especiais (spec 008): bibliotecas, campos e itens;
-- coluna de exame do tipo BIBLIOTECA. Só ADD — nada é apagado.
-- CreateEnum
CREATE TYPE "EscopoCampoBiblioteca" AS ENUM ('CADASTRO', 'RESULTADO');

-- CreateEnum
CREATE TYPE "TipoCampoBiblioteca" AS ENUM ('TEXTO_CURTO', 'TEXTO_LONGO', 'NUMERO', 'FAIXA_GRAUS', 'OPCOES', 'IMAGEM', 'ESCALA', 'GRAU');

-- AlterEnum
ALTER TYPE "TipoCampoExame" ADD VALUE 'BIBLIOTECA';

-- AlterTable
ALTER TABLE "ExameCampoColuna" ADD COLUMN     "bibliotecaId" TEXT;

-- CreateTable
CREATE TABLE "BibliotecaTeste" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BibliotecaTeste_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BibliotecaTesteCampo" (
    "id" TEXT NOT NULL,
    "bibliotecaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "escopo" "EscopoCampoBiblioteca" NOT NULL,
    "tipo" "TipoCampoBiblioteca" NOT NULL,
    "ordem" INTEGER NOT NULL,
    "obrigatorio" BOOLEAN NOT NULL DEFAULT false,
    "opcoes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "unidade" TEXT,
    "escalaMin" INTEGER,
    "escalaMax" INTEGER,
    "agrupador" BOOLEAN NOT NULL DEFAULT false,
    "excluidoEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BibliotecaTesteCampo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BibliotecaTesteItem" (
    "id" TEXT NOT NULL,
    "bibliotecaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "valores" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BibliotecaTesteItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BibliotecaTeste_nome_key" ON "BibliotecaTeste"("nome");

-- CreateIndex
CREATE INDEX "BibliotecaTesteCampo_bibliotecaId_ordem_idx" ON "BibliotecaTesteCampo"("bibliotecaId", "ordem");

-- CreateIndex
CREATE UNIQUE INDEX "BibliotecaTesteItem_bibliotecaId_nome_key" ON "BibliotecaTesteItem"("bibliotecaId", "nome");

-- AddForeignKey
ALTER TABLE "BibliotecaTesteCampo" ADD CONSTRAINT "BibliotecaTesteCampo_bibliotecaId_fkey" FOREIGN KEY ("bibliotecaId") REFERENCES "BibliotecaTeste"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BibliotecaTesteItem" ADD CONSTRAINT "BibliotecaTesteItem_bibliotecaId_fkey" FOREIGN KEY ("bibliotecaId") REFERENCES "BibliotecaTeste"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExameCampoColuna" ADD CONSTRAINT "ExameCampoColuna_bibliotecaId_fkey" FOREIGN KEY ("bibliotecaId") REFERENCES "BibliotecaTeste"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

