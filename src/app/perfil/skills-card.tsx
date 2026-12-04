"use client";

import { useState, useTransition } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
  const [newSkill, setNewSkill] = useState("");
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

  function add(event: React.FormEvent) {
    event.preventDefault();
    run(() => addSkillManually(newSkill), () => setNewSkill(""));
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Skills</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <ul className="flex flex-wrap gap-2" aria-label="Suas skills">
          {skills.map((skill) => (
            <li
              key={skill}
              className="flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-sm"
            >
              {skill}
              {canEdit && (
                <button
                  type="button"
                  aria-label={`Remover ${skill}`}
                  disabled={isPending}
                  onClick={() => run(() => removeSkillFromProfile(skill))}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>

        {canEdit && suggestions.length > 0 && (
          <fieldset className="flex flex-col gap-3 rounded-lg border p-3">
            <legend className="px-1 text-sm font-medium">Encontradas no seu CV</legend>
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
            <p className="text-xs text-muted-foreground">
              As desmarcadas não serão sugeridas de novo.
            </p>
            <Button type="button" size="sm" className="self-start" disabled={isPending} onClick={confirm}>
              Confirmar
            </Button>
          </fieldset>
        )}

        {canEdit && suggestions.length === 0 && cvSkillCount > 0 && (
          <p className="text-sm text-muted-foreground">{ALL_SKILLS_IN_PROFILE}</p>
        )}

        {canEdit && (
          <form onSubmit={add} className="flex gap-2">
            <Input
              aria-label="Nova skill"
              value={newSkill}
              onChange={(event) => setNewSkill(event.target.value)}
              placeholder="Adicionar skill"
              maxLength={50}
            />
            <Button type="submit" variant="outline" disabled={isPending || !newSkill.trim()}>
              Adicionar
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
