// Prepara os dados do modo demo chamando a rota /api/cron/demo.
// Uso: com o servidor rodando (npm run dev), rode `npm run demo:seed`.
// Para outro endereço: BASE_URL=https://vagas-copilot.vercel.app npm run demo:seed
const baseUrl = process.env.BASE_URL ?? "http://localhost:3000";
const secret = process.env.CRON_SECRET;
if (!secret) {
  console.error("CRON_SECRET não encontrado no .env.local");
  process.exit(1);
}

console.log(`Preparando o demo em ${baseUrl} (a primeira vez chama a IA e pode levar alguns minutos)…`);
const response = await fetch(`${baseUrl}/api/cron/demo`, {
  method: "POST",
  headers: { Authorization: `Bearer ${secret}` },
});
const body = await response.json();
console.log(response.status, body);
process.exit(response.ok ? 0 : 1);
