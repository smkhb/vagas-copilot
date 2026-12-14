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
          className="flex items-center gap-1 rounded-full bg-muted py-1 pr-1.5 pl-2.5 text-xs font-medium"
        >
          {skill}
          {onRemove && (
            <button
              type="button"
              aria-label={`Remover ${skill}`}
              disabled={disabled}
              onClick={() => onRemove(skill)}
              className="-my-1 flex items-center justify-center rounded-full p-1 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:size-11 pointer-coarse:-my-3.5"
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
        className="h-10 pointer-coarse:h-11"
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
      <Button type="button" variant="outline" className="h-10 px-3.5 pointer-coarse:h-11" disabled={disabled || !value.trim()} onClick={add}>
        Adicionar
      </Button>
    </div>
  );
}
