import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { signOut } from "@/app/auth/actions";
import { AppShell } from "@/components/app-shell";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getTokenInfo } from "@/lib/mcp/tokens";
import { getMyProfile } from "@/lib/profile/queries";
import { extractSkills } from "@/lib/insights/skills";
import { suggestSkills } from "@/lib/skills/suggest";
import { CvAnalysisCard } from "./cv-analysis-card";
import { McpTokenCard } from "./mcp-token-card";
import { SkillsCard } from "./skills-card";

export const metadata: Metadata = { title: "Perfil" };

const SENIORITY_LABEL = { estagio: "Estágio", junior: "Júnior" } as const;
const WORKPLACE_LABEL = {
  remoto: "Remoto",
  hibrido: "Híbrido",
  presencial: "Presencial",
  qualquer: "Qualquer",
} as const;

export default function PerfilPage() {
  return (
    <AppShell current="/perfil">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <Suspense fallback={<p className="text-muted-foreground">Carregando…</p>}>
          <ProfileView />
        </Suspense>
      </div>
    </AppShell>
  );
}

async function ProfileView() {
  const profile = await getMyProfile();
  if (!profile) redirect("/onboarding");
  const tokenInfo = await getTokenInfo(profile.id);
  // Sugestões não são salvas: calculadas na hora a partir do CV (§12.1).
  const cvSkillCount = profile.cvText ? extractSkills(profile.cvText).length : 0;
  const suggestions = profile.cvText
    ? suggestSkills(profile.cvText, profile.skills, profile.skillsDismissed)
    : [];

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {profile.fullName}
          </h1>
          {profile.headline && (
            <p className="text-muted-foreground">{profile.headline}</p>
          )}
        </div>
        <div className="flex gap-2">
          {!profile.isDemo && (
            <Link
              href="/onboarding"
              className={buttonVariants({ variant: "outline" })}
            >
              Editar
            </Link>
          )}
          <form action={signOut}>
            <Button type="submit" variant="ghost">
              Sair
            </Button>
          </form>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Preferências</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-3 text-sm sm:grid-cols-[10rem_1fr]">
            <dt className="text-muted-foreground">Senioridade</dt>
            <dd>{SENIORITY_LABEL[profile.seniority]}</dd>
            <dt className="text-muted-foreground">Modelo de trabalho</dt>
            <dd>{WORKPLACE_LABEL[profile.workplacePref]}</dd>
            <dt className="text-muted-foreground">Cargos</dt>
            <dd>{profile.targetRoles.join(", ")}</dd>
            <dt className="text-muted-foreground">Cidades</dt>
            <dd>
              {profile.locations.length > 0
                ? profile.locations.join(", ")
                : "—"}
            </dd>
          </dl>
        </CardContent>
      </Card>

      <SkillsCard
        skills={profile.skills}
        suggestions={suggestions}
        cvSkillCount={cvSkillCount}
        canEdit={!profile.isDemo}
      />

      {profile.cvText && (
        <CvAnalysisCard
          initial={profile.cvAnalysis}
          canAnalyze={!profile.isDemo}
        />
      )}

      <McpTokenCard
        hasToken={tokenInfo !== null}
        lastUsedAt={tokenInfo?.lastUsedAt?.toISOString() ?? null}
        canGenerate={!profile.isDemo}
      />

      <Card>
        <CardHeader>
          <CardTitle>Texto extraído do CV</CardTitle>
        </CardHeader>
        <CardContent>
          {profile.cvText ? (
            <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-4 font-sans text-sm">
              {profile.cvText}
            </pre>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhum CV enviado ainda.{" "}
              <Link href="/onboarding" className="underline">
                Enviar agora
              </Link>
            </p>
          )}
        </CardContent>
      </Card>
    </>
  );
}
