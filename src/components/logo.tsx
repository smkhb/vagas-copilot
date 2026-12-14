import { Check } from "lucide-react";

// Marca do app: quadradinho índigo com o check + nome. Usado na barra lateral
// e no topo da landing.
export function Logo() {
  return (
    <span className="flex items-center gap-2.5 font-heading font-semibold">
      <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Check aria-hidden className="size-4" />
      </span>
      Vagas Copilot
    </span>
  );
}
