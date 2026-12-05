"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormActions } from "@/components/ui/form-actions";
import { RegiaoSelect } from "@/components/regioes/regiao-select";
import type { MovimentoActionState } from "@/actions/movimentos";
import { formatarGrauIdeal, type GrauIdeal } from "@/lib/goniometria-ideal";

const initialState: MovimentoActionState = {};

export function MovimentoForm({
  action,
  defaultValues,
  mode,
}: {
  action: (
    prevState: MovimentoActionState,
    formData: FormData,
  ) => Promise<MovimentoActionState>;
  defaultValues?: { nome: string; regiao: string | null } & GrauIdeal;
  mode: "create" | "edit";
}) {
  const router = useRouter();
  const [state, formAction] = useActionState(action, initialState);
  const [graus, setGraus] = useState({
    grauInicial: String(defaultValues?.grauInicial ?? 0),
    grauIdealMin: defaultValues?.grauIdealMin?.toString() ?? "",
    grauIdealMax: defaultValues?.grauIdealMax?.toString() ?? "",
  });
  const inteiro = (v: string) => (/^\d+$/.test(v) ? Number(v) : null);
  const inicialNum = inteiro(graus.grauInicial || "0");
  const maxNum = inteiro(graus.grauIdealMax);
  const minNum = graus.grauIdealMin === "" ? null : inteiro(graus.grauIdealMin);
  const previa =
    inicialNum !== null && maxNum !== null && (graus.grauIdealMin === "" || minNum !== null)
      ? formatarGrauIdeal({ grauInicial: inicialNum, grauIdealMin: minNum, grauIdealMax: maxNum })
      : null;

  function campoGrau(
    nome: keyof typeof graus,
    rotulo: string,
    ajuda: string,
    obrigatorio = false,
  ) {
    return (
      <div className="flex flex-col gap-2">
        <Label htmlFor={nome}>{rotulo}</Label>
        <div className="relative">
          <Input
            id={nome}
            name={nome}
            type="number"
            inputMode="numeric"
            min={0}
            max={360}
            step={1}
            value={graus[nome]}
            onChange={(e) => setGraus((g) => ({ ...g, [nome]: e.target.value }))}
            required={obrigatorio}
            aria-describedby={`${nome}-ajuda`}
            className="pr-7"
          />
          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">
            °
          </span>
        </div>
        <p id={`${nome}-ajuda`} className="text-xs text-muted-foreground">
          {ajuda}
        </p>
      </div>
    );
  }

  useEffect(() => {
    if (state.success) {
      toast.success(
        mode === "create"
          ? "Movimento criado com sucesso."
          : "Movimento atualizado com sucesso.",
      );
      router.push("/biblioteca-goniometria");
    }
  }, [state.success, mode, router]);

  return (
    <form action={formAction} className="flex max-w-md flex-col gap-4 pb-24">
      <div className="flex flex-col gap-2">
        <Label htmlFor="nome">Nome</Label>
        <Input
          id="nome"
          name="nome"
          defaultValue={defaultValues?.nome}
          required
        />
      </div>
      <RegiaoSelect defaultValue={defaultValues?.regiao} />
      <fieldset className="flex flex-col gap-4 rounded-lg border p-4">
        <legend className="px-1 text-sm font-medium">Amplitude de movimento</legend>
        {campoGrau("grauInicial", "Grau inicial", "Posição de partida. Normalmente 0°.")}
        <div className="grid gap-4 sm:grid-cols-2">
          {campoGrau("grauIdealMin", "Ideal mínimo (opcional)", "Preencha só se o ideal for uma faixa.")}
          {campoGrau("grauIdealMax", "Ideal máximo", "Grau final esperado.", true)}
        </div>
        <p className="text-sm" aria-live="polite">
          <span className="text-muted-foreground">Grau ideal: </span>
          <span className="font-medium">{previa ?? "—"}</span>
        </p>
      </fieldset>
      {state.error && (
        <p className="text-sm text-destructive">{state.error}</p>
      )}
      <FormActions
        submitLabel={mode === "create" ? "Criar movimento" : "Salvar alterações"}
        onCancel={() => router.push("/biblioteca-goniometria")}
      />
    </form>
  );
}
