import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { getMyProfile } from "@/lib/profile/queries";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Seu perfil" };

export default function OnboardingPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1056px] flex-col gap-6 p-6 sm:py-10">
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
  // Com perfil: é a tela "Editar perfil" (o "Editar" do /perfil leva para cá).
  const isEditing = profile !== null;

  return (
    <>
      <div className="flex flex-col gap-3">
        {isEditing && (
          <Link
            href="/perfil"
            className="inline-flex w-fit items-center gap-1 rounded-sm text-sm text-muted-foreground hover:text-foreground pointer-coarse:min-h-11"
          >
            <ArrowLeft aria-hidden className="size-4" />
            Perfil
          </Link>
        )}
        <div>
          <h1 className="font-heading text-[28px] font-semibold tracking-tight">
            {isEditing ? "Editar perfil" : "Seu perfil"}
          </h1>
          <p className="text-muted-foreground">
            Usamos esses dados para encontrar e dar nota às vagas.
          </p>
        </div>
      </div>
      <ProfileForm
        isEditing={isEditing}
        defaults={{
          fullName: profile?.fullName ?? "",
          headline: profile?.headline ?? "",
          seniority: profile?.seniority ?? "",
          targetRoles: profile?.targetRoles.join(", ") ?? "",
          skills: profile?.skills ?? [],
          locations: profile?.locations.join(", ") ?? "",
          workplacePref: profile?.workplacePref ?? "qualquer",
          hasCv: Boolean(profile?.cvText),
        }}
      />
    </>
  );
}
