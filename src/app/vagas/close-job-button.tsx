"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { updateStatus } from "@/app/candidaturas/actions";
import { Button } from "@/components/ui/button";

// Botão "Marcar como fechada" da prévia de /vagas (§12.7): arquiva a vaga.
// A action chama revalidatePath("/vagas"), então a página é renderizada de novo
// sem esta vaga. Dá para reabrir em /candidaturas, na seção "Fechadas".
export function CloseJobButton({ jobId }: { jobId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size="lg"
      variant="outline"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await updateStatus(jobId, "fechada");
          if (!result.ok) return void toast.error(result.error);
          toast.success("Vaga fechada. Para reabrir, veja \"Fechadas\" em Candidaturas.");
        })
      }
    >
      {pending ? "Fechando…" : "Marcar como fechada"}
    </Button>
  );
}
