import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">
        Página não encontrada
      </h1>
      <p className="text-muted-foreground">
        O link pode estar errado ou a vaga já saiu do ar.
      </p>
      <Link href="/vagas" className={buttonVariants()}>
        Ver vagas
      </Link>
    </main>
  );
}
