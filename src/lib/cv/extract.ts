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
  // O pdf.js (usado pelo unpdf) "transfere" o buffer recebido e o deixa vazio.
  // Passamos uma cópia para que quem chamou ainda possa usar os bytes
  // (por exemplo, para enviar o arquivo ao Storage depois).
  const document = await getDocumentProxy(new Uint8Array(pdf));
  const { text } = await extractText(document, { mergePages: true });
  return cleanCvText(text);
}
