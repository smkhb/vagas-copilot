import Link from "next/link";
import { cache, Suspense } from "react";
import {
  Briefcase,
  ChartColumn,
  Check,
  Menu,
  SquareKanban,
  User,
  type LucideIcon,
} from "lucide-react";
import { countMyApplications } from "@/lib/applications/queries";
import { requireUser } from "@/lib/auth";
import { countMatches } from "@/lib/matching/queries";
import { getMyProfile } from "@/lib/profile/queries";
import { cn } from "@/lib/utils";
import { DemoBanner } from "./demo-banner";

const LINKS = [
  { href: "/vagas", label: "Vagas", icon: Briefcase },
  { href: "/candidaturas", label: "Candidaturas", icon: SquareKanban },
  { href: "/mercado", label: "Mercado", icon: ChartColumn },
  { href: "/perfil", label: "Perfil", icon: User },
] as const satisfies readonly { href: string; label: string; icon: LucideIcon }[];

type Section = (typeof LINKS)[number]["href"];
type Counts = Partial<Record<Section, number>>;

// Moldura das páginas logadas: barra lateral à esquerda (em celular, um topo
// com menu) e o conteúdo da página à direita.
// Cada página diz qual seção é a atual (em vez de ler a URL), assim os links
// entram no HTML pré-renderizado. Só contagens e usuário são dinâmicos.
export function AppShell({
  current,
  children,
}: {
  current: Section;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Telas ≥ 768 px: barra lateral fixa. */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-6 border-r border-sidebar-border bg-sidebar p-4 text-sidebar-foreground md:flex">
        <Logo />
        <Suspense fallback={<NavLinks current={current} />}>
          <NavWithCounts current={current} />
        </Suspense>
        <div className="mt-auto border-t border-sidebar-border pt-4">
          <Suspense fallback={null}>
            <UserInfo />
          </Suspense>
        </div>
      </aside>

      {/* Celular: topo com um menu que abre e fecha. <details> é nativo do
          HTML: abre e fecha sem JavaScript e já funciona com teclado. */}
      <header className="border-b border-sidebar-border bg-sidebar px-4 text-sidebar-foreground md:hidden">
        <details className="group">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
            <Logo />
            <span className="inline-flex size-11 items-center justify-center rounded-lg hover:bg-sidebar-accent group-open:bg-sidebar-accent">
              <Menu aria-hidden className="size-5" />
              <span className="sr-only">Menu</span>
            </span>
          </summary>
          <div className="flex flex-col gap-4 pb-4">
            <Suspense fallback={<NavLinks current={current} />}>
              <NavWithCounts current={current} />
            </Suspense>
            <div className="border-t border-sidebar-border pt-4">
              <Suspense fallback={null}>
                <UserInfo />
              </Suspense>
            </div>
          </div>
        </details>
      </header>

      <main className="flex min-w-0 flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 p-6 sm:py-10">
          {/* A faixa do demo depende de quem está logado. */}
          <Suspense fallback={null}>
            <DemoBanner />
          </Suspense>
          {children}
        </div>
      </main>
    </div>
  );
}

function Logo() {
  return (
    <span className="flex items-center gap-2.5 font-heading font-semibold">
      <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Check aria-hidden className="size-4" />
      </span>
      Vagas Copilot
    </span>
  );
}

function NavLinks({ current, counts = {} }: { current: Section; counts?: Counts }) {
  return (
    <nav aria-label="Principal">
      <ul className="flex flex-col gap-1">
        {LINKS.map((link) => {
          const active = link.href === current;
          const total = counts[link.href];
          const Icon = link.icon;
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors hover:bg-sidebar-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  active
                    ? "bg-sidebar-accent font-medium text-sidebar-foreground"
                    : "text-muted-foreground",
                )}
              >
                <Icon aria-hidden className="size-4 shrink-0" />
                <span className="flex-1">{link.label}</span>
                {total !== undefined && (
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {total}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

// cache() guarda o resultado durante uma requisição: a barra lateral e o menu
// do celular pedem os mesmos dados, mas o banco é consultado uma vez só.
const getShellData = cache(async () => {
  const user = await requireUser();
  const [profile, jobs, applications] = await Promise.all([
    getMyProfile(),
    countMatches(user.id),
    countMyApplications(user.id),
  ]);
  return { user, profile, jobs, applications };
});

async function NavWithCounts({ current }: { current: Section }) {
  const { jobs, applications } = await getShellData();
  return (
    <NavLinks
      current={current}
      counts={{ "/vagas": jobs, "/candidaturas": applications }}
    />
  );
}

async function UserInfo() {
  const { user, profile } = await getShellData();
  const name = profile?.fullName ?? user.email ?? "Você";
  return (
    <div className="flex items-center gap-3 px-1">
      <span
        aria-hidden
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold"
      >
        {name.charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0 text-sm">
        <p className="truncate font-medium">{name}</p>
        {profile?.headline && (
          <p className="truncate text-xs text-muted-foreground">
            {profile.headline}
          </p>
        )}
      </div>
    </div>
  );
}
