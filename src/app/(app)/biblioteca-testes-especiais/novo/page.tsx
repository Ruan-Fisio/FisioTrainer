import { createTesteEspecial } from "@/actions/testes-especiais";
import { TesteEspecialForm } from "@/components/testes-especiais/teste-especial-form";

export default function NovoTesteEspecialPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Novo teste especial</h1>
        <p className="text-sm text-muted-foreground">
          Cadastre o procedimento, o vídeo de apoio e o que será avaliado.
        </p>
      </div>
      <TesteEspecialForm action={createTesteEspecial} mode="create" />
    </div>
  );
}
