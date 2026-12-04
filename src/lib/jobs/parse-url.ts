import { z } from "zod";

// Link de vaga reconhecido (§12.2, RN-M1). `company` é o token do board no Greenhouse.
export type ParsedJobUrl =
  | { source: "greenhouse"; externalId: string; company: string }
  | { source: "gupy"; externalId: string };

const ID = /^\d+$/;

// O Gupy novo põe na URL um base64 de {"jobId":123,"source":"gupy_portal"}.
const gupyEncodedIdSchema = z.object({ jobId: z.number().int().positive() });

function decodeGupyId(segment: string): string | null {
  if (ID.test(segment)) return segment;
  try {
    const json: unknown = JSON.parse(atob(decodeURIComponent(segment)));
    const parsed = gupyEncodedIdSchema.safeParse(json);
    return parsed.success ? String(parsed.data.jobId) : null;
  } catch {
    return null; // não era base64 nem JSON
  }
}

// Tira a fonte e o id da vaga de um link. Função pura: não acessa a rede.
// Devolve null para qualquer link que não seja de Gupy ou Greenhouse
// (Lever, LinkedIn, site da empresa...): esses vão para o caminho do texto colado.
export function parseJobUrl(input: string): ParsedJobUrl | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  const host = url.hostname.toLowerCase();
  const parts = url.pathname.split("/").filter(Boolean);

  // Greenhouse: (job-)boards.greenhouse.io/{token}/jobs/{id}
  if (host === "boards.greenhouse.io" || host === "job-boards.greenhouse.io") {
    // Formato embutido: boards.greenhouse.io/embed/job_app?for={token}&token={id}
    if (parts[0] === "embed") {
      const token = url.searchParams.get("for");
      const id = url.searchParams.get("token");
      if (token && id && ID.test(id)) {
        return { source: "greenhouse", externalId: id, company: token.toLowerCase() };
      }
      return null;
    }
    const [token, jobsPart, id] = parts;
    if (token && jobsPart === "jobs" && id && ID.test(id)) {
      return { source: "greenhouse", externalId: id, company: token.toLowerCase() };
    }
    return null;
  }

  // Gupy: {empresa}.gupy.io/job/{id ou base64} ou {empresa}.gupy.io/jobs/{id}
  if (host.endsWith(".gupy.io")) {
    const [jobPart, segment] = parts;
    if ((jobPart === "job" || jobPart === "jobs") && segment) {
      const id = decodeGupyId(segment);
      if (id) return { source: "gupy", externalId: id };
    }
    return null;
  }

  return null;
}
