declare module "turndown" {
  export interface TurndownOptions {
    headingStyle?: "setext" | "atx";
    bulletListMarker?: "-" | "+" | "*";
    codeBlockStyle?: "indented" | "fenced";
  }

  export default class TurndownService {
    constructor(options?: TurndownOptions);
    use(plugin: unknown): void;
    turndown(input: string): string;
  }
}

declare module "turndown-plugin-gfm" {
  export const gfm: unknown;
}
