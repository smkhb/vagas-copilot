import { SKILLS, type SkillDefinition } from "@/config/skills";

// Entidades HTML mais comuns. O Greenhouse manda o HTML "escapado"
// (&lt;p&gt; em vez de <p>), então decodificamos antes de tirar as tags.
const HTML_ENTITIES: Record<string, string> = {
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
  "&amp;": "&", // por último, senão "&amp;lt;" viraria "<"
};

function decodeEntities(text: string): string {
  let result = text;
  for (const [entity, char] of Object.entries(HTML_ENTITIES)) {
    result = result.replaceAll(entity, char);
  }
  return result;
}

// Converte HTML em texto simples, mantendo quebras de linha entre blocos.
// Decodifica duas vezes: a 1ª desfaz o escape do Greenhouse (&lt;p&gt; → <p>)
// e a 2ª, depois de tirar as tags, desfaz as entidades do próprio texto (&amp; → &).
export function htmlToText(html: string): string {
  const withoutTags = decodeEntities(html)
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|ul|ol)>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  return decodeEntities(withoutTags)
    .replace(/&#\d+;|&[a-z]+;/gi, " ") // entidades que sobraram
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Minúsculas e sem acento: "Programação" → "programacao".
export function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Cria uma regex que acha qualquer forma da skill como "palavra inteira".
// Não usamos \b porque ele falha com símbolos ("c#", "c++", ".net"):
// em vez disso, exigimos que antes e depois não haja letra, número ou hífen.
// Antes também não pode haver ponto: senão o "js" de "react.js" contaria como JavaScript.
function skillRegex(skill: SkillDefinition): RegExp {
  const terms = [...(skill.aliases ?? [])];
  if (!skill.ignoreName) terms.push(normalizeText(skill.name));
  const pattern = terms.map(escapeRegex).join("|");
  return new RegExp(`(?<![a-z0-9.-])(?:${pattern})(?![a-z0-9-])`);
}

// Montamos as regex uma vez só, não a cada vaga.
const SKILL_MATCHERS = SKILLS.map((skill) => ({
  name: skill.name,
  regex: skillRegex(skill),
}));

// Devolve os nomes canônicos das skills que aparecem no texto, na ordem do dicionário.
export function extractSkills(text: string): string[] {
  const normalized = normalizeText(text);
  return SKILL_MATCHERS.filter((m) => m.regex.test(normalized)).map((m) => m.name);
}

export type JobArea = "frontend" | "backend" | "fullstack" | "dados" | "mobile" | "outra";

// Regras simples sobre o título. A ordem importa: "Full Stack" vem antes de
// "front"/"back", e "mobile" antes de "front" (ex.: "Front-end Mobile").
const AREA_RULES: { area: JobArea; pattern: RegExp }[] = [
  { area: "fullstack", pattern: /full[\s-]?stack/ },
  { area: "dados", pattern: /\bdados\b|\bdata\b|\bbi\b|analytics|machine learning|cientista/ },
  { area: "mobile", pattern: /mobile|android|\bios\b|flutter|react native/ },
  { area: "frontend", pattern: /front/ },
  { area: "backend", pattern: /back/ },
];

export function inferArea(title: string): JobArea {
  const normalized = normalizeText(title);
  return AREA_RULES.find((rule) => rule.pattern.test(normalized))?.area ?? "outra";
}

// Palavras que indicam vaga de tecnologia no título.
const TECH_TITLE = [
  /desenvolvedor|desenvolvedora|developer|\bdev\b/,
  /software|engineer/,
  /programador|programadora/,
  /full[\s-]?stack|front[\s-]?end|back[\s-]?end/,
  /\bdados\b|\bdata\b|machine learning|inteligencia artificial|\bia\b|\bai\b/,
  /devops|\bsre\b|\bqa\b|quality assurance|testes? de software/,
  /mobile|android|\bios\b/,
  /\bti\b|tecnologia da informacao|analista de sistemas|desenvolvimento de (software|sistemas)/,
  /estagio (em|de) desenvolvimento/,
];

// Falsos positivos comuns: "Desenvolvedor de Mercado", "Programador de Manutenção",
// "Sales Engineer", "Programa Jovem Aprendiz"...
const NON_TECH_TITLE = [
  /desenvolvedora? ?(\(a\))? de (mercado|negocios|novos negocios|produto)/,
  /programadora? ?(\(a\))? de (manutencao|operacao|producao|pcp)|\bcnc\b/,
  /comercial|vendas|\bsales\b|aprendiz/,
];

// A vaga é de tecnologia? Decide só pelo título, com regras simples.
export function isTechJob(title: string): boolean {
  const normalized = normalizeText(title);
  if (NON_TECH_TITLE.some((pattern) => pattern.test(normalized))) return false;
  return TECH_TITLE.some((pattern) => pattern.test(normalized));
}
