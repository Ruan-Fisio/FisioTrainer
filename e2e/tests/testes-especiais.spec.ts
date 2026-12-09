import { test, expect } from "@playwright/test";
import { nomeUnico } from "../fixtures/nomes";
import { buscar } from "../fixtures/listagem";

test.describe("biblioteca de testes especiais", () => {
  test("catálogo do manual: filtro por região e modal com vídeo e campos", async ({ page }) => {
    await page.goto("/biblioteca-testes-especiais?regioes=Coluna%20Cervical");
    await expect(page.getByText("6 testes encontrados")).toBeVisible();

    await buscar(page, "q", "Spurling");
    const linha = page.getByRole("row", { name: /Teste de Spurling/ });
    await linha.getByRole("button", { name: "Ver teste" }).click();

    const modal = page.getByRole("dialog");
    await expect(modal.getByRole("heading", { name: "Teste de Spurling" })).toBeVisible();
    await expect(modal.locator("iframe")).toHaveAttribute(
      "src",
      "https://www.youtube-nocookie.com/embed/6UkWAWufp7E?rel=0",
    );
    await expect(modal.getByText("Incline a cabeça do paciente para o lado afetado")).toBeVisible();
    await expect(modal.getByRole("radio", { name: "Positivo" })).toBeVisible();
    await expect(modal.getByRole("radiogroup", { name: "Dor (EVA)" })).toBeVisible();
    await expect(modal.getByRole("radiogroup", { name: "Houve formigamento?" })).toBeVisible();
    await modal.getByRole("radiogroup", { name: "Houve formigamento?" }).getByText("Sim").click();

    await modal.getByRole("radio", { name: /^7 — / }).click();
    await expect(modal.getByText("7 — Dor moderada")).toBeVisible();
  });

  test("teste sem dor nem formigamento só pede o resultado", async ({ page }) => {
    await page.goto("/biblioteca-testes-especiais");
    await buscar(page, "q", "Thomas");
    await page.getByRole("row", { name: /Teste de Thomas/ }).getByRole("button", { name: "Ver teste" }).click();
    const modal = page.getByRole("dialog");
    await expect(modal.getByRole("radio", { name: "Negativo" })).toBeVisible();
    await expect(modal.getByRole("radio", { name: "Inconclusivo" })).toBeVisible();
    await expect(modal.getByRole("radiogroup", { name: "Dor (EVA)" })).toHaveCount(0);
    await expect(modal.getByRole("radiogroup", { name: "Houve formigamento?" })).toHaveCount(0);
  });

  test("recusa vídeo que não é do YouTube", async ({ page }) => {
    await page.goto("/biblioteca-testes-especiais/novo");
    await page.getByLabel("Nome").fill(nomeUnico("Teste"));
    await page.getByLabel("Região").selectOption("Joelho");
    await page.getByLabel("Indicação").fill("Avaliar o joelho.");
    await page.getByLabel("Passo 1").fill("Paciente sentado.");
    await page.getByLabel("Interpretação").fill("Instabilidade sugere lesão.");
    await page.getByLabel("Vídeo do YouTube (opcional)").fill("https://vimeo.com/123");
    await expect(page.getByText("Link não reconhecido como vídeo do YouTube.")).toBeVisible();
    await page.getByRole("button", { name: "Criar teste" }).click();
    await expect(page.getByText("Informe um link de vídeo do YouTube.")).toBeVisible();
  });

  test("cria (campos sugeridos pelo texto), edita e exclui", async ({ page }) => {
    const nome = nomeUnico("Teste");

    await page.goto("/biblioteca-testes-especiais/novo");
    await page.getByLabel("Nome").fill(nome);
    await page.getByLabel("Região").selectOption("Ombro");
    await page.getByLabel("Indicação").fill("Diagnosticar lesão do manguito.");
    await page.getByLabel("Passo 1").fill("Paciente em pé.");
    await page.getByLabel("Passo 2").fill("Aplique resistência à rotação externa.");
    await page.getByLabel("Passo 3").fill("Observe qualquer dor no ombro.");
    await page.getByLabel("Interpretação").fill("Dor ou fraqueza sugere lesão.");


    const dor = page.getByRole("checkbox", { name: "Dor — escala EVA (0 a 10)" });
    const formigamento = page.getByRole("checkbox", { name: "Formigamento" });
    const fraqueza = page.getByRole("checkbox", { name: "Fraqueza" });
    await expect(dor).toBeChecked();
    await expect(fraqueza).toBeChecked();
    await expect(formigamento).not.toBeChecked();
    // A leitura automática pode errar: qualquer campo pré-definido pode ser ajustado.
    await page.getByRole("checkbox", { name: "Medida em centímetros" }).click();

    await page
      .getByLabel("Vídeo do YouTube (opcional)")
      .fill("https://www.youtube.com/watch?v=6UkWAWufp7E&ab_channel=X");
    await expect(page.locator('iframe[title="Prévia do vídeo"]')).toBeVisible();
    await page.getByRole("button", { name: "Criar teste" }).click();
    await expect(page.getByText("Teste criado com sucesso.")).toBeVisible();

    await buscar(page, "q", nome);
    const linha = page.getByRole("row", { name: new RegExp(nome) });
    await expect(linha.getByText("EVA")).toBeVisible();
    await expect(linha.getByText("Fraqueza")).toBeVisible();
    await expect(linha.getByText("Medida (cm)")).toBeVisible();

    await linha.getByRole("button", { name: "Ver teste" }).click();
    const modal = page.getByRole("dialog");
    await expect(modal.getByLabel("Medida (cm)")).toBeVisible();
    // Fecha pelo X: com o vídeo, o foco vai para o player e o Esc fica dentro do iframe.
    await modal.getByRole("button", { name: "Close" }).click();
    await expect(modal).toHaveCount(0);

    await linha.getByRole("link", { name: "Editar" }).click();
    await expect(page.getByLabel("Passo 3")).toHaveValue("Observe qualquer dor no ombro.");
    await expect(page.getByRole("checkbox", { name: "Medida em centímetros" })).toBeChecked();
    await page.getByRole("checkbox", { name: "Dor — escala EVA (0 a 10)" }).click();
    await page.getByRole("checkbox", { name: "Formigamento" }).click();
    await expect(page.getByRole("button", { name: "Aplicar sugestão" })).toBeVisible();
    await page.getByRole("button", { name: "Salvar alterações" }).click();
    await expect(page.getByText("Teste atualizado com sucesso.")).toBeVisible();

    await buscar(page, "q", nome);
    const editada = page.getByRole("row", { name: new RegExp(nome) });
    await expect(editada.getByText("Formigamento")).toBeVisible();
    await expect(editada.getByText("EVA")).toHaveCount(0);

    await editada.getByRole("button", { name: "Excluir" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Excluir" }).click();
    await expect(page.getByText("Teste excluído com sucesso.")).toBeVisible();
  });
});
