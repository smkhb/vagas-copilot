import { z } from "zod";

// Formato da pesquisa da vaga (§12.3, RN-P3). Vai para a API como structured
// output e é validado de novo aqui com Zod antes de salvar.
const text = (max: number) => z.string().trim().min(1).max(max);
const list = (min: number, max: number, itemMax = 80) => z.array(text(itemMax)).min(min).max(max);

export const researchResultSchema = z.object({
  empresa: z.object({
    o_que_faz: text(600),
    problema_que_resolve: text(600),
    stack_principal: list(0, 15),
  }),
  vaga: z.object({
    stack_da_vaga: list(1, 15),
    responsabilidades: list(1, 8, 300),
  }),
  dica_projeto: z.object({
    titulo: text(120),
    descricao: text(800),
    por_que_chama_atencao: text(600),
    skills_demonstradas: list(1, 8),
    escopo_mvp: list(3, 5, 300),
  }),
});

export type ResearchResult = z.infer<typeof researchResultSchema>;

export function parseResearchResponse(raw: string): ResearchResult | null {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return null;
  }
  const parsed = researchResultSchema.safeParse(json);
  return parsed.success ? parsed.data : null;
}

// Fonte de uma pesquisa web: vira um link na tela (RN-P1).
export type ResearchSource = { title: string; url: string };

// Texto colado pelo usuário (RN-P2): curto demais não dá para analisar,
// longo demais encarece a chamada.
export const PASTED_MIN_CHARS = 200;
export const PASTED_MAX_CHARS = 10_000;

export const pastedTextSchema = z
  .string()
  .trim()
  .min(PASTED_MIN_CHARS, `Cole pelo menos ${PASTED_MIN_CHARS} caracteres sobre a empresa.`)
  .max(PASTED_MAX_CHARS, `Cole no máximo ${PASTED_MAX_CHARS.toLocaleString("pt-BR")} caracteres.`);
