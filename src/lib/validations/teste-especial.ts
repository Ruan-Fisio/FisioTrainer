import { z } from "zod";
import {
  REGIOES_TESTE,
  ehCampoAvaliacao,
  normalizarCamposAvaliacao,
  normalizarVideoUrl,
  youtubeVideoId,
} from "@/lib/testes-especiais";

const MAX_PASSOS = 12;

const textoObrigatorio = (rotulo: string) =>
  z.string({ error: `${rotulo} é obrigatória.` }).trim().min(3, `${rotulo} é obrigatória.`);

export const testeEspecialSchema = z.object({
  nome: z.string().trim().min(2, "Nome deve ter ao menos 2 caracteres"),
  regiao: z.enum(REGIOES_TESTE, { error: "Selecione a região." }),
  indicacao: textoObrigatorio("Indicação"),
  passos: z
    .array(z.string())
    .transform((passos) => passos.map((p) => p.trim()).filter(Boolean))
    .pipe(
      z
        .array(z.string())
        .min(1, "Informe ao menos um passo do procedimento.")
        .max(MAX_PASSOS, `No máximo ${MAX_PASSOS} passos.`),
    ),
  interpretacao: textoObrigatorio("Interpretação"),
  videoUrl: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((v) => v?.trim() ?? "")
    .refine((v) => v === "" || youtubeVideoId(v) !== null, "Informe um link de vídeo do YouTube.")
    .transform((v) => (v === "" ? null : normalizarVideoUrl(v))),
  camposAvaliacao: z
    .array(z.string())
    .refine((chaves) => chaves.every(ehCampoAvaliacao), "Campo de avaliação inválido.")
    .transform(normalizarCamposAvaliacao),
});

export type TesteEspecialInput = z.input<typeof testeEspecialSchema>;
export type TesteEspecialDados = z.output<typeof testeEspecialSchema>;

/** Lê o formulário (passos vêm como vários campos `passos`) e valida. */
export function lerFormularioTesteEspecial(formData: FormData) {
  return testeEspecialSchema.safeParse({
    nome: formData.get("nome"),
    regiao: formData.get("regiao"),
    indicacao: formData.get("indicacao"),
    passos: formData.getAll("passos").map(String),
    interpretacao: formData.get("interpretacao"),
    videoUrl: formData.get("videoUrl"),
    camposAvaliacao: formData.getAll("camposAvaliacao").map(String),
  });
}
