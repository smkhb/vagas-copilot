import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getMyProfile } from "@/lib/profile/queries";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Seu perfil" };

export default function OnboardingPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 p-6 sm:py-12">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Seu perfil</h1>
        <p className="text-muted-foreground">
          Usamos esses dados para encontrar e ranquear vagas para você.
        </p>
      </div>
      {/* O formulário depende da sessão (cookies), então carrega dentro de um Suspense. */}
      <Suspense fallback={<p className="text-muted-foreground">Carregando…</p>}>
        <OnboardingForm />
      </Suspense>
    </main>
  );
}

async function OnboardingForm() {
  const profile = await getMyProfile();
  // O perfil demo é compartilhado: ninguém edita.
  if (profile?.isDemo) redirect("/perfil");

  return (
    <ProfileForm
      defaults={{
        fullName: profile?.fullName ?? "",
        headline: profile?.headline ?? "",
        seniority: profile?.seniority ?? "",
        targetRoles: profile?.targetRoles.join(", ") ?? "",
        skills: profile?.skills.join(", ") ?? "",
        locations: profile?.locations.join(", ") ?? "",
        workplacePref: profile?.workplacePref ?? "qualquer",
        hasCv: Boolean(profile?.cvText),
      }}
    />
  );
}
