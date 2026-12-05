"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { movimentoSchema } from "@/lib/validations/movimento";
import { exigirSessao } from "@/lib/sessao";
import { formatarGrauIdeal } from "@/lib/goniometria-ideal";
import { lerCsvMovimentos } from "@/lib/movimentos-csv";
import { ehRegiaoCorpo, ordenarPorRegiao } from "@/lib/regioes-corpo";

const PAGE_SIZE = 10;
const ROUTE = "/biblioteca-goniometria";

export type MovimentoFiltros = { q?: string; regioes?: string[] };

export async function listMovimentos(filters: MovimentoFiltros, page: number) {
  await exigirSessao();
  const regioes = (filters.regioes ?? []).filter(ehRegiaoCorpo);
  const where = {
    ...(filters.q ? { nome: { contains: filters.q, mode: "insensitive" as const } } : {}),
    ...(regioes.length > 0 ? { regiao: { in: regioes } } : {}),
  };

  // Ordem anatômica da região (não alfabética) → ordena em memória; a biblioteca é pequena.
  const [todos, total] = await Promise.all([
    prisma.movimento.findMany({ where }),
    prisma.movimento.count({ where }),
  ]);

  return {
    movimentos: ordenarPorRegiao(todos).slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    page,
  };
}

/** Opções do campo Goniometria no exame (por região, com o grau ideal já formatado). */
export async function listAllMovimentos() {
  await exigirSessao();
  const movimentos = await prisma.movimento.findMany({
    select: {
      id: true,
      nome: true,
      regiao: true,
      grauInicial: true,
      grauIdealMin: true,
      grauIdealMax: true,
    },
  });
  return ordenarPorRegiao(movimentos).map((m) => ({
    id: m.id,
    nome: m.nome,
    regiao: m.regiao,
    grauIdeal: formatarGrauIdeal(m),
  }));
}

function lerFormulario(formData: FormData) {
  return movimentoSchema.safeParse({
    nome: formData.get("nome"),
    regiao: formData.get("regiao"),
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
          // Região só é sobrescrita se o CSV/nome indicou uma.
          ...(registro.regiao ? { regiao: registro.regiao } : {}),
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
