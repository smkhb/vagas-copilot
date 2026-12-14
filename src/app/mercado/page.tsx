import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { SectionLabel } from "@/components/section-label";
import { SkillStatus } from "@/components/skill-chip";
import { buttonVariants } from "@/components/ui/button";
import {
  areasForRoles,
  computeSkillGaps,
  type SkillStat,
} from "@/lib/insights/gaps";
import {
  filterByOrigin,
  marketFit,
  marketHref,
  nextGaps,
  parseMarketParams,
  TABLE_ROWS,
  type Origin,
} from "@/lib/insights/market-view";
import { getMarketJobs } from "@/lib/insights/queries";
import type { JobArea } from "@/lib/insights/skills";
import { getMyProfile } from "@/lib/profile/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Mercado" };

const AREA_LABEL: Record<JobArea, string> = {
  frontend: "Front-end",
  backend: "Back-end",
  fullstack: "Full stack",
  dados: "Dados",
  mobile: "Mobile",
  outra: "Outras",
};

export default function MercadoPage(props: PageProps<"/mercado">) {
  return (
    <AppShell current="/mercado">
      {/* Ler a URL e o banco é dinâmico: fica dentro de um Suspense. */}
      <Suspense
        fallback={
          <>
            <PageTitle />
            <p className="text-muted-foreground">Calculando…</p>
          </>
        }
      >
        <MarketView searchParams={props.searchParams} />
      </Suspense>
    </AppShell>
  );
}

function PageTitle({ children }: { children?: React.ReactNode }) {
  return (
    <div>
      <h1 className="font-heading text-[28px] font-semibold tracking-tight">
        Mercado
      </h1>
      <p className="text-muted-foreground">
        {children ??
          "Skills mais pedidas nas vagas de estágio e júnior dos últimos 30 dias."}
      </p>
    </div>
  );
}

async function MarketView({
  searchParams,
}: {
  searchParams: PageProps<"/mercado">["searchParams"];
}) {
  const profile = await getMyProfile();
  if (!profile) redirect("/onboarding");

  const { origem, showAll } = parseMarketParams(await searchParams);
  const areas = areasForRoles(profile.targetRoles);
  const jobs = await getMarketJobs(areas);

  // As contagens dos botões vêm de todas as vagas; o resto da tela, do recorte.
  const all = computeSkillGaps(jobs, profile.skills);
  const gaps = origem
    ? computeSkillGaps(filterByOrigin(jobs, origem), profile.skills)
    : all;

  const areaText = areas
    ? joinPt(areas.map((a) => AREA_LABEL[a]))
    : "todas as áreas";
  const fit = marketFit(gaps.skills);
  const upcoming = nextGaps(gaps.skills);
  const rows = showAll ? gaps.skills : gaps.skills.slice(0, TABLE_ROWS);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageTitle>
          Skills mais pedidas em {gaps.totalJobs}{" "}
          {gaps.totalJobs === 1 ? "vaga" : "vagas"} de {areaText} (estágio e
          júnior) dos últimos 30 dias. As áreas vêm dos cargos do seu{" "}
          <Link
            href="/perfil"
            className="rounded-sm text-primary underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            perfil
          </Link>
          .
        </PageTitle>
        <OriginFilter
          origem={origem}
          showAll={showAll}
          total={all.totalJobs}
          nacional={all.nacionalJobs}
          internacional={all.internacionalJobs}
        />
      </div>

      {gaps.totalJobs === 0 ? (
        <p className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          {all.totalJobs === 0
            ? `Ainda não há vagas recentes em ${areaText}. Volte depois da próxima busca diária.`
            : "Nenhuma vaga recente com essa origem. Escolha outra opção acima."}
        </p>
      ) : (
        <>
          <section aria-labelledby="estude-primeiro">
            <h2 id="estude-primeiro" className="sr-only">
              Estude primeiro
            </h2>
            {gaps.toStudy.length === 0 ? (
              <p className="rounded-xl border bg-card p-5 text-sm">
                Estude primeiro: nada. Você já tem todas as skills que aparecem
                nessas vagas.
              </p>
            ) : (
              <ol className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {gaps.toStudy.map((s, i) => (
                  <StudyCard key={s.skill} skill={s} position={i + 1} />
                ))}
              </ol>
            )}
          </section>

          {/* Até 1024 px a coluna de apoio vai para baixo da tabela. */}
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <section
              aria-labelledby="mais-pedidas"
              className="flex flex-col gap-3"
            >
              <h2
                id="mais-pedidas"
                className="font-heading text-lg font-semibold"
              >
                Skills mais pedidas
              </h2>
              <SkillTable skills={rows} />
              {gaps.skills.length > TABLE_ROWS && (
                <Link
                  href={marketHref(origem, !showAll)}
                  scroll={false}
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "h-10 self-start px-3.5 pointer-coarse:h-11",
                  )}
                >
                  {showAll
                    ? "Mostrar só as 15 primeiras"
                    : `Ver todas as ${gaps.skills.length} skills`}
                </Link>
              )}
            </section>

            <aside
              className="flex flex-col gap-4"
              aria-label="Seu encaixe e próximas lacunas"
            >
              <FitCard have={fit.have} total={fit.total} />
              {upcoming.length > 0 && <NextGapsCard skills={upcoming} />}
            </aside>
          </div>
        </>
      )}
    </>
  );
}

// "Back-end, Full stack" → "Back-end e Full stack".
function joinPt(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} e ${items.at(-1)}`;
}

// Filtro segmentado. São links (e não botões com estado): a escolha fica na URL,
// e a página continua sendo um server component.
function OriginFilter({
  origem,
  showAll,
  total,
  nacional,
  internacional,
}: {
  origem: Origin | undefined;
  showAll: boolean;
  total: number;
  nacional: number;
  internacional: number;
}) {
  const options: {
    value: Origin | undefined;
    label: string;
    count?: number;
  }[] = [
    { value: undefined, label: "Todas", count: undefined },
    { value: "nacional", label: "Nacionais", count: nacional },
    { value: "internacional", label: "Internacionais", count: internacional },
  ];

  return (
    <nav
      aria-label="Origem das vagas"
      className="flex gap-1 rounded-xl border bg-card p-1"
    >
      {options.map((option) => {
        const active = option.value === origem;
        const className = cn(
          "flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm pointer-coarse:h-11",
          active
            ? "bg-accent font-medium text-foreground"
            : "text-muted-foreground",
        );
        const label = (
          <>
            {option.label}
            {option.count !== undefined && (
              <span className="tabular-nums">{option.count}</span>
            )}
          </>
        );

        // Sem vagas nessa origem (e com vagas no total): fica desabilitado.
        if (option.count === 0 && total > 0 && !active) {
          return (
            <span
              key={option.label}
              aria-disabled="true"
              className={cn(className, "opacity-60")}
            >
              {label}
            </span>
          );
        }

        return (
          <Link
            key={option.label}
            href={marketHref(option.value, showAll)}
            scroll={false}
            aria-current={active ? "page" : undefined}
            className={cn(
              className,
              "transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

// Barra horizontal de porcentagem. A cor vem da classe passada (token).
function PercentBar({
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

function StudyCard({
  skill,
  position,
}: {
  skill: SkillStat;
  position: number;
}) {
  return (
    <li className="flex flex-col gap-3 rounded-xl border bg-card p-5">
      <div className="flex items-baseline justify-between gap-2 text-sm text-muted-foreground">
        <span>{position === 1 ? "Estude primeiro · 1" : position}</span>
        <span className="tabular-nums">
          {skill.count} {skill.count === 1 ? "vaga" : "vagas"}
        </span>
      </div>
      <p className="font-heading text-2xl font-semibold">{skill.skill}</p>
      <PercentBar percent={skill.percent} className="bg-score-mid" />
      <p className="text-sm text-muted-foreground">
        aparece em {skill.percent}% das vagas
      </p>
    </li>
  );
}

function SkillTable({ skills }: { skills: SkillStat[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-2.5 font-normal">
              Skill
            </th>
            <th scope="col" className="px-4 py-2.5 font-normal">
              Vagas que pedem
            </th>
            <th scope="col" className="px-4 py-2.5 font-normal">
              Você
            </th>
          </tr>
        </thead>
        <tbody>
          {skills.map((s) => (
            <tr key={s.skill} className="border-t">
              <th scope="row" className="px-4 py-2.5 text-left font-medium">
                {s.skill}
              </th>
              <td className="px-4 py-2.5">
                <div className="flex items-center gap-4">
                  {/* No celular a barra some e fica só o número. */}
                  <div className="hidden min-w-32 flex-1 sm:block">
                    <PercentBar percent={s.percent} className="bg-primary" />
                  </div>
                  <span className="w-10 text-right tabular-nums">
                    {s.percent}%
                  </span>
                </div>
              </td>
              <td className="px-4 py-2.5">
                <SkillStatus has={s.hasSkill} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FitCard({ have, total }: { have: number; total: number }) {
  const percent = total === 0 ? 0 : Math.round((have / total) * 100);
  return (
    <section
      aria-labelledby="seu-encaixe"
      className="flex flex-col gap-3 rounded-xl border bg-card p-5"
    >
      <SectionLabel as="h2">
        <span id="seu-encaixe">Seu encaixe</span>
      </SectionLabel>
      <p className="flex items-baseline gap-2">
        <span className="font-heading text-5xl leading-none font-semibold tabular-nums">
          {have}
        </span>
        <span className="text-sm text-muted-foreground">
          de {total} skills mais pedidas
        </span>
      </p>
      <PercentBar percent={percent} className="bg-score-high" />
    </section>
  );
}

function NextGapsCard({ skills }: { skills: SkillStat[] }) {
  return (
    <section
      aria-labelledby="proximas-lacunas"
      className="flex flex-col gap-3 rounded-xl border bg-card p-5"
    >
      <SectionLabel as="h2">
        <span id="proximas-lacunas">Próximas lacunas</span>
      </SectionLabel>
      <ul className="flex flex-col gap-2 text-sm">
        {skills.map((s) => (
          <li key={s.skill} className="flex justify-between gap-2">
            <span>{s.skill}</span>
            <span className="text-muted-foreground tabular-nums">
              {s.percent}%
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
