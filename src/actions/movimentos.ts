"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { movimentoSchema } from "@/lib/validations/movimento";
import { exigirSessao } from "@/lib/sessao";
import { formatarGrauIdeal } from "@/lib/goniometria-ideal";
import { lerCsvMovimentos } from "@/lib/movimentos-csv";

const PAGE_SIZE = 10;
const ROUTE = "/biblioteca-goniometria";

export async function listMovimentos(filters: { q?: string }, page: number) {
  await exigirSessao();
  const where = filters.q
    ? { nome: { contains: filters.q, mode: "insensitive" as const } }
    : {};

  const [movimentos, total] = await Promise.all([
    prisma.movimento.findMany({
      where,
      orderBy: { nome: "asc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.movimento.count({ where }),
  ]);

  return {
    movimentos,
    total,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    page,
  };
}

/** Opções do campo Goniometria no exame, com o grau ideal já formatado. */
export async function listAllMovimentos() {
  await exigirSessao();
  const movimentos = await prisma.movimento.findMany({
    orderBy: { nome: "asc" },
    select: { id: true, nome: true, grauInicial: true, grauIdealMin: true, grauIdealMax: true },
  });
  return movimentos.map((m) => ({ id: m.id, nome: m.nome, grauIdeal: formatarGrauIdeal(m) }));
}

function lerFormulario(formData: FormData) {
  return movimentoSchema.safeParse({
    nome: formData.get("nome"),
    grauInicial: formData.get("grauInicial"),
    grauIdealMin: formData.get("grauIdealMin"),
    grauIdealMax: formData.get("grauIdealMax"),
  });
}

export type MovimentoActionState = {
  error?: string;
  success?: boolean;
};

export async function createMovimento(
  _prevState: MovimentoActionState,
  formData: FormData,
): Promise<MovimentoActionState> {
  await exigirSessao();
  const parsed = lerFormulario(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const existing = await prisma.movimento.findUnique({
    where: { nome: parsed.data.nome },
  });

  if (existing) {
    return { error: "Já existe um movimento com este nome." };
  }

  await prisma.movimento.create({ data: parsed.data });

  revalidatePath(ROUTE);
  return { success: true };
}

export async function updateMovimento(
  id: string,
  _prevState: MovimentoActionState,
  formData: FormData,
): Promise<MovimentoActionState> {
  await exigirSessao();
  const parsed = lerFormulario(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const existing = await prisma.movimento.findUnique({
    where: { nome: parsed.data.nome },
  });

  if (existing && existing.id !== id) {
    return { error: "Já existe um movimento com este nome." };
  }

  await prisma.movimento.update({ where: { id }, data: parsed.data });

  revalidatePath(ROUTE);
  return { success: true };
}

export async function deleteMovimento(id: string) {
  await exigirSessao();
  await prisma.movimento.delete({ where: { id } });
  revalidatePath(ROUTE);
}

export type ImportMovimentosState = {
  error?: string;
  success?: boolean;
  imported?: number;
};

export async function importMovimentosCsv(
  _prevState: ImportMovimentosState,
  formData: FormData,
): Promise<ImportMovimentosState> {
  await exigirSessao();
  const file = formData.get("file");

  if (!(file instanceof File) || file.size === 0) {
    return { error: "Selecione um arquivo CSV." };
  }

  const { registros } = lerCsvMovimentos(await file.text());

  if (registros.length === 0) {
    return { error: "Nenhum registro válido encontrado no CSV." };
  }

  await prisma.$transaction(
    registros.map((registro) =>
      prisma.movimento.upsert({
        where: { nome: registro.nome },
        create: registro,
        update: {
          grauInicial: registro.grauInicial,
          grauIdealMin: registro.grauIdealMin,
          grauIdealMax: registro.grauIdealMax,
        },
      }),
    ),
  );

  revalidatePath(ROUTE);
  return { success: true, imported: registros.length };
}
