import { test, expect } from "@playwright/test";
import { nomeUnico } from "../fixtures/nomes";
import { criarPaciente } from "../fixtures/pacientes";

// Coluna "Dor (EVA 0–10)" avulsa numa seção: mesma escala dos testes especiais.
test.describe("coluna Dor (EVA) no exame", () => {
  test("avaliação, retorno e comparativo com a nota da dor", async ({ page }) => {
    const nomeExame = nomeUnico("Exame Dor EVA");
    await page.goto("/exames/novo");
    await page.getByLabel("Nome do exame").fill(nomeExame);
    await page.getByPlaceholder("Ex: Membros Superiores").last().fill("Dor");
    await page.getByPlaceholder("Ex: Nome do membro").last().fill("Dor lombar");
    await page
      .locator('select[class*="rounded-lg border"]')
      .filter({ has: page.locator('option[value="DOR_EVA"]') })
      .last()
      .selectOption("DOR_EVA");
    await page.getByRole("button", { name: "Criar exame" }).click();
    await expect(page.getByText("Exame criado com sucesso.")).toBeVisible();

    const paciente = await criarPaciente(page);
    await page.goto(`/pacientes/${paciente.id}/exames/novo`);
    await page.getByRole("button", { name: "Fisioterapia" }).click();
    await page.getByLabel(/Exame \(Fisioterapia\)/).selectOption({ label: nomeExame });

    const escala = page.getByRole("radiogroup", { name: "Dor lombar" });
    await escala.getByRole("radio", { name: /^8 — / }).click();
    await expect(escala.getByRole("radio", { name: /^8 — / })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByText("8 — Dor intensa").filter({ visible: true })).toBeVisible();
    // "Limpar" volta para não preenchido.
    await page.getByRole("button", { name: "Limpar" }).filter({ visible: true }).click();
    await expect(escala.getByRole("radio", { name: /^8 — / })).toHaveAttribute("aria-checked", "false");
    await escala.getByRole("radio", { name: /^8 — / }).click();
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Avaliação registrada com sucesso.")).toBeVisible();
    await page.getByRole("link", { name: new RegExp(nomeExame) }).first().click();
    await expect(page.getByText("8 (Dor intensa)")).toBeVisible();
    const urlAvaliacao = page.url();

    await page.getByRole("link", { name: "Novo retorno" }).click();
    await page.getByRole("radiogroup", { name: "Dor lombar" }).getByRole("radio", { name: /^3 — / }).click();
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Retorno registrado com sucesso.")).toBeVisible();

    await page.goto(urlAvaliacao);
    await page.getByRole("link", { name: "Comparar" }).click();
    const linha = page.getByRole("row", { name: /Dor lombar/ });
    await expect(linha).toContainText("8 (Dor intensa)");
    await expect(linha).toContainText("3 (Dor moderada)");
  });
});
