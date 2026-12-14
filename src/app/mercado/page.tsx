import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { cn } from "cn";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { areasForRoles, computeSkillGaps, type SkillStat } from "@/lib/insights/gaps";
import { getMarketJobs } from "@/lib/insights/queries";
import type { JobArea } from "@/lib/insights/skills";
import { getMyProfile } from "@/lib/profile/queries";

export const metadata: Metadata = { title: "Mercado" };

const AREA_LABEL: Record<JobArea, string> = {
  frontend: "Front-end",
  backend: "Back-end",
  fullstack: "Full stack",
  dados: "Dados",
  mobile: "Mobile",
  outra: "Outras",
};

export default function MercadoPage() {
  return (
    <AppShell current="/mercado">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Mercado</h1>
          <p className="text-muted-foreground">
            Skills mais pedidas nas vagas de estágio e júnior dos últimos 30 dias.
          </p>
        </div>
        <Suspense fallback={<p className="text-muted-foreground">Calculando…</p>}>
          <MarketView />
        </Suspense>
      </div>
    </AppShell>
  );
}

async function MarketView() {
  const profile = await getMyProfile();
  if (!profile) redirect("/onboarding");

  const areas = areasForRoles(profile.targetRoles);
  const gaps = computeSkillGaps(await getMarketJobs(areas), profile.skills);
  const areaText = areas ? areas.map((a) => AREA_LABEL[a]).join(", ") : "todas as áreas";

  if (gaps.totalJobs === 0) {
    return (
      <p className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
        Ainda não há vagas recentes em {areaText}. Volte depois da próxima busca diária.
      </p>
    );
  }

  return (
    <>
      <p className="text-sm text-muted-foreground">
        Base: {gaps.totalJobs} vagas em {areaText} ({gaps.nacionalJobs} nacionais,{" "}
        {gaps.internacionalJobs} internacionais). As áreas vêm dos cargos do seu{" "}
        <Link href="/perfil" className="underline">
          perfil
        </Link>
        .
      </p>

      <Card>
        <CardHeader>
          <CardTitle>3 skills para estudar</CardTitle>
        </CardHeader>
        <CardContent>
          {gaps.toStudy.length === 0 ? (
            <p className="text-sm">Você já tem todas as skills que aparecem nessas vagas. 🎉</p>
          ) : (
            <ol className="flex flex-col gap-2 text-sm">
              {gaps.toStudy.map((s, i) => (
                <li key={s.skill} className="flex items-baseline gap-2">
                  <span className="font-semibold">{i + 1}.</span>
                  <span className="font-medium">{s.skill}</span>
                  <span className="text-muted-foreground">
                    aparece em {s.percent}% das vagas ({s.count})
                  </span>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Skills mais pedidas</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <SkillTable skills={gaps.skills} />
        </CardContent>
      </Card>
    </>
  );
}

function SkillTable({ skills }: { skills: SkillStat[] }) {
  return (
    <table className="w-full text-sm">
      <thead className="text-left text-xs text-muted-foreground">
        <tr>
          <th className="py-2 font-normal">Skill</th>
          <th className="py-2 text-right font-normal">Todas</th>
          <th className="py-2 text-right font-normal">Nacionais</th>
          <th className="py-2 text-right font-normal">Internacionais</th>
          <th className="py-2 pl-4 font-normal">Você</th>
        </tr>
      </thead>
      <tbody>
        {skills.map((s) => (
          <tr key={s.skill} className="border-t">
            <td className="py-2 font-medium">{s.skill}</td>
            <td className="py-2 text-right tabular-nums">{s.percent}%</td>
            <td className="py-2 text-right tabular-nums">{s.percentNacional}%</td>
            <td className="py-2 text-right tabular-nums">{s.percentInternacional}%</td>
            <td className="py-2 pl-4">
              <span
                className={cn(
                  "rounded-md px-1.5 py-0.5 text-xs",
                  s.hasSkill
                    ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {s.hasSkill ? "tem" : "falta"}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
