import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/filters/search-input";
import { MovimentosTable } from "@/components/movimentos/movimentos-table";
import { MovimentoCsvImport } from "@/components/movimentos/movimento-csv-import";
import { TableSkeleton } from "@/components/skeletons/table-skeleton";
import { RegiaoFilter } from "@/components/regioes/regiao-filter";
import { parseListParam } from "@/lib/search-params";

type PageProps = {
  searchParams: Promise<{ page?: string; q?: string; regioes?: string }>;
};

export default async function BibliotecaGoniometriaPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const page = Number(params.page ?? "1") || 1;
  const filters = { q: params.q ?? "", regioes: parseListParam(params.regioes) };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Biblioteca de Goniometria</h1>
          <p className="text-sm text-muted-foreground">
            Gerencie os movimentos e seus graus ideais.
          </p>
        </div>
        <div className="flex gap-2">
          <MovimentoCsvImport />
          <Button asChild>
            <Link href="/biblioteca-goniometria/novo">
              <Plus />
              Novo movimento
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex-1">
          <SearchInput defaultValue={filters.q} placeholder="Buscar por nome..." />
        </div>
        <RegiaoFilter selecionadas={filters.regioes} />
      </div>

      <Suspense key={`${page}-${filters.q}-${params.regioes ?? ""}`} fallback={<TableSkeleton />}>
        <MovimentosTable page={page} filters={filters} />
      </Suspense>
    </div>
  );
}
