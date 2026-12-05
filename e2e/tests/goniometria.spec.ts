import { test, expect } from "@playwright/test";
import { nomeUnico } from "../fixtures/nomes";
import { buscar } from "../fixtures/listagem";
import { criarPaciente } from "../fixtures/pacientes";

test.describe("biblioteca de goniometria", () => {
  test("exige a região", async ({ page }) => {
    await page.goto("/biblioteca-goniometria/novo");
    await page.getByLabel("Nome").fill(nomeUnico("Movimento"));
    await page.getByLabel("Ideal máximo").fill("90");
    await page.getByRole("button", { name: "Criar movimento" }).click();
    // Select nativo com `required`: o navegador barra o envio.
    await expect(page.getByLabel("Região")).toHaveJSProperty("validity.valueMissing", true);
    await expect(page).toHaveURL(/\/novo$/);
  });

  test("valida a faixa ideal", async ({ page }) => {
    await page.goto("/biblioteca-goniometria/novo");
    await page.getByLabel("Nome").fill(nomeUnico("Movimento"));
    await page.getByLabel("Região").selectOption("Ombro");
    await page.getByLabel("Ideal mínimo (opcional)").fill("50");
    await page.getByLabel("Ideal máximo").fill("40");
    await page.getByRole("button", { name: "Criar movimento" }).click();
    await expect(page.getByText("Ideal mínimo deve ser menor que o ideal máximo")).toBeVisible();
  });

  test("cria, edita e exclui um movimento", async ({ page }) => {
    const nome = nomeUnico("Movimento");
    const nomeEditado = `${nome} (editado)`;

    await page.goto("/biblioteca-goniometria/novo");
    await page.getByLabel("Nome").fill(nome);
    await page.getByLabel("Região").selectOption("Quadril");
    await page.getByLabel("Ideal mínimo (opcional)").fill("30");
    await page.getByLabel("Ideal máximo").fill("45");
    await expect(page.getByText("0° → 30°–45°")).toBeVisible();
    await page.getByRole("button", { name: "Criar movimento" }).click();
    await expect(page.getByText("Movimento criado com sucesso.")).toBeVisible();

    await buscar(page, "q", nome);
    await expect(page.getByRole("cell", { name: "30° – 45°" })).toBeVisible();
    await expect(page.getByRole("cell", { name: "Quadril" })).toBeVisible();
    await page.getByRole("link", { name: "Editar" }).click();
    await expect(page.getByLabel("Região")).toHaveValue("Quadril");
    await page.getByLabel("Nome").fill(nomeEditado);
    await page.getByLabel("Região").selectOption("Joelho");
    await page.getByRole("button", { name: "Salvar alterações" }).click();
    await expect(page.getByText("Movimento atualizado com sucesso.")).toBeVisible();

    await buscar(page, "q", nomeEditado);
    await expect(page.getByRole("cell", { name: "Joelho" })).toBeVisible();
    await page.getByRole("button", { name: "Excluir" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Excluir" }).click();
    await expect(page.getByText("Movimento excluído com sucesso.")).toBeVisible();
  });

  test("no exame, o pré-filtro de região mostra só os movimentos da região", async ({ page }) => {
    const sufixo = nomeUnico("");
    const ombro = `Ombro Flexão${sufixo}`;
    const joelho = `Joelho Flexão${sufixo}`;
    for (const [nome, regiao] of [
      [ombro, "Ombro"],
      [joelho, "Joelho"],
    ]) {
      await page.goto("/biblioteca-goniometria/novo");
      await page.getByLabel("Nome").fill(nome);
      await page.getByLabel("Região").selectOption(regiao);
      await page.getByLabel("Ideal máximo").fill("120");
      await page.getByRole("button", { name: "Criar movimento" }).click();
      await expect(page.getByText("Movimento criado com sucesso.")).toBeVisible();
    }

    const nomeExame = nomeUnico("Exame Goniometria");
    await page.goto("/exames/novo");
    await page.getByLabel("Nome do exame").fill(nomeExame);
    await page.getByPlaceholder("Ex: Membros Superiores").last().fill("Amplitude");
    await page.getByPlaceholder("Ex: Nome do membro").last().fill("Movimentos");
    await page
      .locator('select[class*="rounded-lg border"]')
      .filter({ has: page.locator('option[value="GONIOMETRIA"]') })
      .last()
      .selectOption("GONIOMETRIA");
    await page.getByRole("button", { name: "Criar exame" }).click();
    await expect(page.getByText("Exame criado com sucesso.")).toBeVisible();

    const paciente = await criarPaciente(page);
    await page.goto(`/pacientes/${paciente.id}/exames/novo`);
    await page.getByRole("button", { name: "Fisioterapia" }).click();
    await page.getByLabel(/Exame \(Fisioterapia\)/).selectOption({ label: nomeExame });

    await page.getByRole("button", { name: "Adicionar movimento" }).filter({ visible: true }).first().click();
    const regioes = page.getByRole("group", { name: "Filtrar por região" });
    await expect(page.getByRole("option", { name: new RegExp(ombro) })).toBeVisible();
    await expect(page.getByRole("option", { name: new RegExp(joelho) })).toBeVisible();

    await regioes.getByRole("button", { name: "Ombro" }).click();
    await expect(regioes.getByRole("button", { name: "Ombro" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("option", { name: new RegExp(ombro) })).toBeVisible();
    await expect(page.getByRole("option", { name: new RegExp(joelho) })).toHaveCount(0);

    await page.getByRole("option", { name: new RegExp(ombro) }).click();
    await expect(page.getByRole("button", { name: `Remover ${ombro}` }).filter({ visible: true })).toBeVisible();

    // O filtro fica escolhido para o próximo movimento da mesma articulação.
    await page.getByRole("button", { name: "Adicionar movimento" }).filter({ visible: true }).first().click();
    await expect(regioes.getByRole("button", { name: "Ombro" })).toHaveAttribute("aria-pressed", "true");
    await regioes.getByRole("button", { name: "Todas" }).click();
    await expect(page.getByRole("option", { name: new RegExp(joelho) })).toBeVisible();
  });
});
