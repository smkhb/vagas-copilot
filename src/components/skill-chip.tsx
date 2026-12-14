import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const VARIANT_CLASS = {
  has: "border-transparent bg-score-high-bg text-score-high",
  missing: "border-dashed border-score-mid/60 bg-score-mid-bg text-score-mid",
  neutral: "border-transparent bg-muted text-foreground",
} as const;

// Chip de uma skill. A variante não depende só da cor:
// `has` tem o ícone de check (e "(tem)" para leitor de tela),
// `missing` escreve "· falta" e usa borda tracejada.
export function SkillChip({
  skill,
  variant = "neutral",
  className,
}: {
  skill: string;
  variant?: keyof typeof VARIANT_CLASS;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        VARIANT_CLASS[variant],
        className,
      )}
    >
      {variant === "has" && <Check aria-hidden className="size-3" />}
      {skill}
      {variant === "has" && <span className="sr-only"> (tem)</span>}
      {variant === "missing" && <span> · falta</span>}
    </span>
  );
}

// Só o status ("✓ tem" / "falta"), sem o nome da skill: a coluna "Você" da
// tabela do /mercado, onde o nome já está na linha. Mesmas cores do SkillChip.
export function SkillStatus({
  has,
  className,
}: {
  has: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
        has ? VARIANT_CLASS.has : VARIANT_CLASS.missing,
        className,
      )}
    >
      {has && <Check aria-hidden className="size-3" />}
      {has ? "tem" : "falta"}
    </span>
  );
}
