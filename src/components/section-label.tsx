import { cn } from "@/lib/utils";

// Rótulo de seção ("POR QUE COMBINA", "CANDIDATURA"). É um título (h2 por
// padrão) para quem navega por headings no leitor de tela; `as` troca o nível.
export function SectionLabel({
  as: Tag = "h2",
  className,
  children,
}: {
  as?: "h2" | "h3" | "p";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Tag
      className={cn(
        "text-xs font-semibold tracking-wider text-muted-foreground uppercase",
        className,
      )}
    >
      {children}
    </Tag>
  );
}
