import { test, expect } from "@playwright/test";
import { criarPaciente } from "../fixtures/pacientes";
import { nomeUnico } from "../fixtures/nomes";

test.describe("dashboard", () => {
  test("aba Agenda: chips Hoje/Semana/Mês trocam o período sem erro", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByText("Meus compromissos")).toBeVisible();

    for (const chip of ["Semana", "Mês", "Hoje"]) {
      await page.getByRole("button", { name: chip }).click();
      // Sem agendamentos de teste nesse período, mas a tela não deve quebrar.
      await expect(page.getByText("Meus compromissos")).toBeVisible();
    }
  });

  test("aba Financeiro carrega os KPIs e gráficos sem erro", async ({ page }) => {
    await page.goto("/dashboard");
    await page.getByRole("tab", { name: "Financeiro" }).click();

    await expect(page.getByText("Recebido no mês")).toBeVisible();
    await expect(page.getByText("A receber no mês")).toBeVisible();
    await expect(page.getByText("Em atraso", { exact: true })).toBeVisible();
    await expect(page.getByText("Receita por mês")).toBeVisible();
    await expect(page.getByText("Cobranças em atraso")).toBeVisible();
  });

  test("Em atraso leva à lista e a cobrança abre destacada no financeiro do paciente", async ({
    page,
  }) => {
    const paciente = await criarPaciente(page);
    const planoNome = nomeUnico("Atrasada");

    await page.goto(`/pacientes/${paciente.id}/cobrancas/novo`);
    await page.getByLabel("Plano").fill(planoNome);
    await page.getByLabel("Valor (R$)").fill("80,00");
    await page.getByLabel("Data de Vencimento").fill("2025-01-10");
    await page.getByRole("button", { name: "Registrar cobrança" }).click();
    await expect(page).toHaveURL(/tab=financeiro/);

    await page.goto("/dashboard");
    await page.getByRole("tab", { name: "Financeiro" }).click();

    // Card "Em atraso" rola até "Cobranças em atraso".
    await page.getByRole("link", { name: /^Em atraso:/ }).click();
    const lista = page.locator("#cobrancas-em-atraso");
    await expect(lista).toBeInViewport();

    // Item da lista abre a aba Financeiro do paciente com a cobrança destacada.
    await lista.getByRole("link", { name: new RegExp(planoNome) }).click();
    await expect(page).toHaveURL(new RegExp(`/pacientes/${paciente.id}\\?tab=financeiro`));
    const destacada = page.locator("[data-destacada]");
    await expect(destacada).toContainText(planoNome);
    await expect(destacada).toBeInViewport();
    // O parâmetro sai da URL para não acompanhar a troca de abas.
    await expect(page).not.toHaveURL(/cobranca=/);
  });
});
