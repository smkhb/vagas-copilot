// Empresas acompanhadas no Greenhouse.
// - token: o nome da empresa na URL do board (boards.greenhouse.io/{token})
// - international: true = empresa de fora que contrata no Brasil.
//   Para essas, só guardamos vagas com local no Brasil / LATAM / remoto Américas.
//   Para as brasileiras, guardamos todas as vagas.
//
// Lista conferida em 2026-12 (todos os tokens responderam 200).
// Para adicionar uma empresa: abra https://boards-api.greenhouse.io/v1/boards/{token}/jobs
// e confira se responde com vagas.

export type GreenhouseCompany = {
  token: string;
  name: string;
  international: boolean;
};

export const GREENHOUSE_COMPANIES: GreenhouseCompany[] = [
  // Brasileiras
  { token: "ebanx", name: "EBANX", international: false },
  { token: "gympass", name: "Wellhub (Gympass)", international: false },
  { token: "inter", name: "Banco Inter", international: false },
  { token: "jusbrasil", name: "Jusbrasil", international: false },
  { token: "nubank", name: "Nubank", international: false },
  { token: "quintoandar", name: "QuintoAndar", international: false },
  { token: "stone", name: "Stone", international: false },
  { token: "vtex", name: "VTEX", international: false },
  { token: "wildlifestudios", name: "Wildlife Studios", international: false },

  // Internacionais que contratam no Brasil
  { token: "canonical", name: "Canonical", international: true },
  { token: "datadog", name: "Datadog", international: true },
  { token: "elastic", name: "Elastic", international: true },
  { token: "gitlab", name: "GitLab", international: true },
  { token: "mongodb", name: "MongoDB", international: true },
  { token: "stripe", name: "Stripe", international: true },
  { token: "twilio", name: "Twilio", international: true },
];

// Locais no Brasil. Usado para decidir se a vaga de uma empresa que não está
// nesta lista (adicionada pelo link, §12.2) é internacional.
export const BRAZIL_LOCATION =
  /brazil|brasil|sao paulo|são paulo|rio de janeiro|belo horizonte|curitiba|florianopolis|florianópolis|porto alegre|recife/i;

// Vaga de empresa que não conhecemos: é internacional se o local existe e não é no Brasil.
export function isOutsideBrazil(location: string | null): boolean {
  return Boolean(location) && !BRAZIL_LOCATION.test(location ?? "");
}

// Locais aceitos para vagas de empresas internacionais.
export const BRAZIL_FRIENDLY_LOCATION =
  /brazil|brasil|sao paulo|são paulo|rio de janeiro|belo horizonte|curitiba|florianopolis|florianópolis|porto alegre|recife|latam|latin america|americas/i;
