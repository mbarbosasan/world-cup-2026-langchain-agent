import { spawnSync } from "node:child_process";

export function renderMarkdown(markdown: string): string {
  const glow = spawnSync("glow", ["-"], {
    input: markdown,
    encoding: "utf8",
    stdio: ["pipe", "pipe", "ignore"],
  });

  if (glow.status === 0 && glow.stdout.trim()) {
    return glow.stdout.trimEnd();
  }

  return markdown.trimEnd();
}
