-- Idade calculada pela data de nascimento (specs/007-idade-pela-data-de-nascimento.md).
-- A ordem importa: congelar a idade das execuções ANTES de inventar datas de nascimento.

-- 1. Idade congelada por execução.
ALTER TABLE "ExameExecucao" ADD COLUMN "idadePaciente" INTEGER;

-- 2. Execuções existentes ficam com a idade digitada que as fórmulas usavam até hoje
--    (os resultados antigos não mudam).
UPDATE "ExameExecucao" e
SET "idadePaciente" = p."idade"
FROM "Paciente" p
WHERE e."pacienteId" = p."id"
  AND p."idade" IS NOT NULL;

-- 3. As demais (paciente sem idade digitada, mas com nascimento): idade na data da
--    execução, em Brasília.
UPDATE "ExameExecucao" e
SET "idadePaciente" = date_part(
    'year',
    age((e."data" AT TIME ZONE 'UTC' AT TIME ZONE 'America/Sao_Paulo')::date, p."dataNascimento"::date)
  )::int
FROM "Paciente" p
WHERE e."pacienteId" = p."id"
  AND e."idadePaciente" IS NULL
  AND p."dataNascimento" IS NOT NULL
  AND (e."data" AT TIME ZONE 'UTC' AT TIME ZONE 'America/Sao_Paulo')::date >= p."dataNascimento"::date;

-- 4. Paciente só com idade: data de nascimento = 01/01 de (ano atual em Brasília − idade)
--    (decisão do usuário; mantém a mesma idade exibida hoje).
UPDATE "Paciente"
SET "dataNascimento" = make_date(
    date_part('year', now() AT TIME ZONE 'America/Sao_Paulo')::int - "idade", 1, 1
  )
WHERE "idade" IS NOT NULL
  AND "idade" BETWEEN 0 AND 130
  AND "dataNascimento" IS NULL;

-- 5. A idade deixa de ser armazenada no cadastro.
ALTER TABLE "Paciente" DROP COLUMN "idade";
