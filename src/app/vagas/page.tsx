import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSavedJobIds } from "@/lib/applications/queries";
import { parseJobFilters, type JobFilters } from "@/lib/matching/filters";
import {
  countMatches,
  getRankedJobs,
  type RankedJob,
} from "@/lib/matching/queries";
import { getMyProfile } from "@/lib/profile/queries";
import { AddJobDialog } from "./add-job-dialog";
import { AddedByYouBadge } from "./added-by-you-badge";
import { CloseJobButton } from "./close-job-button";
import { SaveJobButton } from "./save-job-button";
import { ScoreNowButton } from "./score-now-button";

export const metadata: Metadata = { title: "Vagas" };

export default function VagasPage(props: PageProps<"/vagas">) {
  return (
    <AppShell current="/vagas">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Vagas para você
          </h1>
          <p className="text-muted-foreground">
            Ordenadas pela nota de aderência ao seu perfil.
          </p>
        </div>

        {/* Ler a URL e o banco é dinâmico: fica dentro de um Suspense. */}
        <Suspense
          fallback={<p className="text-muted-foreground">Carregando vagas…</p>}
        >
          <JobList searchParams={props.searchParams} />
        </Suspense>
      </div>
    </AppShell>
  );
}

async function JobList({
  searchParams,
}: {
  searchParams: PageProps<"/vagas">["searchParams"];
}) {
  const profile = await getMyProfile();
  if (!profile) redirect("/onboarding");

  const filters = parseJobFilters(await searchParams);
  const [jobs, total, savedIds] = await Promise.all([
    getRankedJobs(profile.id, filters),
    countMatches(profile.id),
    getSavedJobIds(profile.id),
  ]);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <FilterForm filters={filters} />
        {!profile.isDemo && (
          <div className="flex flex-wrap gap-2">
            <AddJobDialog />
            {total > 0 && <ScoreNowButton />}
          </div>
        )}
      </div>

      {total === 0 ? (
        <EmptyState
          title="Ainda não há notas para você"
          text="As vagas recebem nota uma vez por dia. Se acabou de criar ou editar o perfil, calcule agora."
          action={<ScoreNowButton variant="default" />}
        />
      ) : jobs.length === 0 ? (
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
        <ul className="flex flex-col gap-4">
          {jobs.map((job) => (
            <li key={job.id}>
              <JobCard
                job={job}
                saved={savedIds.has(job.id)}
                addedByMe={job.addedBy === profile.id}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

const selectClass =
  "h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

// Formulário GET comum: ao enviar, o navegador põe os filtros na URL
// (/vagas?fonte=gupy&min=70). Não precisa de JavaScript nem de estado.
function FilterForm({ filters }: { filters: JobFilters }) {
  return (
    <form className="flex flex-wrap items-end gap-3" action="/vagas">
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
      <Button type="submit" variant="secondary">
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

// Verde para nota alta, amarelo para média, cinza para baixa.
function scoreClass(score: number): string {
  if (score >= 80)
    return "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200";
  if (score >= 60)
    return "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200";
  return "bg-muted text-muted-foreground";
}

function JobCard({
  job,
  saved,
  addedByMe,
}: {
  job: RankedJob;
  saved: boolean;
  addedByMe: boolean;
}) {
  const details = [
    job.company,
    job.location,
    job.workplaceType ? WORKPLACE_LABEL[job.workplaceType] : null,
    job.isInternational ? "Internacional" : null,
  ].filter(Boolean);

  return (
    <Card>
      <CardHeader className="flex flex-row items-start gap-4">
        <div
          className={`flex size-12 shrink-0 items-center justify-center rounded-lg text-lg font-semibold ${scoreClass(job.score)}`}
          aria-label={`Nota ${job.score} de 100`}
        >
          {job.score}
        </div>
        <div className="min-w-0 flex-1">
          <CardTitle className="leading-snug">
            <Link href={`/vagas/${job.id}`} className="hover:underline">
              {job.title}
            </Link>
          </CardTitle>
          <p className="text-sm text-muted-foreground">{details.join(" · ")}</p>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        <ul className="list-disc space-y-1 pl-5">
          {job.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
        {job.missingSkills.length > 0 && (
          <p>
            <span className="text-muted-foreground">Faltam: </span>
            {job.missingSkills.join(", ")}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {addedByMe ? (
            <AddedByYouBadge />
          ) : (
            <span className="text-xs text-muted-foreground capitalize">
              {job.source}
            </span>
          )}
          <div className="flex flex-wrap gap-2">
            <SaveJobButton jobId={job.id} saved={saved} />
            <CloseJobButton jobId={job.id} />
            <Link
              href={`/vagas/${job.id}`}
              className={buttonVariants({ size: "sm", variant: "outline" })}
            >
              Detalhes e carta
            </Link>
            <a
              href={job.url}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ size: "sm" })}
            >
              Abrir vaga
            </a>
          </div>
        </div>
      </CardContent>
    </Card>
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
