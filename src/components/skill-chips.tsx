"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Lista de skills em "chips", com botão X para remover. Só visual:
// quem usa decide o que remover significa (server action no perfil,
// estado local no onboarding).
export function SkillChipList({
  skills,
  onRemove,
  disabled,
}: {
  skills: string[];
  onRemove?: (skill: string) => void;
  disabled?: boolean;
}) {
  if (skills.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhuma skill ainda.</p>;
  }
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Suas skills">
      {skills.map((skill) => (
        <li
          key={skill}
          className="flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-sm"
        >
          {skill}
          {onRemove && (
            <button
              type="button"
              aria-label={`Remover ${skill}`}
              disabled={disabled}
              onClick={() => onRemove(skill)}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

// Campo + botão "Adicionar". Usa <div> e não <form> porque no onboarding ele
// fica dentro do formulário do perfil (HTML não permite form dentro de form).
export function AddSkillInput({
  onAdd,
  disabled,
}: {
  onAdd: (skill: string) => void;
  disabled?: boolean;
}) {
  const [value, setValue] = useState("");

  function add() {
    const skill = value.trim();
    if (!skill) return;
    onAdd(skill);
    setValue("");
  }

  return (
    <div className="flex gap-2">
      <Input
        aria-label="Nova skill"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          // Enter adiciona a skill em vez de enviar o formulário inteiro.
          if (event.key === "Enter") {
            event.preventDefault();
            add();
          }
        }}
        placeholder="Adicionar skill"
        maxLength={50}
      />
      <Button type="button" variant="outline" disabled={disabled || !value.trim()} onClick={add}>
        Adicionar
      </Button>
    </div>
  );
}
