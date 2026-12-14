import type { Metadata } from "next";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { AppShell } from "@/components/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getJobDetail } from "@/lib/applications/queries";
import { requireUser } from "@/lib/auth";
import { getMyProfile } from "@/lib/profile/queries";
import { getMyJobResearch } from "@/lib/research/queries";
import { AddedByYouBadge } from "../added-by-you-badge";
import { JobWorkspace } from "./job-workspace";
import { ResearchPanel } from "./research-panel";
import { ScoreCard } from "./score-card";

export const metadata: Metadata = { title: "Detalhe da vaga" };

export default function VagaPage(props: PageProps<"/vagas/[id]">) {
  return (
    <AppShell current="/vagas">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <Suspense
          fallback={<p className="text-muted-foreground">Carregando vaga…</p>}
        >
          <JobDetailView params={props.params} />
        </Suspense>
      </div>
    </AppShell>
  );
}

const WORKPLACE_LABEL: Record<string, string> = {
  remoto: "Remoto",
  hibrido: "Híbrido",
  presencial: "Presencial",
};

async function JobDetailView({
  params,
}: {
  params: PageProps<"/vagas/[id]">["params"];
}) {
  const user = await requireUser();
  const { id } = await params;
  // O id vem da URL: se não for um uuid, nem consulta o banco.
  if (!z.uuid().safeParse(id).success) notFound();

  const [detail, profile, research] = await Promise.all([
    getJobDetail(user.id, id),
    getMyProfile(),
    getMyJobResearch(user.id, id),
  ]);
  // Vaga invisível → 404, e a pesquisa nem é mostrada (RN-P5).
  if (!detail) notFound();
  const { job, match, application } = detail;
  const canGenerate = !profile?.isDemo;

  const info = [
    job.company,
    job.location,
    job.workplaceType ? WORKPLACE_LABEL[job.workplaceType] : null,
    job.isInternational ? "Internacional" : null,
  ].filter(Boolean);

  return (
    <>
      <header className="flex flex-col gap-3">
        <Link
          href="/vagas"
          className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Vagas
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="font-heading text-[28px] leading-tight font-semibold tracking-tight">
              {job.title}
            </h1>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
              {info.join(" · ")}
              {job.addedBy === user.id && <AddedByYouBadge />}
            </p>
          </div>
          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            Abrir vaga
            <ArrowUpRight aria-hidden data-icon="inline-end" />
            <span className="sr-only">(abre em nova aba)</span>
          </a>
        </div>
      </header>

      <JobWorkspace
        jobId={job.id}
        status={application?.status ?? null}
        appliedAt={application?.appliedAt?.toISOString() ?? null}
        fitSummary={application?.fitSummary ?? null}
        coverLetter={application?.coverLetter ?? null}
        notes={application?.notes ?? null}
        tailoredCv={application?.tailoredCv ?? null}
        projectUrl={application?.projectUrl ?? null}
        canGenerate={canGenerate}
        scoreCard={<ScoreCard match={match} />}
        research={
          <ResearchPanel
            jobId={job.id}
            company={job.company}
            research={
              research && {
                mode: research.mode,
                result: research.result,
                sources: research.sources,
                updatedAt: research.updatedAt.toISOString(),
              }
            }
            canGenerate={canGenerate}
          />
        }
        description={
          <Card>
            <CardContent>
              <h2 className="sr-only">Descrição</h2>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{job.description}</p>
            </CardContent>
          </Card>
        }
      />
    </>
  );
}
