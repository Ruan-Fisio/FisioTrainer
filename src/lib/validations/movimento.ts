import { z } from "zod";
import { grauIdealSchema } from "@/lib/goniometria-ideal";
import { REGIOES_CORPO } from "@/lib/regioes-corpo";

export const movimentoSchema = z
  .object({
    nome: z.string().trim().min(2, "Nome deve ter ao menos 2 caracteres"),
    regiao: z.enum(REGIOES_CORPO, { error: "Selecione a região." }),
  })
  .and(grauIdealSchema);
