"use client";

import { Bookmark, BookmarkCheck } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { saveJob } from "@/app/candidaturas/actions";
import { Button } from "@/components/ui/button";

// Botão de salvar dos cards de /vagas: cria a candidatura com status "salva".
// É só um ícone (marcador), então o nome vem do aria-label e do title.
export function SaveJobButton({ jobId, saved }: { jobId: string; saved: boolean }) {
  const [isSaved, setIsSaved] = useState(saved);
  const [pending, startTransition] = useTransition();

  if (isSaved) {
    return (
      <Button
        size="icon-lg"
        variant="outline"
        disabled
        aria-label="Vaga salva"
        title="Vaga salva em Candidaturas"
        className="relative z-10 text-primary disabled:opacity-100"
      >
        <BookmarkCheck aria-hidden />
      </Button>
    );
  }

  return (
    <Button
      size="icon-lg"
      variant="outline"
      disabled={pending}
      aria-label="Salvar vaga"
      title="Salvar em Candidaturas"
      className="relative z-10"
      onClick={() =>
        startTransition(async () => {
          const result = await saveJob(jobId);
          if (!result.ok) return void toast.error(result.error);
          setIsSaved(true);
          toast.success("Vaga salva em Candidaturas");
        })
      }
    >
      <Bookmark aria-hidden />
    </Button>
  );
}
