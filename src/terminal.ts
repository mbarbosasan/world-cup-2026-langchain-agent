import { spawnSync } from "node:child_process";

const glowCommands = [process.env.GLOW_BIN, "glow", "/snap/bin/glow"].filter((command): command is string => Boolean(command));

export function renderMarkdown(markdown: string): string {
  for (const command of glowCommands) {
    const glow = spawnSync(command, ["-"], {
      input: markdown,
      encoding: "utf8",
      stdio: ["pipe", "pipe", "ignore"],
    });

    if (glow.status === 0 && glow.stdout.trim()) {
      return glow.stdout.trimEnd();
    }
  }

  return markdown.trimEnd();
}
