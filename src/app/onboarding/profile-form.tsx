"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { FileUp } from "lucide-react";
import { toast } from "sonner";
import { SectionLabel } from "@/components/section-label";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AddSkillInput, SkillChipList } from "@/components/skill-chips";
import { canonicalSkill } from "@/lib/skills/suggest";
import { cn } from "@/lib/utils";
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

// pointer-coarse = tela de toque: campos com 44 px (alvo de toque mínimo).
const inputClass = "h-10 pointer-coarse:h-11";
const selectClass =
  "h-10 pointer-coarse:h-11 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive";

export function ProfileForm({
  defaults,
  isEditing,
}: {
  defaults: ProfileFormDefaults;
  isEditing: boolean;
}) {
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
  const [fileName, setFileName] = useState<string | null>(null);

  // Não mostra na lista do CV o que já virou chip (ex.: adicionei à mão).
  const visibleCvItems = (cvItems ?? []).filter((item) => !hasSkill(skills, item.skill));
  const accepted = visibleCvItems.filter((i) => checked.includes(i.skill)).map((i) => i.skill);
  const rejected = visibleCvItems.filter((i) => !checked.includes(i.skill)).map((i) => i.skill);
  const finalSkills = [...skills, ...accepted];

  // Ao escolher o PDF, pede ao servidor só a prévia (nada é salvo ainda).
  function handleCvChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setFileName(file?.name ?? null);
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
    <form action={formAction} className="flex flex-col gap-6">
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card className="[--card-spacing:--spacing(5)]">
          <CardHeader>
            <SectionLabel>Sobre você</SectionLabel>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <Field label="Nome completo" name="fullName" error={errorFor("fullName")}>
              <Input
                id="fullName"
                name="fullName"
                defaultValue={defaults.fullName}
                required
                className={inputClass}
                aria-invalid={Boolean(errorFor("fullName"))}
              />
            </Field>

            <Field label="Título" optional name="headline" error={errorFor("headline")}>
              <Input
                id="headline"
                name="headline"
                defaultValue={defaults.headline}
                placeholder="Ex.: Dev front-end júnior"
                className={inputClass}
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
                  placeholder="frontend, fullstack"
                  required
                  className={inputClass}
                  aria-invalid={Boolean(errorFor("targetRoles"))}
                />
              </Field>

              <Field
                label="Cidades"
                optional
                hint="Separe por vírgula"
                name="locations"
                error={errorFor("locations")}
              >
                <Input
                  id="locations"
                  name="locations"
                  defaultValue={defaults.locations}
                  placeholder="São Paulo, Campinas"
                  className={inputClass}
                />
              </Field>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="[--card-spacing:--spacing(5)]">
            <CardHeader>
              <SectionLabel>Suas skills</SectionLabel>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <SkillChipList
                skills={skills}
                onRemove={(skill) => setSkills(skills.filter((s) => s !== skill))}
              />
              <AddSkillInput onAdd={addChip} />
              {errorFor("skills") && (
                <p className="text-xs text-destructive">{errorFor("skills")}</p>
              )}
            </CardContent>
          </Card>
          {/* O que vai para o servidor: chips + marcadas do CV, e as desmarcadas à parte.
              Chip removido e sugestão desmarcada vão para skills_dismissed (RN-S4). */}
          <input type="hidden" name="skills" value={finalSkills.join(", ")} />
          <input type="hidden" name="rejectedSkills" value={rejected.join(", ")} />

          <Card className="[--card-spacing:--spacing(5)]">
            <CardHeader>
              <SectionLabel>CV em PDF</SectionLabel>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {/* O <input type="file"> cobre a área inteira (invisível): clicar abre o
                  seletor e soltar um arquivo em cima funciona sem JavaScript extra. */}
              <label
                className={cn(
                  "relative flex items-center gap-3 rounded-lg border border-dashed border-input p-4 hover:bg-muted/50 focus-within:ring-3 focus-within:ring-ring/50",
                  errorFor("cv") && "border-destructive",
                )}
              >
                <FileUp aria-hidden className="size-5 shrink-0 text-primary" />
                <span className="flex flex-col gap-0.5">
                  <span className="font-medium">
                    {fileName ?? (defaults.hasCv ? "Seu CV atual já está salvo" : "Envie seu CV")}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {fileName
                      ? "Clique para escolher outro arquivo"
                      : defaults.hasCv
                        ? "Arraste outro PDF ou clique para trocar (máx. 4 MB)"
                        : "Arraste o PDF ou clique para escolher (máx. 4 MB)"}
                  </span>
                </span>
                <input
                  id="cv"
                  name="cv"
                  type="file"
                  accept="application/pdf"
                  onChange={handleCvChange}
                  required={!defaults.hasCv}
                  aria-invalid={Boolean(errorFor("cv"))}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
              </label>
              {errorFor("cv") && <p className="text-xs text-destructive">{errorFor("cv")}</p>}

              {previewing && <p className="text-muted-foreground">Lendo skills do CV…</p>}

              {cvItems !== null && (
                <fieldset className="flex flex-col gap-2 rounded-lg border p-3">
                  <legend className="px-1 font-medium">Skills encontradas no seu CV</legend>
                  {visibleCvItems.length === 0 ? (
                    <p className="text-muted-foreground">
                      {foundCount === 0
                        ? "Não encontramos skills no seu CV, adicione manualmente."
                        : "Todas as skills do seu CV já estão no seu perfil."}
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-x-4 gap-y-2">
                      {visibleCvItems.map(({ skill, previouslyRemoved }) => (
                        <label
                          key={skill}
                          className="flex items-center gap-1.5 pointer-coarse:min-h-11"
                        >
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
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Barra de ações. O aviso só aparece na edição: é aí que o saveProfile
          apaga as notas antigas para recalcular (no primeiro perfil, não há notas). */}
      <div className="flex flex-col gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10 sm:flex-row sm:items-center sm:justify-between">
        <p className={finalSkills.length === 0 ? "text-muted-foreground" : "text-score-mid"}>
          {finalSkills.length === 0
            ? "Adicione pelo menos uma skill para salvar."
            : isEditing && "Ao salvar, as notas das vagas são recalculadas com o novo perfil."}
        </p>
        <div className="flex gap-2 sm:shrink-0">
          {isEditing && (
            <Link
              href="/perfil"
              className={buttonVariants({
                variant: "ghost",
                className: "h-10 px-4 pointer-coarse:h-11",
              })}
            >
              Cancelar
            </Link>
          )}
          <Button
            type="submit"
            className="h-10 px-5 pointer-coarse:h-11"
            disabled={pending || previewing || finalSkills.length === 0}
          >
            {pending ? "Salvando…" : "Salvar perfil"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function Field({
  label,
  optional,
  hint,
  name,
  error,
  children,
}: {
  label: string;
  optional?: boolean;
  hint?: string;
  name: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name} className="flex flex-col items-start gap-0">
        {label}
        {optional && <span className="text-xs font-normal text-muted-foreground">opcional</span>}
      </Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
