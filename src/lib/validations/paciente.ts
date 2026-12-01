import { z } from "zod";
import { dataSemHoraDeYmd, toDateInputValue } from "@/lib/format";

export const NASCIMENTO_MINIMO = "1900-01-01";

/** Data de nascimento "YYYY-MM-DD": existente, de 01/01/1900 até hoje (Brasília). */
export const dataNascimentoSchema = z
  .string()
  .trim()
  .refine((v) => dataSemHoraDeYmd(v) !== null, "Data de nascimento inválida")
  .refine((v) => v >= NASCIMENTO_MINIMO, "Data de nascimento anterior a 1900")
  .refine(
    (v) => v <= toDateInputValue(new Date()),
    "Data de nascimento não pode ser no futuro",
  );

export const pacienteSchema = z.object({
  nome: z.string().trim().min(2, "Nome deve ter ao menos 2 caracteres"),
  sexo: z.enum(["MASCULINO", "FEMININO"]).optional(),
  dataNascimento: dataNascimentoSchema.optional(),
  cpf: z.string().trim().optional(),
  email: z.string().trim().email("E-mail inválido").optional().or(z.literal("")),
  contato: z.string().trim().optional(),
  endereco: z.string().trim().optional(),
  historicoClinico: z.string().trim().optional(),
  objetivo: z.string().trim().optional(),
  doencasPreexistentes: z.string().trim().optional(),
  cirurgiasAnteriores: z.string().trim().optional(),
  medicamentos: z.string().trim().optional(),
  numeroIndicacao: z.string().trim().optional(),
  pessoaIndicacao: z.string().trim().optional(),
});
