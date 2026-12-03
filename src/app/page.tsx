import { Suspense } from "react";
import { signInDemo } from "@/app/auth/actions";
import { LoginButton } from "@/components/login-button";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">Vagas Copilot</h1>
      <p className="max-w-md text-muted-foreground">
        Encontra vagas de dev compatíveis com o seu perfil, ranqueia por
        aderência e acompanha suas candidaturas.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {/* LoginButton lê a URL (?erro=login), então fica dentro de um Suspense. */}
        <Suspense fallback={<Button size="lg" disabled>Entrar com GitHub</Button>}>
          <LoginButton />
        </Suspense>
        {/* Form comum chamando uma server action: funciona até sem JavaScript. */}
        <form action={signInDemo}>
          <Button type="submit" size="lg" variant="secondary">
            Ver demo
          </Button>
        </form>
        <Button
          size="lg"
          variant="outline"
          nativeButton={false}
          render={
            <a
              href="https://github.com/smkhb/vagas-copilot"
              target="_blank"
              rel="noopener noreferrer"
            />
          }
        >
          Ver no GitHub
        </Button>
      </div>
    </main>
  );
}
