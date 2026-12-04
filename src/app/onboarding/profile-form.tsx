"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AddSkillInput, SkillChipList } from "@/components/skill-chips";
import { canonicalSkill } from "@/lib/skills/suggest";
import { previewCvSkills, saveProfile, type SaveProfileState } from "./actions";

export type ProfileFormDefaults = {
  fullName: string;
  headline: string;
  seniority: string;
  targetRoles: string;
  skills: string[];
  locations: string;
  workplacePref: string;
  hasCv: boolean;
};

type CvItem = { skill: string; previouslyRemoved: boolean };

// Mesma skill sem diferenciar maiúsculas ("react" e "React").
function hasSkill(list: string[], skill: string): boolean {
  return list.some((item) => item.toLowerCase() === skill.toLowerCase());
}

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

  // Skills (§12.1): os chips são as skills do perfil; a lista do CV traz
  // sugestões (marcadas) e skills que eu tinha removido (desmarcadas, RN-S4).
  const [skills, setSkills] = useState(defaults.skills);
  const [cvItems, setCvItems] = useState<CvItem[] | null>(null);
  const [foundCount, setFoundCount] = useState(0);
  const [checked, setChecked] = useState<string[]>([]);
  const [previewing, startPreview] = useTransition();

  // Não mostra na lista do CV o que já virou chip (ex.: adicionei à mão).
  const visibleCvItems = (cvItems ?? []).filter((item) => !hasSkill(skills, item.skill));
  const accepted = visibleCvItems.filter((i) => checked.includes(i.skill)).map((i) => i.skill);
  const rejected = visibleCvItems.filter((i) => !checked.includes(i.skill)).map((i) => i.skill);
  const finalSkills = [...skills, ...accepted];

  // Ao escolher o PDF, pede ao servidor só a prévia (nada é salvo ainda).
  function handleCvChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setCvItems(null);
    setChecked([]);
    if (!file) return;

    const data = new FormData();
    data.set("cv", file);
    startPreview(async () => {
      const result = await previewCvSkills(data);
      if (!result.ok) return void toast.error(result.error);
      setCvItems([
        ...result.suggested.map((skill) => ({ skill, previouslyRemoved: false })),
        ...result.previouslyRemoved.map((skill) => ({ skill, previouslyRemoved: true })),
      ]);
      setChecked(result.suggested); // sugestões novas vêm marcadas; removidas antes, não
      setFoundCount(result.foundCount);
    });
  }

  function toggle(skill: string) {
    setChecked((current) =>
      current.includes(skill) ? current.filter((s) => s !== skill) : [...current, skill],
    );
  }

  function addChip(input: string) {
    const skill = canonicalSkill(input);
    if (!hasSkill(skills, skill)) setSkills([...skills, skill]);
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

      <div className="flex flex-col gap-1.5">
        <Label>Suas skills</Label>
        <SkillChipList
          skills={skills}
          onRemove={(skill) => setSkills(skills.filter((s) => s !== skill))}
        />
        <AddSkillInput onAdd={addChip} />
        {errorFor("skills") && (
          <p className="text-xs text-destructive">{errorFor("skills")}</p>
        )}
      </div>
      {/* O que vai para o servidor: chips + marcadas do CV, e as desmarcadas à parte.
          Chip removido e sugestão desmarcada vão para skills_dismissed (RN-S4). */}
      <input type="hidden" name="skills" value={finalSkills.join(", ")} />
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

      {cvItems !== null && (
        <fieldset className="flex flex-col gap-2 rounded-lg border p-3">
          <legend className="px-1 text-sm font-medium">Skills encontradas no seu CV</legend>
          {visibleCvItems.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {foundCount === 0
                ? "Não encontramos skills no seu CV, adicione manualmente."
                : "Todas as skills do seu CV já estão no seu perfil."}
            </p>
          ) : (
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {visibleCvItems.map(({ skill, previouslyRemoved }) => (
                <label key={skill} className="flex items-center gap-1.5 text-sm">
                  <input
                    type="checkbox"
                    checked={checked.includes(skill)}
                    onChange={() => toggle(skill)}
                  />
                  {skill}
                  {previouslyRemoved && (
                    <span className="text-xs text-muted-foreground">(removida antes)</span>
                  )}
                </label>
              ))}
            </div>
          )}
        </fieldset>
      )}

      {previewing && <p className="text-sm text-muted-foreground">Lendo skills do CV…</p>}

      {finalSkills.length === 0 && (
        <p className="text-sm text-muted-foreground">Adicione pelo menos uma skill para salvar.</p>
      )}

      <Button
        type="submit"
        size="lg"
        disabled={pending || previewing || finalSkills.length === 0}
      >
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
