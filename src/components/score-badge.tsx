import { scoreTone, type ScoreTone } from "@/lib/matching/score-tone";
import { cn } from "@/lib/utils";

// Classes escritas por inteiro (e não montadas com `${tone}`) porque o
// Tailwind só gera as classes que encontra literalmente no código.
const BOX_CLASS: Record<ScoreTone, string> = {
  high: "bg-score-high-bg text-score-high",
  mid: "bg-score-mid-bg text-score-mid",
  low: "bg-score-low-bg text-score-low",
};

const TEXT_CLASS: Record<ScoreTone, string> = {
  high: "text-score-high",
  mid: "text-score-mid",
  low: "text-score-low",
};

// Nota = cor + número, nunca só cor. `sm` é a caixinha da lista; `pill` é a
// pílula "Nota 84" do kanban; `lg` é o número grande do detalhe e da prévia.
export function ScoreBadge({
  score,
  size = "sm",
  className,
}: {
  score: number;
  size?: "sm" | "pill" | "lg";
  className?: string;
}) {
  const tone = scoreTone(score);
  const label = `Nota ${score} de 100`;

  if (size === "lg") {
    return (
      <div role="img" aria-label={label} className={cn("flex flex-col items-end", className)}>
        <span
          className={cn(
            "font-heading text-5xl leading-none font-semibold tabular-nums",
            TEXT_CLASS[tone],
          )}
        >
          {score}
        </span>
        <span className="mt-1 text-xs text-muted-foreground">de 100</span>
      </div>
    );
  }

  if (size === "pill") {
    return (
      <span
        role="img"
        aria-label={label}
        className={cn(
          "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
          BOX_CLASS[tone],
          className,
        )}
      >
        Nota {score}
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label={label}
      className={cn(
        "inline-flex size-12 shrink-0 items-center justify-center rounded-lg font-heading text-lg font-semibold tabular-nums",
        BOX_CLASS[tone],
        className,
      )}
    >
      {score}
    </span>
  );
}
