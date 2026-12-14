import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { AppShell } from "@/components/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getJobDetail } from "@/lib/applications/queries";
import { requireUser } from "@/lib/auth";
import { getMyProfile } from "@/lib/profile/queries";
import { getMyJobResearch } from "@/lib/research/queries";
import { ApplicationPanel } from "./application-panel";
import { ResearchPanel } from "./research-panel";
import { AddedByYouBadge } from "../added-by-you-badge";

export const metadata: Metadata = { title: "Detalhe da vaga" };

export default function VagaPage(props: PageProps<"/vagas/[id]">) {
  return (
    <AppShell current="/vagas">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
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

  const info = [
    job.company,
    job.location,
    job.workplaceType ? WORKPLACE_LABEL[job.workplaceType] : null,
    job.isInternational ? "Internacional" : null,
  ].filter(Boolean);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{job.title}</h1>
          <p className="text-muted-foreground">{info.join(" · ")}</p>
          {job.addedBy === user.id && (
            <div className="mt-2">
              <AddedByYouBadge />
            </div>
          )}
        </div>
        <a
          href={job.url}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants()}
        >
          Abrir vaga
        </a>
      </div>

      {match ? (
        <Card>
          <CardHeader>
            <CardTitle>Nota {match.score}/100</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <ul className="list-disc space-y-1 pl-5">
              {match.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
            {match.missingSkills.length > 0 && (
              <p>
                <span className="text-muted-foreground">
                  Skills que faltam:{" "}
                </span>
                {match.missingSkills.join(", ")}
              </p>
            )}
          </CardContent>
        </Card>
      ) : (
        <p className="text-sm text-muted-foreground">
          Esta vaga ainda não tem nota para você.
        </p>
      )}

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
        canGenerate={!profile?.isDemo}
      />

      <ApplicationPanel
        jobId={job.id}
        status={application?.status ?? null}
        fitSummary={application?.fitSummary ?? null}
        coverLetter={application?.coverLetter ?? null}
        notes={application?.notes ?? null}
        tailoredCv={application?.tailoredCv ?? null}
        projectUrl={application?.projectUrl ?? null}
        canGenerate={!profile?.isDemo}
      />

      <Card>
        <CardHeader>
          <CardTitle>Descrição</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="max-h-[32rem] overflow-auto whitespace-pre-wrap text-sm">
            {job.description}
          </p>
        </CardContent>
      </Card>
    </>
  );
}
