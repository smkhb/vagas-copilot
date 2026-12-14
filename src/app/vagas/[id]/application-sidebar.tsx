"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { saveTexts, updateStatus } from "@/app/candidaturas/actions";
import { SectionLabel } from "@/components/section-label";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { STATUSES, STATUS_LABEL, type ApplicationStatus } from "@/lib/applications/status";

type Props = {
  jobId: string;
  status: ApplicationStatus | null; // null = ainda não salva
  appliedAt: string | null; // ISO
  notes: string | null;
  onStatusSaved: (status: ApplicationStatus) => void;
  onApplicationCreated: () => void; // salvar notas salva a vaga
};

const selectClass =
  "h-11 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50";

// Coluna lateral do detalhe: status da candidatura e notas.
export function ApplicationSidebar(props: Props) {
  const { jobId, status } = props;
  const [notes, setNotes] = useState(props.notes ?? "");
  const [isSaving, startSaving] = useTransition();

  function changeStatus(newStatus: ApplicationStatus) {
    startSaving(async () => {
      const result = await updateStatus(jobId, newStatus);
      if (!result.ok) return void toast.error(result.error);
      props.onStatusSaved(newStatus);
      toast.success(`Status: ${STATUS_LABEL[newStatus]}`);
    });
  }

  function saveNotes() {
    startSaving(async () => {
      const result = await saveTexts({ jobId, notes });
      if (!result.ok) return void toast.error(result.error);
      props.onApplicationCreated();
      toast.success("Notas salvas");
    });
  }

  return (
    <>
      <Card>
        <CardContent className="flex flex-col gap-3">
          <SectionLabel as="h2">Candidatura</SectionLabel>
          {status === null ? (
            <Button size="lg" variant="outline" disabled={isSaving} onClick={() => changeStatus("salva")}>
              Salvar vaga
            </Button>
          ) : (
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="sr-only">Status</span>
              <select
                className={selectClass}
                value={status}
                disabled={isSaving}
                onChange={(e) => changeStatus(e.target.value as ApplicationStatus)}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </label>
          )}
          {/* Voltar para "Salva" mantém a data no banco, mas aqui ela contradiria o status. */}
          {props.appliedAt && status !== null && status !== "salva" && (
            <p className="text-sm text-muted-foreground">
              Aplicada em {new Date(props.appliedAt).toLocaleDateString("pt-BR")}
            </p>
          )}
          {(status === null || status === "salva") && (
            // Outline: a ação primária (índigo) da tela fica nas abas.
            <Button size="lg" variant="outline" disabled={isSaving} onClick={() => changeStatus("aplicada")}>
              Marquei como aplicada
            </Button>
          )}
          {status === "fechada" ? (
            <p className="text-sm text-muted-foreground">
              Vaga fechada: não aparece em /vagas nem no kanban. Para reabrir, mude o status.
            </p>
          ) : (
            // §12.7: arquiva a vaga (sai de /vagas e do kanban). Reabrir = mudar o status.
            <Button size="lg" variant="ghost" disabled={isSaving} onClick={() => changeStatus("fechada")}>
              Vaga fechada
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-3">
          <SectionLabel as="h2">
            <label htmlFor="notes">Notas</label>
          </SectionLabel>
          <Textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ex.: recrutadora Ana, entrevista técnica dia 10…"
            className="min-h-24"
          />
          <Button
            size="lg"
            variant="outline"
            className="self-end"
            disabled={isSaving}
            onClick={saveNotes}
          >
            Salvar notas
          </Button>
        </CardContent>
      </Card>
    </>
  );
}
