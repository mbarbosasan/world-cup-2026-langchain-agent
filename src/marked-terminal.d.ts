declare module "marked-terminal" {
  import type { RendererObject } from "marked";

  export default class TerminalRenderer implements RendererObject {
    constructor(options?: Record<string, unknown>);
  }
}
