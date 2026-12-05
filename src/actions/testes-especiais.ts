"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { exigirSessao } from "@/lib/sessao";
import { ehRegiaoCorpo, ordenarPorRegiao } from "@/lib/regioes-corpo";
import { catalogoTestesEspeciais } from "@/lib/testes-especiais-catalogo";
import { lerFormularioTesteEspecial } from "@/lib/validations/teste-especial";
import type { TesteEspecialVisao } from "@/lib/testes-especiais";

const PAGE_SIZE = 20;
const ROUTE = "/biblioteca-testes-especiais";
const NOME_DUPLICADO = "Já existe um teste com este nome.";

export type TesteEspecialFiltros = { q?: string; regioes?: string[] };

export async function listTestesEspeciais(filters: TesteEspecialFiltros, page: number) {
  await exigirSessao();
  const regioes = (filters.regioes ?? []).filter(ehRegiaoCorpo);
  const where = {
    ...(filters.q ? { nome: { contains: filters.q, mode: "insensitive" as const } } : {}),
    ...(regioes.length > 0 ? { regiao: { in: regioes } } : {}),
  };

  const [todos, total] = await Promise.all([
    prisma.testeEspecial.findMany({ where }),
    prisma.testeEspecial.count({ where }),
  ]);

  // Ordem anatômica da região e depois nome (em memória: a biblioteca é pequena).
  const ordenados = ordenarPorRegiao(todos);

  return {
    testes: ordenados.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    page,
  };
}

/** Biblioteca inteira, em ordem anatômica — opções do campo Testes Especiais do exame. */
export async function listAllTestesEspeciais(): Promise<TesteEspecialVisao[]> {
  await exigirSessao();
  const todos = await prisma.testeEspecial.findMany({
    select: {
      id: true,
      nome: true,
      regiao: true,
      indicacao: true,
      passos: true,
      interpretacao: true,
      videoUrl: true,
      camposAvaliacao: true,
    },
  });
  return ordenarPorRegiao(todos);
}

export type TesteEspecialActionState = {
  error?: string;
  success?: boolean;
};

export async function createTesteEspecial(
  _prevState: TesteEspecialActionState,
  formData: FormData,
): Promise<TesteEspecialActionState> {
  await exigirSessao();
  const parsed = lerFormularioTesteEspecial(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const existente = await prisma.testeEspecial.findUnique({ where: { nome: parsed.data.nome } });
  if (existente) return { error: NOME_DUPLICADO };

  await prisma.testeEspecial.create({ data: parsed.data });
  revalidatePath(ROUTE);
  return { success: true };
}

export async function updateTesteEspecial(
  id: string,
  _prevState: TesteEspecialActionState,
  formData: FormData,
): Promise<TesteEspecialActionState> {
  await exigirSessao();
  const parsed = lerFormularioTesteEspecial(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const existente = await prisma.testeEspecial.findUnique({ where: { nome: parsed.data.nome } });
  if (existente && existente.id !== id) return { error: NOME_DUPLICADO };

  await prisma.testeEspecial.update({ where: { id }, data: parsed.data });
  revalidatePath(ROUTE);
  return { success: true };
}

export async function deleteTesteEspecial(id: string) {
  await exigirSessao();
  await prisma.testeEspecial.delete({ where: { id } });
  revalidatePath(ROUTE);
}

export type ImportarCatalogoState = { error?: string; criados?: number };

/** Cria os testes do manual que ainda não existem (pelo nome). Nunca sobrescreve. */
export async function importarCatalogoTestesEspeciais(): Promise<ImportarCatalogoState> {
  await exigirSessao();
  const { count } = await prisma.testeEspecial.createMany({
    data: catalogoTestesEspeciais(),
    skipDuplicates: true,
  });
  revalidatePath(ROUTE);
  return { criados: count };
}
