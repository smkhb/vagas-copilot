import { cn } from "@/lib/utils";

// Rótulo + número grande (o resumo do kanban). `detail` é um texto pequeno ao
// lado do número, como o "de 6" em "Com resposta 2 de 6".
// Um <dl> por card: rótulo (<dt>) e valor (<dd>) ficam ligados para o leitor de tela.
export function StatCard({
  label,
  value,
  detail,
  className,
}: {
  label: string;
  value: React.ReactNode;
  detail?: string;
  className?: string;
}) {
  return (
    <dl className={cn("flex flex-col gap-1 rounded-xl border bg-card p-4", className)}>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="flex items-baseline gap-1.5">
        <span className="font-heading text-3xl leading-none font-semibold tabular-nums">
          {value}
        </span>
        {detail && <span className="text-sm text-muted-foreground">{detail}</span>}
      </dd>
    </dl>
  );
}
