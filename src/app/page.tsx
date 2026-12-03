import { Suspense } from "react";
import { signInDemo } from "@/app/auth/actions";
import { LoginButton } from "@/components/login-button";
import { Button } from "@/components/ui/button";

const FEATURES = [
  {
    title: "Vagas com nota",
    text: "Busca vagas na Gupy e no Greenhouse todo dia e a IA dá uma nota de 0 a 100 para o seu perfil, com os motivos.",
  },
  {
    title: "Carta e kanban",
    text: "Gera uma carta de apresentação com base no seu CV e acompanha cada candidatura num kanban.",
  },
  {
    title: "O que estudar",
    text: "Mostra as skills que mais aparecem nas vagas e que faltam para você, e dá nota ao seu CV com dicas.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-10 p-8 text-center">
      <div className="flex flex-col items-center gap-4">
        <h1 className="text-4xl font-semibold tracking-tight">Vagas Copilot</h1>
        <p className="max-w-lg text-muted-foreground">
          Assistente de busca de vagas para devs em início de carreira: encontra vagas de estágio e
          júnior, ranqueia com IA e acompanha suas candidaturas. Você sempre se candidata por
          conta própria.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {/* Form comum chamando uma server action: funciona até sem JavaScript. */}
          <form action={signInDemo}>
            <Button type="submit" size="lg">
              Ver demo
            </Button>
          </form>
          {/* LoginButton lê a URL (?erro=login), então fica dentro de um Suspense. */}
          <Suspense
            fallback={
              <Button size="lg" variant="outline" disabled>
                Entrar com GitHub
              </Button>
            }
          >
            <LoginButton variant="outline" />
          </Suspense>
          <Button
            size="lg"
            variant="ghost"
            nativeButton={false}
            render={
              <a
                href="https://github.com/smkhb/vagas-copilot"
                target="_blank"
                rel="noopener noreferrer"
              />
            }
          >
            Código no GitHub
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          O demo não pede conta: entra num perfil fictício com dados reais de vagas.
        </p>
      </div>

      <ul className="grid gap-4 text-left sm:grid-cols-3">
        {FEATURES.map((feature) => (
          <li key={feature.title} className="rounded-xl border p-4">
            <p className="font-medium">{feature.title}</p>
            <p className="mt-1 text-sm text-muted-foreground">{feature.text}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
