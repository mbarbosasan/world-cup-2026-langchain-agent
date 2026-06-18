import { marked } from "marked";
import { markedTerminal } from "marked-terminal";

marked.use(markedTerminal());

export function renderMarkdown(markdown: string): string {
  return marked.parse(markdown, { async: false }).trimEnd();
}
