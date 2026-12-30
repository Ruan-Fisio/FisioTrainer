"use client";

import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  avisoPressao,
  partesPressao,
  serializarPressao,
  type PartesPressao,
} from "@/lib/pressao-arterial";

/** Entrada de coluna `PRESSAO_ARTERIAL`: sistólica / diastólica. Ids via `useId`
 * (o form renderiza cada seção em duplicata, mobile + desktop). */
export function PressaoArterialField({
  rotulo,
  value,
  onChange,
  disabled = false,
}: {
  rotulo: string;
  value: string;
  onChange?: (valor: string) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const partes = partesPressao(value);
  const aviso = avisoPressao(value);

  function caixa(chave: keyof PartesPressao, nome: string, exemplo: string) {
    return (
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Label htmlFor={`${id}-${chave}`} className="text-xs text-muted-foreground">
          {nome}
        </Label>
        <Input
          id={`${id}-${chave}`}
          inputMode="numeric"
          autoComplete="off"
          maxLength={3}
          placeholder={exemplo}
          disabled={disabled}
          value={partes[chave]}
          aria-invalid={aviso ? true : undefined}
          aria-describedby={aviso ? `${id}-aviso` : undefined}
          onChange={(e) => onChange?.(serializarPressao({ ...partes, [chave]: e.target.value }))}
        />
      </div>
    );
  }

  return (
    <div role="group" aria-label={rotulo} className="flex flex-col gap-1.5">
      <div className="flex items-end gap-2">
        {caixa("sistolica", "Sistólica", "120")}
        <span aria-hidden className="pb-1.5 text-muted-foreground">
          /
        </span>
        {caixa("diastolica", "Diastólica", "80")}
      </div>
      {aviso && (
        <p id={`${id}-aviso`} role="status" className="text-xs text-destructive">
          {aviso}
        </p>
      )}
    </div>
  );
}
