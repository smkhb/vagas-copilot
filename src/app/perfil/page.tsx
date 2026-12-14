import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { Suspense } from "react";
import { signOut } from "@/app/auth/actions";
import { AppShell } from "@/components/app-shell";
import { SectionLabel } from "@/components/section-label";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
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
      <Suspense fallback={<p className="text-muted-foreground">Carregando…</p>}>
        <ProfileView />
      </Suspense>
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
  const initial = profile.fullName.trim().charAt(0).toUpperCase();

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span
            aria-hidden
            className="flex size-14 shrink-0 items-center justify-center rounded-full bg-muted font-heading text-xl font-semibold"
          >
            {initial}
          </span>
          <div>
            <h1 className="font-heading text-[28px] leading-tight font-semibold tracking-tight">
              {profile.fullName}
            </h1>
            {profile.headline && (
              <p className="text-muted-foreground">{profile.headline}</p>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          {!profile.isDemo && (
            <Link
              href="/onboarding"
              className={buttonVariants({
                variant: "outline",
                className: "h-10 px-3.5 pointer-coarse:h-11",
              })}
            >
              Editar perfil
            </Link>
          )}
          <form action={signOut}>
            <Button type="submit" variant="ghost" className="h-10 px-3.5 pointer-coarse:h-11">
              Sair
            </Button>
          </form>
        </div>
      </div>

      {/* Duas colunas a partir de 1024 px: dados do perfil à esquerda, análise do CV à direita. */}
      <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <SectionLabel>Preferências</SectionLabel>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                <Preference label="Senioridade">
                  {SENIORITY_LABEL[profile.seniority]}
                </Preference>
                <Preference label="Modelo">
                  {WORKPLACE_LABEL[profile.workplacePref]}
                </Preference>
                <Preference label="Cargos">{profile.targetRoles.join(", ")}</Preference>
                <Preference label="Cidades">
                  {profile.locations.length > 0 ? profile.locations.join(", ") : "—"}
                </Preference>
              </dl>
            </CardContent>
          </Card>

          <SkillsCard
            skills={profile.skills}
            suggestions={suggestions}
            cvSkillCount={cvSkillCount}
            canEdit={!profile.isDemo}
          />

          <McpTokenCard
            hasToken={tokenInfo !== null}
            lastUsedAt={tokenInfo?.lastUsedAt?.toISOString() ?? null}
            canGenerate={!profile.isDemo}
          />
        </div>

        {profile.cvText ? (
          <CvAnalysisCard initial={profile.cvAnalysis} canAnalyze={!profile.isDemo}>
            {/* Texto longo recolhido por padrão. Renderizado aqui no servidor e
                passado como children para o card (client) só decidir o lugar. */}
            <details className="group">
              <summary className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-input px-3.5 text-sm hover:bg-accent pointer-coarse:h-11 [&::-webkit-details-marker]:hidden">
                Ver texto extraído do CV
                <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
              </summary>
              <pre className="mt-3 max-h-96 overflow-auto rounded-lg bg-muted p-4 font-sans text-sm whitespace-pre-wrap">
                {profile.cvText}
              </pre>
            </details>
          </CvAnalysisCard>
        ) : (
          <Card>
            <CardHeader>
              <SectionLabel>Análise do CV</SectionLabel>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Nenhum CV enviado ainda.{" "}
                {!profile.isDemo && (
                  <Link href="/onboarding" className="text-foreground underline">
                    Enviar agora
                  </Link>
                )}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}

function Preference({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}
