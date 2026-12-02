"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { saveJob } from "@/app/candidaturas/actions";
import { Button } from "@/components/ui/button";

// Botão "Salvar" dos cards de /vagas: cria a candidatura com status "salva".
export function SaveJobButton({ jobId, saved }: { jobId: string; saved: boolean }) {
  const [isSaved, setIsSaved] = useState(saved);
  const [pending, startTransition] = useTransition();

  if (isSaved) {
    return (
      <Button size="sm" variant="ghost" disabled>
        Salva ✓
      </Button>
    );
  }

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await saveJob(jobId);
          if (!result.ok) return void toast.error(result.error);
          setIsSaved(true);
          toast.success("Vaga salva em Candidaturas");
        })
      }
    >
      Salvar
    </Button>
  );
}
