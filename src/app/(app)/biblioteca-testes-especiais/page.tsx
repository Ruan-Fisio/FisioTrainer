import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/filters/search-input";
import { RegiaoFilter } from "@/components/regioes/regiao-filter";
import { TableSkeleton } from "@/components/skeletons/table-skeleton";
import { TestesEspeciaisTable } from "@/components/testes-especiais/testes-especiais-table";
import { ImportarCatalogoButton } from "@/components/testes-especiais/importar-catalogo-button";
import { parseListParam } from "@/lib/search-params";

type PageProps = {
  searchParams: Promise<{ page?: string; q?: string; regioes?: string }>;
};

export default async function BibliotecaTestesEspeciaisPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const page = Number(params.page ?? "1") || 1;
  const filters = { q: params.q ?? "", regioes: parseListParam(params.regioes) };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Biblioteca de Testes Especiais</h1>
          <p className="text-sm text-muted-foreground">
            Testes ortopédicos e neurológicos com procedimento e vídeo de apoio.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ImportarCatalogoButton />
          <Button asChild>
            <Link href="/biblioteca-testes-especiais/novo">
              <Plus />
              Novo teste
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
        <TestesEspeciaisTable filters={filters} page={page} />
      </Suspense>
    </div>
  );
}
