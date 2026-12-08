import { test, expect, type Page } from "@playwright/test";
import { formatInTimeZone } from "date-fns-tz";
import { nomeUnico } from "../fixtures/nomes";
import { buscar } from "../fixtures/listagem";

// Idade calculada pela data de nascimento (specs/007-idade-pela-data-de-nascimento.md).
// Nascido em 01/01 de (ano atual − N) tem N anos o ano inteiro.
const anoAtual = Number(formatInTimeZone(new Date(), "America/Sao_Paulo", "yyyy"));
const nascidoHa = (anos: number) => `${anoAtual - anos}-01-01`;

async function criarPacienteComNascimento(page: Page, nascimento: string) {
  const nome = nomeUnico("Paciente Idade");
  await page.goto("/pacientes/novo");
  await page.getByLabel("Nome").fill(nome);
  await page.getByLabel("Data de Nascimento").fill(nascimento);
  await page.getByRole("button", { name: "Criar paciente" }).click();
  await page.waitForURL(/\/pacientes$/);
  await buscar(page, "q", nome);
  const href = await page.getByRole("link", { name: "Editar" }).getAttribute("href");
  return { nome, id: href!.split("/").filter(Boolean)[1] };
}

test.describe("idade pela data de nascimento", () => {
  test("cadastro só pede a data de nascimento e mostra a idade calculada", async ({ page }) => {
    await page.goto("/pacientes/novo");
    await expect(page.getByLabel("Idade", { exact: true })).toHaveCount(0);

    // Refaz o preenchimento até o form hidratar (antes disso o onChange não roda).
    await expect(async () => {
      await page.getByLabel("Data de Nascimento").fill("");
      await page.getByLabel("Data de Nascimento").fill(nascidoHa(30));
      await expect(page.getByText("Idade: 30 anos (calculada automaticamente)")).toBeVisible({
        timeout: 1000,
      });
    }).toPass();

    // Data no futuro: bloqueada pelo `max` do input (validação nativa), não navega.
    await page.getByLabel("Nome").fill(nomeUnico("Paciente Futuro"));
    await page.getByLabel("Data de Nascimento").fill(`${anoAtual + 1}-01-01`);
    await page.getByRole("button", { name: "Criar paciente" }).click();
    await expect(page).toHaveURL(/\/pacientes\/novo/);

    const paciente = await criarPacienteComNascimento(page, nascidoHa(30));
    await page.goto(`/pacientes/${paciente.id}`);
    await expect(page.getByText(/30 anos · 01\/01\//)).toBeVisible();
  });

  test("{Idade} do exame usa a idade congelada na execução", async ({ page }) => {
    const nomeExame = nomeUnico("Exame Idade");
    await page.goto("/exames/novo");
    await page.getByLabel("Nome do exame").fill(nomeExame);
    await page.getByPlaceholder("Ex: Membros Superiores").last().fill("Dados");
    const titulosColuna = page.getByPlaceholder("Ex: Nome do membro");
    const tiposColuna = page.locator('select[class*="rounded-lg border"]').filter({
      has: page.locator('option[value="NUMERO"]'),
    });
    await titulosColuna.last().fill("Peso");
    await tiposColuna.last().selectOption("NUMERO");
    await page.getByRole("button", { name: "Adicionar coluna" }).last().click();
    await titulosColuna.last().fill("Dobro da idade");
    await tiposColuna.last().selectOption("CALCULADO");
    await page.getByPlaceholder("Ex: {Seção > Peso} / ({Seção > Altura} ^ 2)").last().fill("{Idade} * 2");
    await page.getByRole("button", { name: "Criar exame" }).click();
    await expect(page.getByText("Exame criado com sucesso.")).toBeVisible();

    const paciente = await criarPacienteComNascimento(page, nascidoHa(30));

    await page.goto(`/pacientes/${paciente.id}/exames/novo`);
    await page.getByRole("button", { name: "Fisioterapia" }).click();
    await page.getByLabel(/Exame \(Fisioterapia\)/).selectOption({ label: nomeExame });
    await page.locator('input[type="number"]:visible').nth(0).fill("70");
    await expect(page.getByText("60", { exact: true }).filter({ visible: true })).toBeVisible();
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Avaliação registrada com sucesso.")).toBeVisible();

    // Muda a data de nascimento depois: o exame já registrado não muda (idade congelada).
    await page.goto(`/pacientes/${paciente.id}/editar`);
    await page.getByLabel("Data de Nascimento").fill(nascidoHa(40));
    await page.getByRole("button", { name: "Salvar alterações" }).click();
    await expect(page.getByText("Paciente atualizado com sucesso.")).toBeVisible();

    await page.goto(`/pacientes/${paciente.id}`);
    await expect(page.getByText(/40 anos · 01\/01\//)).toBeVisible();
    await page.getByRole("link", { name: nomeExame }).click();
    await expect(page.getByText("60", { exact: true }).filter({ visible: true })).toBeVisible();
    await expect(page.getByText("80", { exact: true }).filter({ visible: true })).toHaveCount(0);
  });
});
