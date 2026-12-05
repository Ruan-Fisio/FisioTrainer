-- Biblioteca de Testes Especiais (spec 010). Só ADD: tabela nova, nada existente muda.
-- O catálogo do manual é carregado pelo seed e pelo botão "Importar testes do manual".

CREATE TABLE "TesteEspecial" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "regiao" TEXT NOT NULL,
    "indicacao" TEXT NOT NULL,
    "passos" TEXT[],
    "interpretacao" TEXT NOT NULL,
    "videoUrl" TEXT,
    "avaliaDor" BOOLEAN NOT NULL DEFAULT false,
    "avaliaFormigamento" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TesteEspecial_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TesteEspecial_nome_key" ON "TesteEspecial"("nome");
CREATE INDEX "TesteEspecial_regiao_idx" ON "TesteEspecial"("regiao");
