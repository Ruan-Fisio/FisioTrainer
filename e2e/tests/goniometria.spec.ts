import { test, expect } from "@playwright/test";
import { nomeUnico } from "../fixtures/nomes";
import { buscar } from "../fixtures/listagem";

test.describe("biblioteca de goniometria", () => {
  test("valida a faixa ideal", async ({ page }) => {
    await page.goto("/biblioteca-goniometria/novo");
    await page.getByLabel("Nome").fill(nomeUnico("Movimento"));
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
    await page.getByLabel("Ideal mínimo (opcional)").fill("30");
    await page.getByLabel("Ideal máximo").fill("45");
    await expect(page.getByText("0° → 30°–45°")).toBeVisible();
    await page.getByRole("button", { name: "Criar movimento" }).click();
    await expect(page.getByText("Movimento criado com sucesso.")).toBeVisible();

    await buscar(page, "q", nome);
    await expect(page.getByRole("cell", { name: "30° – 45°" })).toBeVisible();
    await page.getByRole("link", { name: "Editar" }).click();
    await page.getByLabel("Nome").fill(nomeEditado);
    await page.getByRole("button", { name: "Salvar alterações" }).click();
    await expect(page.getByText("Movimento atualizado com sucesso.")).toBeVisible();

    await buscar(page, "q", nomeEditado);
    await page.getByRole("button", { name: "Excluir" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Excluir" }).click();
    await expect(page.getByText("Movimento excluído com sucesso.")).toBeVisible();
  });
});
