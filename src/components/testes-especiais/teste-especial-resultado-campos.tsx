"use client";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { EscalaEva } from "@/components/testes-especiais/escala-eva";
import { cn } from "@/lib/utils";
import { camposResultadoDoTeste } from "@/lib/testes-especiais";
import type { ResultadoTesteValor } from "@/lib/teste-especial-valor";

export type { ResultadoTesteValor };

export const RESULTADO_VAZIO: ResultadoTesteValor = {};

const opcaoClasse =
  "flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-3 ring-1 ring-foreground/10 has-data-[state=checked]:bg-primary/10 has-data-[state=checked]:ring-primary/40";

/** Sim / Não como par de botões de rádio (alvo de toque grande, funciona no tablet). */
function SimNao({
  id,
  rotulo,
  valor,
  onChange,
}: {
  id: string;
  rotulo: string;
  valor: boolean | null;
  onChange: (valor: boolean) => void;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <span id={`${id}-rotulo`} className="text-sm font-medium">
        {rotulo}
      </span>
      <RadioGroup
        aria-labelledby={`${id}-rotulo`}
        value={valor === null ? "" : valor ? "sim" : "nao"}
        onValueChange={(v) => onChange(v === "sim")}
        className="flex-row gap-2"
      >
        {[
          ["sim", "Sim"],
          ["nao", "Não"],
        ].map(([v, texto]) => (
          <Label key={v} htmlFor={`${id}-${v}`} className={cn(opcaoClasse, "min-w-20")}>
            <RadioGroupItem id={`${id}-${v}`} value={v} />
            {texto}
          </Label>
        ))}
      </RadioGroup>
    </div>
  );
}

/**
 * Campos que a avaliação pede para um teste especial (Resultado + os escolhidos em
 * `camposAvaliacao`), gerados por `camposResultadoDoTeste`. Controlado.
 */
export function TesteEspecialResultadoCampos({
  idBase,
  camposAvaliacao,
  valor,
  onChange,
}: {
  idBase: string;
  camposAvaliacao: readonly string[];
  valor: ResultadoTesteValor;
  onChange: (valor: ResultadoTesteValor) => void;
}) {
  const definir = (chave: string, v: string | number | boolean | null) =>
    onChange({ ...valor, [chave]: v });

  return (
    <div className="flex flex-col gap-4">
      {camposResultadoDoTeste(camposAvaliacao).map((campo) => {
        const id = `${idBase}-${campo.chave}`;
        const atual = valor[campo.chave] ?? null;

        if (campo.tipo === "opcoes") {
          return (
            <div key={campo.chave} className="flex flex-col gap-2">
              <span id={`${id}-rotulo`} className="text-sm font-medium">
                {campo.rotulo}
              </span>
              <RadioGroup
                aria-labelledby={`${id}-rotulo`}
                value={typeof atual === "string" ? atual : ""}
                onValueChange={(v) => definir(campo.chave, v)}
                className="flex-row flex-wrap gap-2"
              >
                {campo.opcoes.map((opcao) => (
                  <Label key={opcao} htmlFor={`${id}-${opcao}`} className={opcaoClasse}>
                    <RadioGroupItem id={`${id}-${opcao}`} value={opcao} />
                    {opcao}
                  </Label>
                ))}
              </RadioGroup>
            </div>
          );
        }
        if (campo.tipo === "eva") {
          return (
            <EscalaEva
              key={campo.chave}
              id={id}
              rotulo={campo.rotulo}
              value={typeof atual === "number" ? atual : null}
              onChange={(v) => definir(campo.chave, v)}
            />
          );
        }
        if (campo.tipo === "numero") {
          return (
            <div key={campo.chave} className="flex flex-col gap-2">
              <Label htmlFor={id}>
                {campo.rotulo} ({campo.unidade})
              </Label>
              <div className="relative max-w-40">
                <Input
                  id={id}
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min={0}
                  value={typeof atual === "number" ? atual : ""}
                  onChange={(e) =>
                    definir(campo.chave, e.target.value === "" ? null : Number(e.target.value))
                  }
                  className="pr-10"
                />
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">
                  {campo.unidade}
                </span>
              </div>
            </div>
          );
        }
        return (
          <SimNao
            key={campo.chave}
            id={id}
            rotulo={campo.rotulo}
            valor={typeof atual === "boolean" ? atual : null}
            onChange={(v) => definir(campo.chave, v)}
          />
        );
      })}
    </div>
  );
}
