import { test, expect } from "@playwright/test";
import { nomeUnico } from "../fixtures/nomes";
import { criarPaciente } from "../fixtures/pacientes";

// Usa o Teste de Spurling do catálogo do manual (entra pelo seed): Resultado + EVA + formigamento.
test.describe("testes especiais no exame", () => {
  test("avaliação, retorno com os mesmos testes e comparativo", async ({ page }) => {
    const erros: string[] = [];
    page.on("console", (msg) => {
      // Aviso só de dev do Radix Radio dentro de <form> (dispara um click num useEffect);
      // acontece em qualquer RadioGroup em formulário, sem efeito funcional.
      if (msg.type() === "error" && !msg.text().startsWith("flushSync was called"))
        erros.push(msg.text());
    });
    const nomeExame = nomeUnico("Exame Testes Especiais");
    await page.goto("/exames/novo");
    await page.getByLabel("Nome do exame").fill(nomeExame);
    await page.getByPlaceholder("Ex: Membros Superiores").last().fill("Testes");
    await page.getByPlaceholder("Ex: Nome do membro").last().fill("Coluna cervical");
    await page
      .locator('select[class*="rounded-lg border"]')
      .filter({ has: page.locator('option[value="TESTE_ESPECIAL"]') })
      .last()
      .selectOption("TESTE_ESPECIAL");
    await expect(page.getByText("Identificar o lado (Esquerdo/Direito/Bilateral) de cada teste").filter({ visible: true })).toBeVisible();
    await page.getByRole("button", { name: "Criar exame" }).click();
    await expect(page.getByText("Exame criado com sucesso.")).toBeVisible();

    const paciente = await criarPaciente(page);
    await page.goto(`/pacientes/${paciente.id}/exames/novo`);
    await page.getByRole("button", { name: "Fisioterapia" }).click();
    await page.getByLabel(/Exame \(Fisioterapia\)/).selectOption({ label: nomeExame });

    // Pré-filtro por região, como na Goniometria.
    await page.getByRole("button", { name: "Adicionar teste" }).filter({ visible: true }).first().click();
    const regioes = page.getByRole("group", { name: "Filtrar por região" });
    await regioes.getByRole("button", { name: "Coluna Cervical" }).click();
    await expect(page.getByRole("option", { name: "Teste de Thomas" })).toHaveCount(0);
    await page.getByRole("option", { name: "Teste de Spurling" }).click();

    await expect(page.getByRole("button", { name: "Remover Teste de Spurling" })).toBeVisible();
    // Preenche pelo modal de apoio (vídeo): o resultado já vale para o exame.
    await page.getByRole("button", { name: "Ver teste Teste de Spurling" }).click();
    const modal = page.getByRole("dialog");
    await expect(modal.locator("iframe")).toBeVisible();
    await expect(modal.getByText("O que você marcar aqui já fica preenchido")).toBeVisible();
    await modal.getByRole("radio", { name: "Positivo" }).click();
    await modal.getByRole("radio", { name: /^7 — / }).click();
    await modal.getByRole("button", { name: "Concluir" }).click();
    await expect(modal).toHaveCount(0);
    await expect(page.getByRole("radio", { name: "Positivo" })).toBeChecked();
    await expect(page.getByRole("radio", { name: /^7 — / })).toHaveAttribute("aria-checked", "true");
    // E o card continua editável direto.
    await page.getByRole("radiogroup", { name: "Houve formigamento?" }).getByText("Sim").click();

    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Avaliação registrada com sucesso.")).toBeVisible();
    await page.getByRole("link", { name: new RegExp(nomeExame) }).first().click();
    await expect(page.getByText("Positivo · EVA: 7 (Dor moderada) · Formigamento: Sim")).toBeVisible();
    const urlAvaliacao = page.url();

    // Retorno: mesmo teste, resultado em branco.
    await page.getByRole("link", { name: "Novo retorno" }).click();
    await expect(page.getByRole("button", { name: "Remover Teste de Spurling" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Positivo" })).not.toBeChecked();
    await expect(page.getByRole("radio", { name: "Negativo" })).not.toBeChecked();
    await page.getByRole("radio", { name: "Negativo" }).click();
    await page.getByRole("radio", { name: /^2 — / }).click();
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Retorno registrado com sucesso.")).toBeVisible();

    await page.goto(urlAvaliacao);
    await page.getByRole("link", { name: "Comparar" }).click();
    const resultado = page.getByRole("row", { name: /Teste de Spurling — Resultado/ });
    await expect(resultado).toContainText("Positivo");
    await expect(resultado).toContainText("Negativo");
    // EVA 7 → 2: menos dor = progresso +5.
    const eva = page.getByRole("row", { name: /Teste de Spurling — EVA/ });
    await expect(eva).toContainText("+5");

    // Comparação rápida: gráfico da EVA por teste (dor caindo = "Redução no período").
    await page.goto(urlAvaliacao);
    await page.getByRole("button", { name: "Comparação rápida" }).click();
    const dialogo = page.getByRole("dialog");
    await dialogo.getByText(/^Retorno — /).first().click();
    await dialogo.getByRole("button", { name: "Confirmar" }).click();
    await expect(dialogo.getByText("Teste de Spurling — Dor (EVA)")).toBeVisible();
    await dialogo.getByRole("button", { name: "Confirmar" }).click();
    await expect(dialogo.getByText("Teste de Spurling — Dor (EVA)")).toBeVisible();
    await expect(dialogo.getByText("Redução no período")).toBeVisible();
    // PDF com o gráfico escolhido (chave da série vai na URL).
    const href = await dialogo.getByRole("link", { name: "Baixar PDF" }).getAttribute("href");
    expect(href).toContain("campos=");
    const pdf = await page.request.get(href!);
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()["content-type"]).toContain("application/pdf");
    if (process.env.SHOT_PATH) {
      await page.waitForTimeout(2000);
      await page.screenshot({ path: process.env.SHOT_PATH });
    }
    expect(erros).toEqual([]);
  });
});
