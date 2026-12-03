import Link from "next/link";
import { Suspense } from "react";
import { cn } from "cn";
import { DemoBanner } from "./demo-banner";

const LINKS = [
  { href: "/vagas", label: "Vagas" },
  { href: "/candidaturas", label: "Candidaturas" },
  { href: "/mercado", label: "Mercado" },
  { href: "/perfil", label: "Perfil" },
] as const;

type Section = (typeof LINKS)[number]["href"];

// Barra de navegação das páginas logadas. Cada página diz qual seção é a atual
// (em vez de ler a URL), assim o menu é estático e entra no HTML pré-renderizado.
export function AppNav({ current }: { current: Section }) {
  return (
    <>
      <nav aria-label="Principal" className="flex gap-1 text-sm">
        {LINKS.map((link) => {
          const active = link.href === current;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-lg px-3 py-1.5 transition-colors hover:bg-muted",
                active ? "bg-muted font-medium" : "text-muted-foreground",
              )}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
      {/* O menu é estático; só a faixa do demo depende de quem está logado. */}
      <Suspense fallback={null}>
        <DemoBanner />
      </Suspense>
    </>
  );
}
