import { SectionLabel } from "@/components/section-label";
import { SkillChip } from "@/components/skill-chip";
import { Card, CardContent } from "@/components/ui/card";
import { scoreTone, type ScoreTone } from "@/lib/matching/score-tone";
import { cn } from "@/lib/utils";

// Classes escritas por inteiro: o Tailwind só gera as que encontra no código.
const TEXT_CLASS: Record<ScoreTone, string> = {
  high: "text-score-high",
  mid: "text-score-mid",
  low: "text-score-low",
};
const BAR_CLASS: Record<ScoreTone, string> = {
  high: "bg-score-high",
  mid: "bg-score-mid",
  low: "bg-score-low",
};
// Texto da faixa, tirado da mesma regra do `scoreTone` (sem dado novo).
const TONE_LABEL: Record<ScoreTone, string> = {
  high: "ótima aderência",
  mid: "boa aderência",
  low: "pouca aderência",
};

type Props = {
  match: { score: number; reasons: string[]; missingSkills: string[] } | null;
};

// Card da nota na coluna lateral do detalhe: número grande, barra, motivos e skills que faltam.
export function ScoreCard({ match }: Props) {
  if (!match) {
    return (
      <Card>
        <CardContent className="text-sm text-muted-foreground">
          Esta vaga ainda não tem nota para você.
        </CardContent>
      </Card>
    );
  }

  const tone = scoreTone(match.score);

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <p className="flex items-baseline gap-2">
          <span
            className={cn(
              "font-heading text-5xl leading-none font-semibold tabular-nums",
              TEXT_CLASS[tone],
            )}
          >
            {match.score}
          </span>
          <span className="text-sm text-muted-foreground">/100 · {TONE_LABEL[tone]}</span>
        </p>
        {/* A barra só repete o número, por isso fica escondida do leitor de tela. */}
        <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className={cn("h-full rounded-full", BAR_CLASS[tone])}
            style={{ width: `${match.score}%` }}
          />
        </div>

        <div className="flex flex-col gap-2">
          <SectionLabel as="h2">Por que combina</SectionLabel>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm marker:text-muted-foreground">
            {match.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>

        {match.missingSkills.length > 0 && (
          <div className="flex flex-col gap-2">
            <SectionLabel as="h2">Skills que faltam</SectionLabel>
            <ul className="flex flex-wrap gap-2">
              {match.missingSkills.map((skill) => (
                <li key={skill}>
                  <SkillChip skill={skill} variant="missing" />
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
