import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { REGIOES_CORPO } from "@/lib/regioes-corpo";

/** Campo "Região" dos formulários das bibliotecas (Goniometria, Testes Especiais). */
export function RegiaoSelect({
  id = "regiao",
  defaultValue,
}: {
  id?: string;
  defaultValue?: string | null;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>Região</Label>
      <NativeSelect id={id} name="regiao" defaultValue={defaultValue ?? ""} required>
        <option value="" disabled>
          Selecione...
        </option>
        {REGIOES_CORPO.map((regiao) => (
          <option key={regiao} value={regiao}>
            {regiao}
          </option>
        ))}
      </NativeSelect>
    </div>
  );
}
