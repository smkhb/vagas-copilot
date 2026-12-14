"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ExtractedJob } from "@/lib/jobs/extract";
import {
  addJobFromUrl,
  extractJobFields,
  saveManualJob,
  type AddJobResult,
} from "./add-job-actions";

// Passos do modal (SPEC §12.2):
//   link   → colo o link. Greenhouse (ou vaga que já está no app) salva direto.
//   text   → o site não é suportado: colo o texto da vaga.
//   review → confiro e corrijo os campos que a IA extraiu, e salvo.
type Step = "link" | "text" | "review";

const EMPTY_FIELDS: ExtractedJob = {
  title: "",
  company: "",
  location: null,
  workplace_type: null,
};

const selectClass =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function AddJobDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("link");
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [reason, setReason] = useState("");
  const [fields, setFields] = useState<ExtractedJob>(EMPTY_FIELDS);
  const [pending, startTransition] = useTransition();

  function reset() {
    setStep("link");
    setUrl("");
    setText("");
    setReason("");
    setFields(EMPTY_FIELDS);
  }

  // Vaga salva (nova ou existente): fecha o modal e abre a página dela.
  function finish(result: Extract<AddJobResult, { kind: "saved" }>) {
    if (result.existing) toast.info("Essa vaga já estava no app: abrimos a existente.");
    else toast.success("Vaga adicionada e salva em Candidaturas.");
    if (!result.scored) {
      toast.warning("Não consegui dar a nota agora. Ela será calculada no próximo ciclo.");
    }
    setOpen(false);
    reset();
    router.push(`/vagas/${result.jobId}`);
  }

  function submitLink(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await addJobFromUrl(url);
      if (!result.ok) return void toast.error(result.error);
      if (result.kind === "saved") return finish(result);
      setReason(result.reason);
      setStep("text");
    });
  }

  function submitText(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await extractJobFields({ url, text });
      if (!result.ok) return void toast.error(result.error);
      setFields(result.fields);
      setStep("review");
    });
  }

  function submitReview(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveManualJob({ url, text, fields });
      if (!result.ok) return void toast.error(result.error);
      if (result.kind === "saved") finish(result);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger render={<Button size="lg" />}>
        <Plus aria-hidden />
        Adicionar vaga
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Adicionar vaga</DialogTitle>
          <DialogDescription>
            {step === "link" &&
              "Achou uma vaga fora do app? Cole o link: ela ganha nota e entra no kanban como Salva."}
            {step === "text" && reason}
            {step === "review" && "Confira o que a IA leu e corrija se precisar."}
          </DialogDescription>
        </DialogHeader>

        {step === "link" && (
          <form onSubmit={submitLink} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="job-url">Link da vaga</Label>
              <Input
                id="job-url"
                type="url"
                required
                placeholder="https://..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={pending}>
                {pending ? "Buscando…" : "Continuar"}
              </Button>
            </DialogFooter>
          </form>
        )}

        {step === "text" && (
          <form onSubmit={submitText} className="flex flex-col gap-4">
            <p className="truncate text-xs text-muted-foreground">{url}</p>
            <div className="flex flex-col gap-2">
              <Label htmlFor="job-text">Texto da vaga</Label>
              <Textarea
                id="job-text"
                required
                rows={10}
                className="max-h-80"
                placeholder="Cole aqui a descrição completa: título, empresa, requisitos…"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">{text.trim().length} caracteres</p>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setStep("link")}>
                Voltar
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? "Lendo a vaga…" : "Ler vaga"}
              </Button>
            </DialogFooter>
          </form>
        )}

        {step === "review" && (
          <form onSubmit={submitReview} className="flex flex-col gap-4">
            <Field
              id="job-title"
              label="Título"
              value={fields.title}
              required
              onChange={(title) => setFields({ ...fields, title })}
            />
            <Field
              id="job-company"
              label="Empresa"
              value={fields.company}
              required
              onChange={(company) => setFields({ ...fields, company })}
            />
            <Field
              id="job-location"
              label="Local"
              value={fields.location ?? ""}
              onChange={(location) => setFields({ ...fields, location: location || null })}
            />
            <div className="flex flex-col gap-2">
              <Label htmlFor="job-workplace">Modelo de trabalho</Label>
              <select
                id="job-workplace"
                className={selectClass}
                value={fields.workplace_type ?? ""}
                onChange={(e) =>
                  setFields({
                    ...fields,
                    workplace_type: (e.target.value || null) as ExtractedJob["workplace_type"],
                  })
                }
              >
                <option value="">Não informado</option>
                <option value="remoto">Remoto</option>
                <option value="hibrido">Híbrido</option>
                <option value="presencial">Presencial</option>
              </select>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setStep("text")}>
                Voltar
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? "Salvando…" : "Salvar vaga"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Field({
  id,
  label,
  value,
  required,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  required?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} required={required} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
