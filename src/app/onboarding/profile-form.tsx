"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveProfile, type SaveProfileState } from "./actions";

export type ProfileFormDefaults = {
  fullName: string;
  headline: string;
  seniority: string;
  targetRoles: string;
  skills: string;
  locations: string;
  workplacePref: string;
  hasCv: boolean;
};

const selectClass =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive";

export function ProfileForm({ defaults }: { defaults: ProfileFormDefaults }) {
  const [state, formAction, pending] = useActionState<SaveProfileState, FormData>(
    saveProfile,
    {},
  );

  // Mostra o erro geral num toast sempre que a action devolver um.
  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state]);

  const errorFor = (field: string) => state.fieldErrors?.[field]?.[0];

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <Field label="Nome completo" name="fullName" error={errorFor("fullName")}>
        <Input
          id="fullName"
          name="fullName"
          defaultValue={defaults.fullName}
          required
          aria-invalid={Boolean(errorFor("fullName"))}
        />
      </Field>

      <Field label="Título (opcional)" name="headline" error={errorFor("headline")}>
        <Input
          id="headline"
          name="headline"
          defaultValue={defaults.headline}
          placeholder="Ex.: Dev front-end júnior"
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Senioridade" name="seniority" error={errorFor("seniority")}>
          <select
            id="seniority"
            name="seniority"
            defaultValue={defaults.seniority}
            required
            className={selectClass}
          >
            <option value="" disabled>
              Escolha…
            </option>
            <option value="estagio">Estágio</option>
            <option value="junior">Júnior</option>
          </select>
        </Field>

        <Field label="Modelo de trabalho" name="workplacePref" error={errorFor("workplacePref")}>
          <select
            id="workplacePref"
            name="workplacePref"
            defaultValue={defaults.workplacePref}
            className={selectClass}
          >
            <option value="qualquer">Qualquer</option>
            <option value="remoto">Remoto</option>
            <option value="hibrido">Híbrido</option>
            <option value="presencial">Presencial</option>
          </select>
        </Field>
      </div>

      <Field
        label="Cargos que você busca"
        hint="Separe por vírgula"
        name="targetRoles"
        error={errorFor("targetRoles")}
      >
        <Input
          id="targetRoles"
          name="targetRoles"
          defaultValue={defaults.targetRoles}
          placeholder="frontend, fullstack, desenvolvedor"
          required
          aria-invalid={Boolean(errorFor("targetRoles"))}
        />
      </Field>

      <Field label="Suas skills" hint="Separe por vírgula" name="skills" error={errorFor("skills")}>
        <Input
          id="skills"
          name="skills"
          defaultValue={defaults.skills}
          placeholder="React, TypeScript, Node.js"
          required
          aria-invalid={Boolean(errorFor("skills"))}
        />
      </Field>

      <Field
        label="Cidades (opcional)"
        hint="Separe por vírgula"
        name="locations"
        error={errorFor("locations")}
      >
        <Input
          id="locations"
          name="locations"
          defaultValue={defaults.locations}
          placeholder="São Paulo, Campinas"
        />
      </Field>

      <Field
        label="CV em PDF"
        hint={defaults.hasCv ? "Opcional: envie só se quiser trocar (máx. 4 MB)" : "Máx. 4 MB"}
        name="cv"
        error={errorFor("cv")}
      >
        <Input
          id="cv"
          name="cv"
          type="file"
          accept="application/pdf"
          required={!defaults.hasCv}
          aria-invalid={Boolean(errorFor("cv"))}
        />
      </Field>

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Salvando…" : "Salvar perfil"}
      </Button>
    </form>
  );
}

function Field({
  label,
  hint,
  name,
  error,
  children,
}: {
  label: string;
  hint?: string;
  name: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
