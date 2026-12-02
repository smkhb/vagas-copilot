"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";

const LINKS = [
  { href: "/vagas", label: "Vagas" },
  { href: "/candidaturas", label: "Candidaturas" },
  { href: "/perfil", label: "Perfil" },
];

// Barra de navegação das páginas logadas. Destaca a seção atual.
export function AppNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Principal" className="flex gap-1 text-sm">
      {LINKS.map((link) => {
        const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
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
  );
}
