"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SectionLabel } from "@/components/section-label";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { AddSkillInput, SkillChipList } from "@/components/skill-chips";
import { ALL_SKILLS_IN_PROFILE } from "@/lib/skills/suggest";
import {
  addSkillManually,
  confirmSuggestedSkills,
  removeSkillFromProfile,
  type SkillActionResult,
} from "./actions";

// Card de skills (§12.1): minhas skills (com remover), sugestões do CV
// (marcadas por padrão, com "Confirmar") e campo para adicionar à mão.
// As sugestões vêm calculadas do servidor; canEdit = false no modo demo.
export function SkillsCard({
  skills,
  suggestions,
  cvSkillCount,
  canEdit,
}: {
  skills: string[];
  suggestions: string[];
  cvSkillCount: number;
  canEdit: boolean;
}) {
  const [unchecked, setUnchecked] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  // Roda uma action e mostra o erro, se houver. A página recarrega os dados sozinha
  // (revalidatePath), então não precisamos atualizar as listas aqui.
  function run(action: () => Promise<SkillActionResult>, onSuccess?: () => void) {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) return void toast.error(result.error);
      onSuccess?.();
    });
  }

  function toggle(skill: string) {
    setUnchecked((current) =>
      current.includes(skill) ? current.filter((s) => s !== skill) : [...current, skill],
    );
  }

  function confirm() {
    const accepted = suggestions.filter((s) => !unchecked.includes(s));
    const rejected = suggestions.filter((s) => unchecked.includes(s));
    run(() => confirmSuggestedSkills(accepted, rejected), () => setUnchecked([]));
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <SectionLabel>Skills</SectionLabel>
        <span className="text-xs text-muted-foreground tabular-nums">
          {skills.length}
          <span className="sr-only"> skills</span>
        </span>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <SkillChipList
          skills={skills}
          disabled={isPending}
          onRemove={canEdit ? (skill) => run(() => removeSkillFromProfile(skill)) : undefined}
        />

        {canEdit && suggestions.length > 0 && (
          <fieldset className="flex flex-col gap-3 rounded-lg border border-dashed p-3">
            <legend className="px-1 text-sm font-medium">Encontradas no seu CV</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {suggestions.map((skill) => (
                <label key={skill} className="flex items-center gap-1.5 text-sm pointer-coarse:min-h-11">
                  <input
                    type="checkbox"
                    checked={!unchecked.includes(skill)}
                    onChange={() => toggle(skill)}
                  />
                  {skill}
                </label>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              As desmarcadas saem desta lista. Se você enviar o CV de novo, elas voltam desmarcadas.
            </p>
            <Button type="button" className="h-10 self-start px-3.5 pointer-coarse:h-11" disabled={isPending} onClick={confirm}>
              Confirmar
            </Button>
          </fieldset>
        )}

        {canEdit && suggestions.length === 0 && cvSkillCount > 0 && (
          <p className="text-sm text-muted-foreground">{ALL_SKILLS_IN_PROFILE}</p>
        )}

        {canEdit && (
          <AddSkillInput
            disabled={isPending}
            onAdd={(skill) => run(() => addSkillManually(skill))}
          />
        )}
      </CardContent>
    </Card>
  );
}
