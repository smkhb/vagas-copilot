import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowUpRight } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { ScoreBadge } from "@/components/score-badge";
import { SectionLabel } from "@/components/section-label";
import { SkillChip } from "@/components/skill-chip";
import { Button, buttonVariants } from "@/components/ui/button";
import { getSavedJobIds } from "@/lib/applications/queries";
import {
  jobListHref,
  parseJobFilters,
  parseSelectedJobId,
  type JobFilters,
} from "@/lib/matching/filters";
import {
  countMatches,
  getRankedJobs,
  type RankedJob,
} from "@/lib/matching/queries";
import { jobSkillChips } from "@/lib/matching/skill-chips";
import { getMyProfile } from "@/lib/profile/queries";
import { cn } from "@/lib/utils";
import { AddJobDialog } from "./add-job-dialog";
import { AddedByYouBadge } from "./added-by-you-badge";
import { CloseJobButton } from "./close-job-button";
import { SaveJobButton } from "./save-job-button";
import { ScoreNowButton } from "./score-now-button";

export const metadata: Metadata = { title: "Vagas" };

export default function VagasPage(props: PageProps<"/vagas">) {
  return (
    <AppShell current="/vagas">
      {/* Ler a URL e o banco é dinâmico: fica dentro de um Suspense. */}
      <Suspense
        fallback={
          <>
            <PageTitle />
            <p className="text-muted-foreground">Carregando vagas…</p>
          </>
        }
      >
        <JobList searchParams={props.searchParams} />
      </Suspense>
    </AppShell>
  );
}

function PageTitle({ subtitle }: { subtitle?: string }) {
  return (
    <div>
      <h1 className="font-heading text-[28px] font-semibold tracking-tight">
        Vagas para você
      </h1>
      <p className="text-muted-foreground">
        {subtitle ?? "Ordenadas pela nota de aderência ao seu perfil."}
      </p>
    </div>
  );
}

async function JobList({
  searchParams,
}: {
  searchParams: PageProps<"/vagas">["searchParams"];
}) {
  const profile = await getMyProfile();
  if (!profile) redirect("/onboarding");

  const params = await searchParams;
  const filters = parseJobFilters(params);
  const [jobs, total, savedIds] = await Promise.all([
    getRankedJobs(profile.id, filters),
    countMatches(profile.id),
    getSavedJobIds(profile.id),
  ]);

  // A prévia mostra a vaga da URL (?v=<id>). Se não houver, ou se ela saiu da
  // lista (filtro, vaga fechada), mostra a primeira.
  const selectedId = parseSelectedJobId(params);
  const selected = jobs.find((job) => job.id === selectedId) ?? jobs[0];

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageTitle
          subtitle={`${total} ${total === 1 ? "vaga" : "vagas"} com nota · ordenadas pela aderência ao seu perfil`}
        />
        {!profile.isDemo && (
          <div className="flex flex-wrap gap-2">
            {total > 0 && <ScoreNowButton />}
            <AddJobDialog />
          </div>
        )}
      </div>

      <FilterForm filters={filters} />

      {total === 0 ? (
        <EmptyState
          title="Ainda não há notas para você"
          text="As vagas recebem nota uma vez por dia. Se acabou de criar ou editar o perfil, calcule agora."
          action={<ScoreNowButton variant="default" />}
        />
      ) : jobs.length === 0 || !selected ? (
        <EmptyState
          title="Nenhuma vaga com esses filtros"
          text="Tente diminuir a nota mínima ou limpar os filtros."
          action={
            <Link
              href="/vagas"
              className={buttonVariants({ variant: "outline" })}
            >
              Limpar filtros
            </Link>
          }
        />
      ) : (
        // Celular e tablet: só a lista (o card leva ao detalhe).
        // A partir de 1024 px: lista à esquerda e prévia à direita.
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
          <ul className="flex flex-col gap-2" aria-label="Vagas">
            {jobs.map((job) => (
              <li key={job.id}>
                <JobCard
                  job={job}
                  href={jobListHref(filters, job.id)}
                  selected={job.id === selected.id}
                  saved={savedIds.has(job.id)}
                  addedByMe={job.addedBy === profile.id}
                />
              </li>
            ))}
          </ul>
          <JobPreview
            // key: ao trocar de vaga, os botões da prévia começam do zero.
            key={selected.id}
            job={selected}
            profileSkills={profile.skills}
            addedByMe={selected.addedBy === profile.id}
          />
        </div>
      )}
    </>
  );
}

const selectClass =
  "h-9 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

// Formulário GET comum: ao enviar, o navegador põe os filtros na URL
// (/vagas?fonte=gupy&min=70). Não precisa de JavaScript nem de estado.
function FilterForm({ filters }: { filters: JobFilters }) {
  return (
    <form
      className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-3"
      action="/vagas"
    >
      <FilterSelect label="Origem" name="origem" value={filters.origem}>
        <option value="nacional">Nacional</option>
        <option value="internacional">Internacional</option>
      </FilterSelect>
      <FilterSelect label="Modelo" name="modelo" value={filters.modelo}>
        <option value="remoto">Remoto</option>
        <option value="hibrido">Híbrido</option>
        <option value="presencial">Presencial</option>
      </FilterSelect>
      <FilterSelect label="Fonte" name="fonte" value={filters.fonte}>
        <option value="gupy">Gupy</option>
        <option value="greenhouse">Greenhouse</option>
        <option value="minhas">Adicionadas por mim</option>
      </FilterSelect>
      <FilterSelect
        label="Nota mínima"
        name="min"
        value={filters.min?.toString()}
      >
        <option value="50">50+</option>
        <option value="70">70+</option>
        <option value="85">85+</option>
      </FilterSelect>
      <Button type="submit" size="lg" variant="secondary">
        Filtrar
      </Button>
    </form>
  );
}

function FilterSelect({
  label,
  name,
  value,
  children,
}: {
  label: string;
  name: string;
  value: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
      {label}
      <select name={name} defaultValue={value ?? ""} className={selectClass}>
        <option value="">Todas</option>
        {children}
      </select>
    </label>
  );
}

const WORKPLACE_LABEL: Record<string, string> = {
  remoto: "Remoto",
  hibrido: "Híbrido",
  presencial: "Presencial",
};

const SOURCE_LABEL: Record<RankedJob["source"], string> = {
  gupy: "Gupy",
  greenhouse: "Greenhouse",
  lever: "Lever",
  manual: "Manual",
};

// Card da lista. O título é um link "esticado" (after:absolute inset-0) que
// cobre o card todo; o botão de salvar fica por cima (z-10) e continua clicável.
// São dois links e só um aparece: no celular vai para o detalhe; a partir de
// 1024 px escolhe a vaga da prévia (sem rolar a página para o topo).
function JobCard({
  job,
  href,
  selected,
  saved,
  addedByMe,
}: {
  job: RankedJob;
  href: string;
  selected: boolean;
  saved: boolean;
  addedByMe: boolean;
}) {
  const details = [
    job.company,
    job.isInternational
      ? "Internacional"
      : job.workplaceType
        ? WORKPLACE_LABEL[job.workplaceType]
        : null,
    SOURCE_LABEL[job.source],
  ].filter(Boolean);
  const stretched =
    "after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-3 focus-visible:after:ring-ring/50";

  return (
    <article
      className={cn(
        "relative flex items-center gap-4 rounded-xl border bg-card p-4 transition-colors hover:border-input",
        selected && "lg:border-primary/60 lg:bg-accent",
      )}
    >
      <ScoreBadge score={job.score} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h2 className="text-sm leading-snug font-semibold">
          <Link href={`/vagas/${job.id}`} className={cn(stretched, "lg:hidden")}>
            {job.title}
          </Link>
          <Link
            href={href}
            scroll={false}
            aria-current={selected ? "true" : undefined}
            className={cn(stretched, "hidden lg:inline")}
          >
            {job.title}
          </Link>
        </h2>
        {addedByMe && <AddedByYouBadge />}
        <p className="truncate text-sm text-muted-foreground">
          {details.join(" · ")}
        </p>
      </div>
      <SaveJobButton jobId={job.id} saved={saved} />
    </article>
  );
}

// Prévia da vaga escolhida (só a partir de 1024 px). Fica presa no topo ao
// rolar a lista. Usa só os dados que a lista já trouxe: nenhuma query a mais.
function JobPreview({
  job,
  profileSkills,
  addedByMe,
}: {
  job: RankedJob;
  profileSkills: string[];
  addedByMe: boolean;
}) {
  const details = [
    job.company,
    job.location,
    job.workplaceType ? WORKPLACE_LABEL[job.workplaceType] : null,
    job.isInternational ? "Internacional" : null,
  ].filter(Boolean);
  const chips = jobSkillChips(job.skills, job.missingSkills, profileSkills);

  return (
    <section
      aria-label="Prévia da vaga"
      className="sticky top-6 hidden flex-col gap-5 rounded-xl border bg-card p-6 lg:flex"
    >
      <div className="flex items-start gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          {addedByMe && <AddedByYouBadge />}
          <h2 className="font-heading text-xl leading-snug font-semibold">
            {job.title}
          </h2>
          <p className="text-sm text-muted-foreground">{details.join(" · ")}</p>
        </div>
        <ScoreBadge score={job.score} size="lg" />
      </div>

      <div className="flex flex-col gap-2">
        <SectionLabel as="h3">Por que combina</SectionLabel>
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm marker:text-muted-foreground">
          {job.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      </div>

      {chips.length > 0 && (
        <div className="flex flex-col gap-2">
          <SectionLabel as="h3">Skills da vaga</SectionLabel>
          <ul className="flex flex-wrap gap-2">
            {chips.map((chip) => (
              <li key={chip.skill}>
                <SkillChip skill={chip.skill} variant={chip.variant} />
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-t pt-5">
        <Link
          href={`/vagas/${job.id}`}
          className={buttonVariants({ size: "lg", className: "px-5" })}
        >
          Ver detalhes
        </Link>
        <a
          href={job.url}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants({ size: "lg", variant: "outline" })}
        >
          Abrir vaga
          <ArrowUpRight aria-hidden />
          <span className="sr-only">(abre em nova aba)</span>
        </a>
        <CloseJobButton jobId={job.id} />
      </div>
    </section>
  );
}

function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-10 text-center">
      <p className="font-medium">{title}</p>
      <p className="max-w-sm text-sm text-muted-foreground">{text}</p>
      {action}
    </div>
  );
}
