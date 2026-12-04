"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { splitList } from "@/lib/profile/schema";
import { ALL_SKILLS_IN_PROFILE } from "@/lib/skills/suggest";
import { previewCvSkills, saveProfile, type SaveProfileState } from "./actions";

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

  // Skills (§12.1): o que eu digito + as sugestões do CV que deixo marcadas.
  const [typedSkills, setTypedSkills] = useState(defaults.skills);
  const [suggestions, setSuggestions] = useState<string[] | null>(null);
  const [foundCount, setFoundCount] = useState(0);
  const [unchecked, setUnchecked] = useState<string[]>([]);
  const [previewing, startPreview] = useTransition();

  const accepted = (suggestions ?? []).filter((skill) => !unchecked.includes(skill));
  const rejected = (suggestions ?? []).filter((skill) => unchecked.includes(skill));
  const allSkills = [...splitList(typedSkills), ...accepted].join(", ");

  // Ao escolher o PDF, pede ao servidor só as sugestões (nada é salvo ainda).
  function handleCvChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setSuggestions(null);
    setUnchecked([]);
    if (!file) return;

    const data = new FormData();
    data.set("cv", file);
    startPreview(async () => {
      const result = await previewCvSkills(data);
      if (result.ok) {
        // Não sugere o que já está digitado no campo.
        const typed = splitList(typedSkills).map((s) => s.toLowerCase());
        setSuggestions(result.suggestions.filter((s) => !typed.includes(s.toLowerCase())));
        setFoundCount(result.foundCount);
      } else {
        toast.error(result.error);
      }
    });
  }

  function toggle(skill: string) {
    setUnchecked((current) =>
      current.includes(skill) ? current.filter((s) => s !== skill) : [...current, skill],
    );
  }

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

      <Field
        label={suggestions?.length ? "Outras skills" : "Suas skills"}
        hint="Separe por vírgula"
        name="skills"
        error={errorFor("skills")}
      >
        <Input
          id="skills"
          value={typedSkills}
          onChange={(event) => setTypedSkills(event.target.value)}
          placeholder="React, TypeScript, Node.js"
          required={accepted.length === 0}
          aria-invalid={Boolean(errorFor("skills"))}
        />
      </Field>
      {/* O que vai para o servidor: digitadas + marcadas, e as desmarcadas à parte. */}
      <input type="hidden" name="skills" value={allSkills} />
      <input type="hidden" name="rejectedSkills" value={rejected.join(", ")} />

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
          onChange={handleCvChange}
          required={!defaults.hasCv}
          aria-invalid={Boolean(errorFor("cv"))}
        />
      </Field>

      {suggestions !== null && (
        <fieldset className="flex flex-col gap-2 rounded-lg border p-3">
          <legend className="px-1 text-sm font-medium">Skills encontradas no seu CV</legend>
          {suggestions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {foundCount === 0
                ? "Não encontramos skills no seu CV, adicione manualmente."
                : ALL_SKILLS_IN_PROFILE}
            </p>
          ) : (
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {suggestions.map((skill) => (
                <label key={skill} className="flex items-center gap-1.5 text-sm">
                  <input
                    type="checkbox"
                    checked={!unchecked.includes(skill)}
                    onChange={() => toggle(skill)}
                  />
                  {skill}
                </label>
              ))}
            </div>
          )}
        </fieldset>
      )}

      {previewing && <p className="text-sm text-muted-foreground">Lendo skills do CV…</p>}

      <Button type="submit" size="lg" disabled={pending || previewing}>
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
