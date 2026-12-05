import { MapPin } from "lucide-react";
import { MultiSelectFilter } from "@/components/filters/multi-select-filter";
import { REGIOES_CORPO } from "@/lib/regioes-corpo";

const OPCOES = REGIOES_CORPO.map((regiao) => ({ id: regiao, label: regiao }));

/** Filtro de região das listagens das bibliotecas (`?regioes=` na URL). */
export function RegiaoFilter({ selecionadas }: { selecionadas: string[] }) {
  return (
    <MultiSelectFilter
      paramName="regioes"
      options={OPCOES}
      placeholder="Região"
      icon={<MapPin className="size-4" />}
      defaultValue={selecionadas}
    />
  );
}
