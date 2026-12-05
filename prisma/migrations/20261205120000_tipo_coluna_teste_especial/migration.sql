-- Coluna de exame do tipo Testes Especiais (como a Goniometria): o valor gravado
-- é um JSON com os testes escolhidos e o resultado de cada um.
ALTER TYPE "TipoCampoExame" ADD VALUE 'TESTE_ESPECIAL' AFTER 'GONIOMETRIA';
