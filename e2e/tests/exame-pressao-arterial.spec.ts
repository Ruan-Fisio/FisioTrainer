import { test, expect } from "@playwright/test";
import { nomeUnico } from "../fixtures/nomes";
import { criarPaciente } from "../fixtures/pacientes";

// Coluna "Pressão arterial": duas caixas, citadas na fórmula como .Sistólica/.Diastólica.
test.describe("coluna Pressão arterial no exame", () => {
  test("preenche, calcula pela fórmula e mostra no detalhe", async ({ page }) => {
    const nomeExame = nomeUnico("Exame Pressão");
    await page.goto("/exames/novo");
    await page.getByLabel("Nome do exame").fill(nomeExame);
    await page.getByPlaceholder("Ex: Membros Superiores").last().fill("SV");
    await page.getByPlaceholder("Ex: Nome do membro").last().fill("PA");
    const tipos = page
      .locator('select[class*="rounded-lg border"]')
      .filter({ has: page.locator('option[value="PRESSAO_ARTERIAL"]') });
    await tipos.last().selectOption("PRESSAO_ARTERIAL");
    await page.getByRole("button", { name: "Adicionar coluna" }).last().click();
    await page.getByPlaceholder("Ex: Nome do membro").last().fill("Diferença");
    await tipos.last().selectOption("CALCULADO");
    await page
      .getByPlaceholder("Ex: {Seção > Peso} / ({Seção > Altura} ^ 2)")
      .last()
      .fill("{SV > PA.Sistólica} - {SV > PA.Diastólica}");
    await page.getByRole("button", { name: "Criar exame" }).click();
    await expect(page.getByText("Exame criado com sucesso.")).toBeVisible();

    const paciente = await criarPaciente(page);
    await page.goto(`/pacientes/${paciente.id}/exames/novo`);
    await page.getByRole("button", { name: "Fisioterapia" }).click();
    await page.getByLabel(/Exame \(Fisioterapia\)/).selectOption({ label: nomeExame });

    const campo = page.getByRole("group", { name: "PA", exact: true });
    await campo.getByLabel("Sistólica").fill("12");
    await campo.getByLabel("Diastólica").fill("8");
    await expect(campo.getByRole("status")).toContainText("mmHg");
    await campo.getByLabel("Sistólica").fill("150");
    await campo.getByLabel("Diastólica").fill("95");
    await expect(campo.getByRole("status")).toHaveCount(0);
    await expect(page.getByText("55", { exact: true }).filter({ visible: true })).toBeVisible();

    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Avaliação registrada com sucesso.")).toBeVisible();
    await page.getByRole("link", { name: new RegExp(nomeExame) }).first().click();
    await expect(page.getByText("150/95")).toBeVisible();
  });
});
