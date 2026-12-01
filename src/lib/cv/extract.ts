import { extractText, getDocumentProxy } from "unpdf";

// Limpa o texto que sai do PDF: tira caracteres nulos, espaços repetidos
// e linhas em branco em excesso. Função pura, fácil de testar.
export function cleanCvText(text: string): string {
  return text
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Lê um PDF e devolve o texto de todas as páginas, já limpo.
export async function extractCvText(pdf: Uint8Array): Promise<string> {
  const document = await getDocumentProxy(pdf);
  const { text } = await extractText(document, { mergePages: true });
  return cleanCvText(text);
}
