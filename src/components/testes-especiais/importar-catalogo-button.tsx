"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { BookOpenCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { importarCatalogoTestesEspeciais } from "@/actions/testes-especiais";

/** Carrega os testes do manual que ainda não existem (nunca sobrescreve os editados). */
export function ImportarCatalogoButton({ destaque = false }: { destaque?: boolean }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function importar() {
    startTransition(async () => {
      try {
        const { criados = 0 } = await importarCatalogoTestesEspeciais();
        toast.success(
          criados === 0
            ? "Todos os testes do manual já estão na biblioteca."
            : `${criados} teste${criados !== 1 ? "s" : ""} importado${criados !== 1 ? "s" : ""} do manual.`,
        );
        setOpen(false);
      } catch {
        toast.error("Não foi possível importar os testes.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={destaque ? "default" : "outline"}>
          <BookOpenCheck />
          Importar testes do manual
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Importar testes do manual</DialogTitle>
          <DialogDescription>
            Adiciona os 43 testes do Manual Ilustrado de Testes Ortopédicos e Neurológicos (com
            vídeo de cada um). Testes com o mesmo nome que já existem não são alterados.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button onClick={importar} disabled={isPending}>
            {isPending ? "Importando..." : "Importar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
