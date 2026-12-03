import { expect, type Page } from "@playwright/test";

// Entra no modo demo pelo botão da landing, como um recrutador faria.
export async function enterDemo(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Ver demo" }).click();
  await expect(page).toHaveURL(/\/vagas/);
  await expect(page.getByText("Modo demo.")).toBeVisible();
}
