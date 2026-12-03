import { getMyProfile } from "@/lib/profile/queries";

// Faixa avisando que o visitante está na conta demo. Lê o perfil (dado dinâmico),
// então quem usa precisa colocar dentro de um <Suspense>.
export async function DemoBanner() {
  const profile = await getMyProfile();
  if (!profile?.isDemo) return null;

  return (
    <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
      <strong>Modo demo.</strong> Os dados são de exemplo e voltam ao normal todo dia. Você pode
      mexer nas candidaturas; a IA e a edição do perfil estão desativadas.
    </p>
  );
}
