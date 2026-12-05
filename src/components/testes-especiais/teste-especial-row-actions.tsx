"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Pencil, Trash2 } from "lucide-react";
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
import { deleteTesteEspecial } from "@/actions/testes-especiais";
import { TesteEspecialPreviewDialog } from "@/components/testes-especiais/teste-especial-preview-dialog";
import type { TesteEspecialVisao } from "@/lib/testes-especiais";

export function TesteEspecialRowActions({ teste }: { teste: TesteEspecialVisao }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      try {
        await deleteTesteEspecial(teste.id);
        toast.success("Teste excluído com sucesso.");
        setOpen(false);
      } catch {
        toast.error("Não foi possível excluir o teste.");
      }
    });
  }

  return (
    <div className="flex items-center justify-end gap-1">
      <TesteEspecialPreviewDialog teste={teste} />

      <Button variant="outline" size="icon" asChild>
        <Link href={`/biblioteca-testes-especiais/${teste.id}`}>
          <Pencil className="size-4" />
          <span className="sr-only">Editar</span>
        </Link>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="icon">
            <Trash2 className="size-4 text-destructive" />
            <span className="sr-only">Excluir</span>
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir teste</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir <strong>{teste.nome}</strong>? Esta ação não pode ser
              desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isPending}>
              {isPending ? "Excluindo..." : "Excluir"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
