import { listTestesEspeciais, type TesteEspecialFiltros } from "@/actions/testes-especiais";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PaginationControls } from "@/components/filters/pagination-controls";
import { TesteEspecialRowActions } from "@/components/testes-especiais/teste-especial-row-actions";
import { ImportarCatalogoButton } from "@/components/testes-especiais/importar-catalogo-button";
import { camposResultadoDoTeste } from "@/lib/testes-especiais";

function CamposBadges({ teste }: { teste: { camposAvaliacao: string[] } }) {
  return (
    <div className="flex flex-wrap gap-1">
      {camposResultadoDoTeste(teste.camposAvaliacao).map((campo) => (
        <Badge key={campo.chave} variant={campo.tipo === "opcoes" ? "outline" : "secondary"}>
          {campo.tipo === "opcoes" ? "Pos./Neg./Inc." : campo.curto}
        </Badge>
      ))}
    </div>
  );
}

export async function TestesEspeciaisTable({
  filters,
  page,
}: {
  filters: TesteEspecialFiltros;
  page: number;
}) {
  const { testes, total, totalPages } = await listTestesEspeciais(filters, page);
  const temFiltro = Boolean(filters.q) || (filters.regioes?.length ?? 0) > 0;

  if (testes.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-12 text-center text-sm text-muted-foreground">
          {temFiltro ? (
            "Nenhum teste encontrado."
          ) : (
            <>
              <p>Nenhum teste cadastrado ainda.</p>
              <ImportarCatalogoButton destaque />
            </>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        {total} teste{total !== 1 ? "s" : ""} encontrado{total !== 1 ? "s" : ""}
      </p>

      {/* Mobile: cards */}
      <div className="flex flex-col gap-3 md:hidden">
        {testes.map((teste) => (
          <Card key={teste.id}>
            <CardContent className="flex flex-col gap-3">
              <div className="min-w-0">
                <p className="font-medium">{teste.nome}</p>
                <p className="text-sm text-muted-foreground">{teste.regiao}</p>
              </div>
              <div className="flex items-center justify-between gap-2">
                <CamposBadges teste={teste} />
                <TesteEspecialRowActions teste={teste} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Desktop: tabela */}
      <Card className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead className="w-[160px]">Região</TableHead>
              <TableHead className="hidden w-[240px] lg:table-cell">Campos na avaliação</TableHead>
              <TableHead className="w-[150px] text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {testes.map((teste) => (
              <TableRow key={teste.id}>
                <TableCell className="font-medium whitespace-normal">
                  {teste.nome}
                  <p className="line-clamp-1 text-xs font-normal text-muted-foreground">
                    {teste.indicacao}
                  </p>
                </TableCell>
                <TableCell>{teste.regiao}</TableCell>
                <TableCell className="hidden lg:table-cell">
                  <CamposBadges teste={teste} />
                </TableCell>
                <TableCell>
                  <TesteEspecialRowActions teste={teste} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <PaginationControls page={page} totalPages={totalPages} />
    </div>
  );
}
