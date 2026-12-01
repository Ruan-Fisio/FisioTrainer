// Idade do paciente: nunca digitada, sempre derivada de `Paciente.dataNascimento`.
// Ver specs/007-idade-pela-data-de-nascimento.md e docs/exames.md ({Idade}).
import { toDateInputValue, ymdDataSemHora } from "@/lib/format";

function partesYmd(ymd: string): [number, number, number] {
  const [ano, mes, dia] = ymd.split("-").map(Number);
  return [ano, mes, dia];
}

/**
 * Anos completos entre a data de nascimento (campo de **data pura**, meia-noite UTC) e
 * o **dia** de `referencia` no fuso da clínica — o aniversário vira no próprio dia em
 * Brasília. Nascido em 29/02 completa ano em 01/03 nos anos não bissextos (mesma regra
 * do `age()` do Postgres). Referência antes do nascimento devolve `null`.
 */
export function idadeEmAnos(
  dataNascimento: Date | null | undefined,
  referencia: Date = new Date(),
): number | null {
  if (!dataNascimento) return null;
  const [anoN, mesN, diaN] = partesYmd(ymdDataSemHora(dataNascimento));
  const [anoR, mesR, diaR] = partesYmd(toDateInputValue(referencia));
  const jaFezAniversario = mesR > mesN || (mesR === mesN && diaR >= diaN);
  const idade = anoR - anoN - (jaFezAniversario ? 0 : 1);
  return idade >= 0 ? idade : null;
}

/** "34 anos" / "1 ano"; `null` quando não há idade. */
export function formatarIdade(idade: number | null | undefined): string | null {
  if (idade == null) return null;
  return idade === 1 ? "1 ano" : `${idade} anos`;
}

/**
 * Idade usada por uma execução de exame: a congelada na criação
 * (`ExameExecucao.idadePaciente`) e, se a execução foi criada quando o paciente ainda
 * não tinha data de nascimento, a idade na data da execução — nunca a idade de hoje,
 * para o resultado de um exame antigo não mudar com o tempo.
 */
export function idadeDaExecucao(
  idadeCongelada: number | null | undefined,
  dataNascimento: Date | null | undefined,
  dataExecucao: Date,
): number | null {
  return idadeCongelada ?? idadeEmAnos(dataNascimento, dataExecucao);
}
