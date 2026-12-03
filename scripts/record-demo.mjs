// Grava o GIF do README: abre o modo demo num navegador, passeia pelas telas
// e converte o vídeo com ffmpeg.
// Uso: com `npm run dev` rodando e o demo já criado (npm run demo:seed):
//   npm run demo:gif
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const OUTPUT = "public/demo.gif";
const size = { width: 1280, height: 800 };

const videoDir = mkdtempSync(join(tmpdir(), "vagas-gif-"));
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: size,
  recordVideo: { dir: videoDir, size },
});
// Esconde o indicador do Next.js em modo dev (o "N" no canto), que não faz parte do app.
await context.addInitScript(() => {
  document.addEventListener("DOMContentLoaded", () => {
    const style = document.createElement("style");
    style.textContent = "nextjs-portal { display: none !important; }";
    document.head.append(style);
  });
});
const page = await context.newPage();
const pause = (ms) => page.waitForTimeout(ms);

// Rola a página devagar, como uma pessoa lendo.
async function scroll(pixels, steps = 10) {
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, pixels / steps);
    await pause(80);
  }
}

try {
  await page.goto(BASE_URL);
  await pause(1500);

  await page.getByRole("button", { name: "Ver demo" }).click();
  await page.waitForURL("**/vagas");
  await page.getByText("Modo demo.").waitFor();
  await pause(1500);
  await scroll(500);
  await pause(1000);

  await page.getByRole("link", { name: "Detalhes e carta" }).first().click();
  await page.getByText("Carta de apresentação", { exact: true }).waitFor();
  await pause(1200);
  await scroll(600);
  await pause(1800);

  await page.getByRole("link", { name: "Candidaturas" }).click();
  await page.getByRole("heading", { name: "Candidaturas" }).waitFor();
  await pause(2000);

  await page.getByRole("link", { name: "Mercado" }).click();
  await page.getByText("3 skills para estudar").waitFor();
  await pause(1500);
  await scroll(500);
  await pause(1500);

  await page
    .getByRole("navigation")
    .getByRole("link", { name: "Perfil" })
    .click();
  await page.waitForURL("**/perfil");
  await pause(1000);
  await scroll(350);
  await pause(2500);
} finally {
  await context.close(); // fecha o contexto para o vídeo ser gravado no disco
  await browser.close();
}

const video = join(
  videoDir,
  readdirSync(videoDir).find((f) => f.endsWith(".webm")),
);
// Duas passadas: a primeira gera uma paleta de cores, a segunda usa a paleta (GIF fica nítido e menor).
const filters = "fps=8,scale=900:-1:flags=lanczos";
const palette = join(videoDir, "palette.png");
execFileSync("ffmpeg", [
  "-y",
  "-loglevel",
  "error",
  "-i",
  video,
  "-vf",
  `${filters},palettegen`,
  palette,
]);
execFileSync("ffmpeg", [
  "-y",
  "-loglevel",
  "error",
  "-i",
  video,
  "-i",
  palette,
  "-lavfi",
  `${filters}[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=5`,
  OUTPUT,
]);
rmSync(videoDir, { recursive: true });
console.log(`GIF salvo em ${OUTPUT}`);
