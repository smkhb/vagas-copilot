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

// Vaga escolhida na lista (?v=<id>), para a prévia ao lado. Só aceita um UUID:
// qualquer outra coisa vira "nenhuma", e a página mostra a primeira da lista.
export function parseSelectedJobId(searchParams: SearchParams): string | undefined {
  const value = searchParams.v;
  const single = Array.isArray(value) ? value[0] : value;
  const parsed = z.uuid().safeParse(single);
  return parsed.success ? parsed.data : undefined;
}

// Link de um card da lista: mantém os filtros atuais e troca só a vaga escolhida.
export function jobListHref(filters: JobFilters, jobId: string): string {
  const params = new URLSearchParams();
  if (filters.origem) params.set("origem", filters.origem);
  if (filters.modelo) params.set("modelo", filters.modelo);
  if (filters.fonte) params.set("fonte", filters.fonte);
  if (filters.min !== undefined) params.set("min", String(filters.min));
  params.set("v", jobId);
  return `/vagas?${params.toString()}`;
}
