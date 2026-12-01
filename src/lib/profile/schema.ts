import { z } from "zod";

// 4 MB: a Vercel limita o corpo de cada requisição a 4,5 MB.
export const MAX_CV_BYTES = 4 * 1024 * 1024;

// "React, TypeScript , react" → ["React", "TypeScript"]
// Separa por vírgula, tira espaços, descarta vazios e repetidos (sem diferenciar maiúsculas).
export function splitList(value: string): string[] {
  const seen = new Set<string>();
  const items: string[] = [];

  for (const raw of value.split(",")) {
    const item = raw.trim();
    const key = item.toLowerCase();
    if (item && !seen.has(key)) {
      seen.add(key);
      items.push(item);
    }
  }

  return items;
}

const listField = z
  .string()
  .trim()
  .max(500, "Texto muito longo")
  .transform(splitList);

// Valida os campos de texto do formulário de perfil (o PDF é validado à parte).
export const profileFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Informe seu nome")
    .max(100, "Nome muito longo"),
  headline: z.string().trim().max(120, "Título muito longo"),
  seniority: z.enum(["estagio", "junior"], { error: "Escolha a senioridade" }),
  targetRoles: listField.refine((list) => list.length > 0, {
    error: "Informe pelo menos um cargo",
  }),
  skills: listField.refine((list) => list.length > 0, {
    error: "Informe pelo menos uma skill",
  }),
  locations: listField,
  workplacePref: z.enum(["remoto", "hibrido", "presencial", "qualquer"], {
    error: "Escolha uma preferência",
  }),
});

export type ProfileFormValues = z.infer<typeof profileFormSchema>;

// O arquivo do CV: precisa ser PDF e ter no máximo 4 MB.
export const cvFileSchema = z
  .instanceof(File)
  .refine((file) => file.type === "application/pdf", {
    error: "O CV precisa ser um PDF",
  })
  .refine((file) => file.size <= MAX_CV_BYTES, {
    error: "O PDF pode ter no máximo 4 MB",
  });
