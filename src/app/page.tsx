import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">olá 👋</h1>
      <p className="max-w-md text-muted-foreground">
        Vagas Copilot está em construção. Em breve: vagas de dev ranqueadas por
        aderência ao seu perfil.
      </p>
      <Button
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
    </main>
  );
}
