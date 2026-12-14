import type { Metadata } from "next";
import { Geist_Mono, Inter, Space_Grotesk } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

// Corpo do texto.
const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

// Títulos e números grandes (classe `font-heading`).
const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Cada página define só o próprio título; o template completa: "Vagas · Vagas Copilot".
  title: { default: "Vagas Copilot", template: "%s · Vagas Copilot" },
  description:
    "Encontra vagas de dev compatíveis com o seu perfil, ranqueia com IA e acompanha suas candidaturas.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      // `dark` fixo: o tema escuro é o padrão. O botão de alternar tema fica para depois.
      className={`dark ${inter.variable} ${spaceGrotesk.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
