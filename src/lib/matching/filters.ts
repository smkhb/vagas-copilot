import { z } from "zod";

// Filtros da lista /vagas. Vêm da URL (?fonte=gupy&min=70...), ou seja,
// o usuário pode digitar qualquer coisa: validamos com Zod e, se um valor
// for inválido, ele é simplesmente ignorado (vira "todos") graças ao .catch().
export const jobFiltersSchema = z.object({
  // "minhas" = vagas que eu adicionei à mão, de qualquer fonte (§12.2).
  fonte: z.enum(["gupy", "greenhouse", "minhas"]).optional().catch(undefined),
  modelo: z.enum(["remoto", "hibrido", "presencial"]).optional().catch(undefined),
  origem: z.enum(["nacional", "internacional"]).optional().catch(undefined),
  min: z.coerce.number().int().min(0).max(100).optional().catch(undefined),
});

export type JobFilters = z.infer<typeof jobFiltersSchema>;

type SearchParams = Record<string, string | string[] | undefined>;

// Pega só o primeiro valor de cada parâmetro (?min=1&min=2 → "1"),
// e trata "" (opção "Todos" do formulário) como ausente.
export function parseJobFilters(searchParams: SearchParams): JobFilters {
  const first = (key: string) => {
    const value = searchParams[key];
    const single = Array.isArray(value) ? value[0] : value;
    return single === "" ? undefined : single;
  };

  return jobFiltersSchema.parse({
    fonte: first("fonte"),
    modelo: first("modelo"),
    origem: first("origem"),
    min: first("min"),
  });
}
