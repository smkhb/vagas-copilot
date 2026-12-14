import { z } from "zod";
import { STATUSES } from "@/lib/applications/status";
import { JOB_WINDOW_DAYS } from "@/lib/matching/constants";

// Entradas das ferramentas do MCP. O SDK usa estes schemas Zod para duas coisas:
// 1) gerar o JSON Schema que o Claude vê (por isso cada campo tem .describe());
// 2) validar os argumentos ANTES de chamar a nossa função.

export const searchJobsInput = z.object({
  nota_minima: z
    .number()
    .int()
    .min(0)
    .max(100)
    .optional()
    .describe("Nota mínima de match (0 a 100). Ex.: 80 para só as vagas mais compatíveis."),
  dias: z
    .number()
    .int()
    .min(1)
    .max(JOB_WINDOW_DAYS)
    .optional()
    .describe("Só vagas publicadas nos últimos N dias. Use 1 para 'vagas de hoje'."),
  modelo: z
    .enum(["remoto", "hibrido", "presencial"])
    .optional()
    .describe("Modelo de trabalho."),
  origem: z
    .enum(["nacional", "internacional"])
    .optional()
    .describe("Empresas brasileiras (nacional) ou de fora que contratam no Brasil (internacional)."),
  limite: z
    .number()
    .int()
    .min(1)
    .max(50)
    .default(20)
    .describe("Quantas vagas devolver, no máximo (padrão 20)."),
});

export const listApplicationsInput = z.object({
  status: z
    .enum(STATUSES)
    .optional()
    .describe("Filtra por status. Sem status = todas, menos as fechadas (arquivadas); " +
        "use \"fechada\" para ver só as arquivadas."),
});

export type SearchJobsInput = z.infer<typeof searchJobsInput>;
export type ListApplicationsInput = z.infer<typeof listApplicationsInput>;
