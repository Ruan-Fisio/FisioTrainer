import { test, expect, type Page } from "@playwright/test";
import { nomeUnico } from "../fixtures/nomes";
import { criarPaciente } from "../fixtures/pacientes";

const PLACEHOLDER_FORMULA = "Ex: {Seção > Peso} / ({Seção > Altura} ^ 2)";

function titulosColuna(page: Page) {
  return page.getByPlaceholder("Ex: Nome do membro").filter({ visible: true });
}
function tiposColuna(page: Page) {
  return page
    .locator('select[class*="rounded-lg border"]')
    .filter({ has: page.locator('option[value="NUMERO"]') })
    .filter({ visible: true });
}
function nomeSecao(page: Page) {
  return page.getByPlaceholder("Ex: Membros Superiores").filter({ visible: true }).last();
}

test.describe("fórmula cita a coluna com a seção ({Seção > Coluna})", () => {
  test("duas seções com coluna Valor: o exame é aceito e cada referência pega a sua", async ({
    page,
  }) => {
    const nomeExame = nomeUnico("Exame Secoes");

    await page.goto("/exames/novo");
    await page.getByLabel("Nome do exame").fill(nomeExame);
    await nomeSecao(page).fill("Seção 1");
    await titulosColuna(page).last().fill("Valor");
    await tiposColuna(page).last().selectOption("NUMERO");

    await page.getByRole("button", { name: "Adicionar seção" }).filter({ visible: true }).last().click();
    await nomeSecao(page).fill("Seção 2");
    await titulosColuna(page).last().fill("Valor");
    await tiposColuna(page).last().selectOption("NUMERO");

    await page.getByRole("button", { name: "Adicionar coluna" }).filter({ visible: true }).last().click();
    await titulosColuna(page).last().fill("Diferença");
    await tiposColuna(page).last().selectOption("CALCULADO");

    // O editor oferece as duas colunas, cada uma com a sua seção.
    await page.getByRole("button", { name: "Abrir editor" }).filter({ visible: true }).last().click();
    const modal = page.getByRole("dialog");
    await expect(modal.getByRole("button", { name: "Seção 1 > Valor", exact: true })).toBeVisible();
    await expect(modal.getByRole("button", { name: "Seção 2 > Valor", exact: true })).toBeVisible();
    await modal.getByRole("button", { name: "Cancelar" }).click();

    // Formato antigo (sem seção) avisa já no cadastro.
    const formula = page.getByPlaceholder(PLACEHOLDER_FORMULA).filter({ visible: true }).last();
    await formula.fill("{Valor} * 2");
    await expect(page.getByText(/Referencia "Valor"/).filter({ visible: true })).toBeVisible();

    await formula.fill("{Seção 2 > Valor} - {Seção 1 > Valor}");
    await expect(page.getByText(/Referencia "/).filter({ visible: true })).toHaveCount(0);

    await page.getByRole("button", { name: "Criar exame" }).click();
    await expect(page.getByText("Exame criado com sucesso.")).toBeVisible();

    const paciente = await criarPaciente(page);
    await page.goto(`/pacientes/${paciente.id}/exames/novo`);
    await page.getByRole("button", { name: "Fisioterapia" }).click();
    await page.getByLabel(/Exame \(Fisioterapia\)/).selectOption({ label: nomeExame });

    const numeros = page.locator('input[type="number"]:visible');
    await expect(numeros).toHaveCount(2);
    await numeros.nth(0).fill("3");
    await expect(
      page.getByText("Preencha Valor (Seção 2) para calcular").filter({ visible: true }),
    ).toBeVisible();
    await numeros.nth(1).fill("10");
    await expect(page.getByText("7", { exact: true }).filter({ visible: true })).toBeVisible();

    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Avaliação registrada com sucesso.")).toBeVisible();

    await page.getByRole("link", { name: nomeExame }).click();
    await expect(page.getByText("7", { exact: true }).filter({ visible: true })).toBeVisible();
  });

  test("coluna numérica repetida na mesma seção continua barrada", async ({ page }) => {
    await page.goto("/exames/novo");
    await page.getByLabel("Nome do exame").fill(nomeUnico("Exame Repetido"));
    await nomeSecao(page).fill("Medidas");
    await titulosColuna(page).last().fill("Valor");
    await tiposColuna(page).last().selectOption("NUMERO");
    await page.getByRole("button", { name: "Adicionar coluna" }).filter({ visible: true }).last().click();
    await titulosColuna(page).last().fill("Valor");
    await tiposColuna(page).last().selectOption("NUMERO");

    await page.getByRole("button", { name: "Criar exame" }).click();
    await expect(
      page.getByText(/A seção "Medidas" já tem uma coluna numérica chamada "Valor"/).first(),
    ).toBeVisible();
  });

  test("renomear a seção atualiza a fórmula que a cita", async ({ page }) => {
    await page.goto("/exames/novo");
    await page.getByLabel("Nome do exame").fill(nomeUnico("Exame Renomear Secao"));
    await nomeSecao(page).fill("Dados");
    await titulosColuna(page).last().fill("Peso");
    await tiposColuna(page).last().selectOption("NUMERO");
    await page.getByRole("button", { name: "Adicionar coluna" }).filter({ visible: true }).last().click();
    await titulosColuna(page).last().fill("Dobro");
    await tiposColuna(page).last().selectOption("CALCULADO");
    const formula = page.getByPlaceholder(PLACEHOLDER_FORMULA).filter({ visible: true }).last();
    await formula.fill("{Dados > Peso} * 2");

    await nomeSecao(page).fill("Antropometria");
    await expect(formula).toHaveValue("{Antropometria > Peso} * 2");

    await titulosColuna(page).first().fill("Massa");
    await expect(formula).toHaveValue("{Antropometria > Massa} * 2");
  });
});
