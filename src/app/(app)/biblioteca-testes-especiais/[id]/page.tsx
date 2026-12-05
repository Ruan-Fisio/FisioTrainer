import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { exigirSessao } from "@/lib/sessao";
import { updateTesteEspecial } from "@/actions/testes-especiais";
import { TesteEspecialForm } from "@/components/testes-especiais/teste-especial-form";

export default async function EditarTesteEspecialPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await exigirSessao();
  const { id } = await params;

  const teste = await prisma.testeEspecial.findUnique({
    where: { id },
    select: {
      nome: true,
      regiao: true,
      indicacao: true,
      passos: true,
      interpretacao: true,
      videoUrl: true,
      camposAvaliacao: true,
    },
  });

  if (!teste) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Editar teste especial</h1>
        <p className="text-sm text-muted-foreground">Atualize os dados de {teste.nome}.</p>
      </div>
      <TesteEspecialForm
        action={updateTesteEspecial.bind(null, id)}
        defaultValues={teste}
        mode="edit"
      />
    </div>
  );
}
