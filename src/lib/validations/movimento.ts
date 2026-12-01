import { z } from "zod";
import { grauIdealSchema } from "@/lib/goniometria-ideal";

export const movimentoSchema = z
  .object({ nome: z.string().trim().min(2, "Nome deve ter ao menos 2 caracteres") })
  .and(grauIdealSchema);
