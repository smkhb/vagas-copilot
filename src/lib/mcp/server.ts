import "server-only";
import { McpServer } from "@modelcontextprotocol/server";
import { getMyApplications } from "@/lib/applications/queries";
import { STATUS_LABEL, filterByStatus } from "@/lib/applications/status";
import { areasForRoles, computeSkillGaps } from "@/lib/insights/gaps";
import { getMarketJobs } from "@/lib/insights/queries";
import { getRankedJobs } from "@/lib/matching/queries";
import { getProfileById } from "@/lib/profile/queries";
import { listApplicationsInput, searchJobsInput } from "./schemas";

// Resposta de ferramenta: o MCP manda "content" (texto). Mandamos JSON formatado,
// que o Claude lê bem e consegue resumir para a pessoa.
function jsonResult(data: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
}

function errorResult(message: string) {
  return { content: [{ type: "text" as const, text: message }], isError: true };
}

// Cria um servidor MCP "preso" a um usuário. Criamos um novo a cada requisição,
// com o userId que veio do token: as ferramentas NÃO recebem userId como
// argumento, então o Claude não tem como pedir dados de outra pessoa.
export function createMcpServer(userId: string): McpServer {
  const server = new McpServer({ name: "vagas-copilot", version: "1.0.0" });

  server.registerTool(
    "buscar_vagas",
    {
      title: "Buscar vagas",
      description:
        "Lista as vagas de estágio/júnior do usuário com a nota de match (0–100) dada pela IA, " +
        "da maior para a menor, com os motivos e as skills que faltam.",
      inputSchema: searchJobsInput,
      annotations: { readOnlyHint: true },
    },
    async ({ nota_minima, dias, modelo, origem, limite }) => {
      const rows = await getRankedJobs(
        userId,
        { min: nota_minima, modelo, origem },
        { sinceDays: dias, limit: limite },
      );
      return jsonResult({
        total: rows.length,
        vagas: rows.map((job) => ({
          titulo: job.title,
          empresa: job.company,
          nota: job.score,
          local: job.location,
          modelo: job.workplaceType,
          origem: job.isInternational ? "internacional" : "nacional",
          publicada_em: job.publishedAt?.toISOString().slice(0, 10) ?? null,
          motivos: job.reasons,
          skills_que_faltam: job.missingSkills,
          link: job.url,
        })),
      });
    },
  );

  server.registerTool(
    "listar_candidaturas",
    {
      title: "Listar candidaturas",
      description:
        "Lista as candidaturas do usuário (kanban): salva, aplicada, entrevista, oferta ou rejeitada. " +
        "As fechadas (arquivadas) só aparecem com status \"fechada\".",
      inputSchema: listApplicationsInput,
      annotations: { readOnlyHint: true },
    },
    async ({ status }) => {
      const rows = await getMyApplications(userId);
      const filtered = filterByStatus(rows, status);
      return jsonResult({
        total: filtered.length,
        candidaturas: filtered.map((app) => ({
          titulo: app.title,
          empresa: app.company,
          status: STATUS_LABEL[app.status],
          nota: app.score,
          aplicada_em: app.appliedAt?.toISOString().slice(0, 10) ?? null,
        })),
      });
    },
  );

  server.registerTool(
    "lacunas_de_skills",
    {
      title: "Lacunas de skills",
      description:
        "Skills mais pedidas nas vagas dos últimos 30 dias da área do usuário, em quantos % " +
        "das vagas aparecem, se o usuário já tem cada uma e as 3 que ele deveria estudar.",
      annotations: { readOnlyHint: true },
    },
    async () => {
      const profile = await getProfileById(userId);
      if (!profile) return errorResult("O usuário ainda não preencheu o perfil no app.");

      const areas = areasForRoles(profile.targetRoles);
      const gaps = computeSkillGaps(await getMarketJobs(areas), profile.skills);
      return jsonResult({
        vagas_analisadas: gaps.totalJobs,
        areas: areas ?? "todas",
        para_estudar: gaps.toStudy.map((s) => ({ skill: s.skill, percentual: s.percent })),
        // Top 15 para a resposta não ficar enorme.
        mais_pedidas: gaps.skills.slice(0, 15).map((s) => ({
          skill: s.skill,
          percentual: s.percent,
          usuario_tem: s.hasSkill,
        })),
      });
    },
  );

  return server;
}
