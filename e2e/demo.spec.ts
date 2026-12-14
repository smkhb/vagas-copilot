import { expect, test, type Page } from "@playwright/test";
import { enterDemo } from "./helpers";

test("recrutador entra no demo, vê vagas com nota e abre o detalhe", async ({ page }) => {
  await enterDemo(page);

  await expect(page.getByRole("heading", { name: "Vagas para você" })).toBeVisible();
  // Cada vaga mostra a nota num quadrado com aria-label "Nota X de 100".
  await expect(page.getByLabel(/^Nota \d+ de 100$/).first()).toBeVisible();

  // A prévia ao lado da lista mostra a vaga de maior nota.
  await page.getByRole("link", { name: "Ver detalhes" }).click();
  await expect(page).toHaveURL(/\/vagas\/[0-9a-f-]{36}$/);
  // O detalhe abre na aba "Pesquisa da vaga"; a carta fica na aba "Carta" ("Carta pronta" quando existe).
  await page.getByRole("tab", { name: /^Carta/ }).click();
  await expect(page.getByText("Carta de apresentação", { exact: true })).toBeVisible();
  // A vaga de maior nota vem com uma carta pronta, gerada pelo seed.
  await expect(page.getByRole("textbox", { name: "Carta" })).not.toBeEmpty();
  // No demo a IA fica desligada: não há botão de gerar carta.
  await expect(page.getByRole("button", { name: /Gerar/ })).toHaveCount(0);
});

// Muda o status pelo seletor do card (o mesmo efeito de arrastar, mas estável no teste)
// e espera a server action responder: a tela muda na hora, o banco só um pouco depois.
async function moveCard(page: Page, href: string, status: string) {
  const card = page.locator("article").filter({ has: page.locator(`a[href="${href}"]`) });
  const saved = page.waitForResponse((r) => r.request().method() === "POST" && r.ok());
  await card.getByRole("combobox").selectOption(status);
  await saved;
}

test("recrutador move um card no kanban e vê o mercado", async ({ page }) => {
  await enterDemo(page);
  await page.getByRole("link", { name: "Candidaturas" }).click();

  const salva = page.getByRole("region", { name: "Salva" });
  const oferta = page.getByRole("region", { name: "Oferta" });
  // Identifica o card pelo link da vaga (o título pode se repetir entre vagas).
  const href = (await salva.locator("article a").first().getAttribute("href"))!;

  await moveCard(page, href, "oferta");
  // Recarrega: a mudança foi salva no banco, não só na tela.
  await page.reload();
  await expect(oferta.locator(`a[href="${href}"]`)).toBeVisible();

  // Devolve o card para onde estava, para não bagunçar o demo.
  await moveCard(page, href, "salva");
  await page.reload();
  await expect(salva.locator(`a[href="${href}"]`)).toBeVisible();

  await page.getByRole("link", { name: "Mercado" }).click();
  await expect(page.getByRole("heading", { name: "Estude primeiro" })).toBeAttached();
});

// §12.7: arquivar tira o card do kanban e de /vagas; "Reabrir" devolve para "Salva".
test("recrutador fecha uma vaga e depois reabre", async ({ page }) => {
  await enterDemo(page);
  await page.getByRole("link", { name: "Candidaturas" }).click();

  const salva = page.getByRole("region", { name: "Salva" });
  const href = (await salva.locator("article a").first().getAttribute("href"))!;
  // Em /vagas, o card da lista escolhe a vaga da prévia: o link termina em v=<id>.
  const listLink = `a[href$="v=${href.split("/").pop()}"]`;

  // Antes de fechar, a vaga precisa estar em /vagas; senão o "some de /vagas" abaixo
  // passaria mesmo sem a feature.
  await page.goto("/vagas");
  await expect(page.locator(listLink)).toBeVisible();
  await page.goto("/candidaturas");

  await moveCard(page, href, "fechada");
  await page.reload();
  // Não está em nenhuma coluna, só na lista de fechadas.
  await expect(page.locator(`article a[href="${href}"]`)).toHaveCount(0);
  await page.getByText(/^Fechadas \(\d+\)$/).click();
  const fechadas = page.getByRole("list", { name: "Fechadas" });
  await expect(fechadas.locator(`a[href="${href}"]`)).toBeVisible();

  // Some também de /vagas.
  await page.goto("/vagas");
  await expect(page.getByRole("heading", { name: "Vagas para você" })).toBeVisible();
  await expect(page.locator(listLink)).toHaveCount(0);
  await expect(page.locator(`a[href="${href}"]`)).toHaveCount(0);

  // Reabre: volta para "Salva" (e o demo fica como estava).
  await page.goto("/candidaturas");
  await page.getByText(/^Fechadas \(\d+\)$/).click();
  const item = page.getByRole("listitem").filter({ has: page.locator(`a[href="${href}"]`) });
  const saved = page.waitForResponse((r) => r.request().method() === "POST" && r.ok());
  await item.getByRole("button", { name: "Reabrir" }).click();
  await saved;
  await page.reload();
  await expect(salva.locator(`a[href="${href}"]`)).toBeVisible();
});
