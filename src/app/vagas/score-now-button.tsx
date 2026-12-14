"use client";

import { RefreshCw } from "lucide-react";
import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { scoreNow, type ScoreNowState } from "./actions";

export function ScoreNowButton({ variant = "outline" }: { variant?: "default" | "outline" }) {
  const [state, formAction, pending] = useActionState<ScoreNowState>(scoreNow, {});

  // Mostra o resultado da action num toast.
  useEffect(() => {
    if (state.error) toast.error(state.error);
    if (state.message) toast.success(state.message);
  }, [state]);

  return (
    <form action={formAction}>
      <Button type="submit" size="lg" variant={variant} disabled={pending}>
        <RefreshCw aria-hidden />
        {pending ? "Calculando… (pode levar 1–2 min)" : "Calcular notas"}
      </Button>
    </form>
  );
}
