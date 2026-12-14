import { Suspense } from "react";
import {
  Activity,
  ChartColumn,
  SquareKanban,
  type LucideIcon,
} from "lucide-react";
import { signInDemo } from "@/app/auth/actions";
import { LoginButton } from "@/components/login-button";
import { LoginErrorToast } from "@/components/login-error-toast";
import { Logo } from "@/components/logo";
import { ScoreBadge } from "@/components/score-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const REPO_URL = "https://github.com/smkhb/vagas-copilot";

const FEATURES: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: Activity,
    title: "Vagas com nota",
    text: "Nota de 0 a 100 para cada vaga, com os três motivos e as skills que faltam.",
  },
  {
    icon: SquareKanban,
    title: "Carta, CV e kanban",
    text: "Carta de apresentação e CV adaptados para a vaga, sem inventar nada, e cada candidatura num kanban.",
  },
  {
    icon: ChartColumn,
    title: "O que estudar",
    text: "As skills que mais aparecem nas vagas e que faltam para você, e uma nota para o seu CV com dicas.",
  },
];

// Ilustração fixa da lista de vagas: a landing é pública e não consulta o
// banco. Empresas fictícias, para não parecer uma vaga real.
const EXAMPLE_JOBS = [
  {
    score: 92,
    title: "Backend Júnior — APIs e Node.js",
    company: "Acme Tech · Remoto",
  },
  { score: 84, title: "Desenvolvedor Back-end Júnior", company: "Nimbus Labs" },
  {
    score: 65,
    title: "Desenvolvedor(a) Fullstack Júnior",
    company: "Pixel & Co.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      {/* Mostra o erro de ?erro=login uma vez só, mesmo com dois botões de
          entrar. Lê a URL, então fica dentro de um Suspense. */}
      <Suspense fallback={null}>
        <LoginErrorToast />
      </Suspense>

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-5">
        <Logo />
        <div className="flex items-center gap-2">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              buttonVariants({ variant: "ghost", size: "lg" }),
              "text-muted-foreground pointer-coarse:h-11",
            )}
          >
            Código no GitHub
          </a>
          {/* No celular não cabe: o botão de entrar fica só no hero. */}
          <LoginButton
            variant="outline"
            className="hidden sm:inline-flex pointer-coarse:h-11"
          />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-6 pt-10 pb-16 lg:pt-16">
        <section className="grid items-center gap-12 lg:grid-cols-2">
          <div className="flex flex-col items-start gap-6">
            <p className="rounded-full border px-3 py-1 text-xs text-muted-foreground">
              Open source · para estágio e júnior
            </p>
            <h1 className="font-heading text-4xl leading-tight font-semibold tracking-tight sm:text-5xl lg:text-[3.25rem]">
              As vagas certas para você, com nota e motivo.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
              Busca vagas na Gupy e no Greenhouse todo dia, dá uma nota de 0 a
              100 para o seu perfil e acompanha suas candidaturas. Você sempre
              se candidata por conta própria.
            </p>
            <div className="flex flex-wrap gap-3">
              {/* Form comum chamando uma server action: funciona até sem JavaScript. */}
              <form action={signInDemo}>
                <Button type="submit" size="lg" className="h-11 px-5">
                  Ver demo sem cadastro
                </Button>
              </form>
              <LoginButton variant="outline" className="h-11 px-5" />
            </div>
            <p className="text-xs text-muted-foreground">
              O demo entra num perfil fictício com dados reais de vagas.
            </p>
          </div>

          <ExamplePreview />
        </section>

        <ul className="grid gap-4 md:grid-cols-3">
          {FEATURES.map((feature) => (
            <li key={feature.title} className="rounded-xl border bg-card p-6">
              <feature.icon aria-hidden className="size-5 text-primary" />
              <h2 className="mt-4 font-medium">{feature.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {feature.text}
              </p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}

// <figure> + <figcaption>: o leitor de tela anuncia que é um exemplo, e não
// uma lista de vagas de verdade. Nada aqui recebe foco.
function ExamplePreview() {
  return (
    <figure className="min-w-0 rounded-xl border bg-card p-5">
      <figcaption className="mb-3 flex items-center justify-between text-xs text-muted-foreground">
        <span>Como as vagas aparecem</span>
        <span className="rounded-full bg-muted px-2 py-0.5">Exemplo</span>
      </figcaption>
      <ul className="flex flex-col gap-2.5">
        {EXAMPLE_JOBS.map((job, index) => (
          <li
            key={job.title}
            className={cn(
              "flex items-center gap-3 rounded-lg border p-3",
              index === 0 && "border-primary/60 bg-primary/5",
            )}
          >
            <ScoreBadge score={job.score} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{job.title}</p>
              <p className="truncate text-xs text-muted-foreground">
                {job.company}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 rounded-lg border border-dashed p-3 text-xs leading-relaxed text-muted-foreground">
        <span className="font-semibold text-foreground">Por que 92?</span> Você
        tem Node.js, TypeScript e REST em projetos reais, e testes com Vitest.
      </p>
    </figure>
  );
}
