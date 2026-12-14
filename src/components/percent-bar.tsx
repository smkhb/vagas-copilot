import { cn } from "@/lib/utils";

// Barra horizontal de 0 a 100%. Só visual (aria-hidden): o número sempre
// aparece ao lado, em texto. A cor vem de quem usa (ex.: "bg-score-high").
export function PercentBar({
  percent,
  className,
}: {
  percent: number;
  className: string;
}) {
  return (
    <div
      aria-hidden
      className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
    >
      <div
        className={cn("h-full rounded-full", className)}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
