"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormActions } from "@/components/ui/form-actions";
import type { PacienteActionState } from "@/actions/pacientes";
import { dataSemHoraDeYmd, toDateInputValue } from "@/lib/format";
import { formatarIdade, idadeEmAnos } from "@/lib/idade";
import { NASCIMENTO_MINIMO } from "@/lib/validations/paciente";

const initialState: PacienteActionState = {};

export function PacienteForm({
  action,
  defaultValues,
  mode,
  preCadastroId: preCadastroIdProp,
}: {
  action: (
    prevState: PacienteActionState,
    formData: FormData,
  ) => Promise<PacienteActionState>;
  defaultValues?: {
    nome: string;
    sexo: "MASCULINO" | "FEMININO" | null;
    dataNascimento: string | null;
    cpf: string | null;
    email: string | null;
    contato: string | null;
    endereco: string | null;
    historicoClinico: string | null;
    objetivo: string | null;
    doencasPreexistentes: string | null;
    cirurgiasAnteriores: string | null;
    medicamentos: string | null;
    numeroIndicacao: string | null;
    pessoaIndicacao: string | null;
  };
  mode: "create" | "edit";
  /** Pré-cadastro da curadoria sendo efetivado; marcado como aprovado ao criar. */
  preCadastroId?: string;
}) {
  const router = useRouter();
  // Congela o id: após criar, a página re-renderiza e o pré-cadastro (já aprovado) some do server.
  const [preCadastroId] = useState(preCadastroIdProp);
  const [state, formAction] = useActionState(action, initialState);
  const [nascimento, setNascimento] = useState(defaultValues?.dataNascimento ?? "");
  const hoje = toDateInputValue(new Date());
  const nascimentoData = nascimento ? dataSemHoraDeYmd(nascimento) : null;
  const idadeCalculada = nascimentoData ? idadeEmAnos(nascimentoData) : null;

  useEffect(() => {
    if (state.success) {
      toast.success(
        mode === "create"
          ? "Paciente criado com sucesso."
          : "Paciente atualizado com sucesso.",
      );
      router.push(preCadastroId ? "/curadoria" : "/pacientes");
    }
  }, [state.success, mode, router, preCadastroId]);

  return (
    <form action={formAction} className="flex max-w-2xl flex-col gap-6 pb-24">
      {preCadastroId && (
        <input type="hidden" name="preCadastroId" value={preCadastroId} />
      )}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dados pessoais</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="nome">Nome</Label>
            <Input
              id="nome"
              name="nome"
              defaultValue={defaultValues?.nome}
              required
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="sexo">Sexo</Label>
              <NativeSelect
                id="sexo"
                name="sexo"
                defaultValue={defaultValues?.sexo ?? ""}
              >
                <option value="">Não informado</option>
                <option value="MASCULINO">Masculino</option>
                <option value="FEMININO">Feminino</option>
              </NativeSelect>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="dataNascimento">Data de Nascimento</Label>
              <Input
                id="dataNascimento"
                name="dataNascimento"
                type="date"
                min={NASCIMENTO_MINIMO}
                max={hoje}
                value={nascimento}
                onChange={(e) => setNascimento(e.target.value)}
                aria-describedby="idade-calculada"
              />
              <p id="idade-calculada" className="text-xs text-muted-foreground">
                {idadeCalculada != null
                  ? `Idade: ${formatarIdade(idadeCalculada)} (calculada automaticamente)`
                  : "A idade é calculada automaticamente."}
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="cpf">CPF</Label>
              <Input
                id="cpf"
                name="cpf"
                defaultValue={defaultValues?.cpf ?? undefined}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="contato">Contato</Label>
              <Input
                id="contato"
                name="contato"
                defaultValue={defaultValues?.contato ?? undefined}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                name="email"
                type="email"
                defaultValue={defaultValues?.email ?? undefined}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="endereco">Endereço</Label>
              <Input
                id="endereco"
                name="endereco"
                defaultValue={defaultValues?.endereco ?? undefined}
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            CPF, e-mail e endereço são usados para preencher o comprovante
            gerado ao emitir nota fiscal de uma cobrança.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Histórico clínico</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="historicoClinico">Histórico Clínico</Label>
            <Textarea
              id="historicoClinico"
              name="historicoClinico"
              defaultValue={defaultValues?.historicoClinico ?? undefined}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="objetivo">Objetivo</Label>
            <Textarea
              id="objetivo"
              name="objetivo"
              defaultValue={defaultValues?.objetivo ?? undefined}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="doencasPreexistentes">
              Doenças Pré-existentes
            </Label>
            <Textarea
              id="doencasPreexistentes"
              name="doencasPreexistentes"
              defaultValue={defaultValues?.doencasPreexistentes ?? undefined}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="cirurgiasAnteriores">Cirurgias Anteriores</Label>
            <Textarea
              id="cirurgiasAnteriores"
              name="cirurgiasAnteriores"
              defaultValue={defaultValues?.cirurgiasAnteriores ?? undefined}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="medicamentos">Medicamentos</Label>
            <Textarea
              id="medicamentos"
              name="medicamentos"
              defaultValue={defaultValues?.medicamentos ?? undefined}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dados de Indicação</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="pessoaIndicacao">Pessoa que Indicou</Label>
            <Input
              id="pessoaIndicacao"
              name="pessoaIndicacao"
              defaultValue={defaultValues?.pessoaIndicacao ?? undefined}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="numeroIndicacao">Contatos</Label>
            <Input
              id="numeroIndicacao"
              name="numeroIndicacao"
              defaultValue={defaultValues?.numeroIndicacao ?? undefined}
            />
          </div>
        </CardContent>
      </Card>

      {state.error && (
        <p className="text-sm text-destructive">{state.error}</p>
      )}

      <FormActions
        submitLabel={mode === "create" ? "Criar paciente" : "Salvar alterações"}
        onCancel={() =>
          router.push(preCadastroId ? "/curadoria" : "/pacientes")
        }
      />
    </form>
  );
}
