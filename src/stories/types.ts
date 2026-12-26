// A story is a list of pages. Each page is one pop-up spread: a background wall standing at the back, and paper pieces
// standing on the floor in front of it. The pieces' art is named by id (see src/art), so placeholder art can later be
// swapped for the real watercolor art without touching the stories.

export type Background =
  | "village" | "village-momotaro" | "village-mountain" | "river" | "house-inside" | "road" | "sea" | "oni-island"
  | "field" | "house-yard" | "village-sakura" | "road-sakura" | "field-wind";

export interface Piece {
  /** Art id. "hero" is the character the reader drew. */
  art: string;
  /** Left (-4) to right (4) across the floor. */
  x: number;
  /** Distance from the wall: 0 at the wall, 6 at the front edge. */
  z: number;
  /** Height of the standing piece. */
  h: number;
  /** Mirror the art left to right. */
  flip?: boolean;
}

export interface Page {
  background: Background;
  pieces: Piece[];
  /**
   * The page's text, one sentence per entry, so the sentence being read can be highlighted. {name} marks where the
   * hero's name goes: shown as the name the reader gave, read aloud as its hiragana reading. Spaces separate phrases
   * for small readers and are left out when read aloud.
   */
  text: string[];
}

export interface Story {
  id: "momotaro" | "hanasaka";
  title: string;
  /** Who the reader's character replaces, as shown on the choosing screen. */
  heroRole: string;
  pages: Page[];
}

export const NAME = "{name}";
