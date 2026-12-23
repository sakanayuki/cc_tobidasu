import { hanasaka } from "./hanasaka";
import { momotaro } from "./momotaro";
import type { Story } from "./types";
import { NAME } from "./types";

export const stories: Story[] = [momotaro, hanasaka];

export const storyById = (id: string) => stories.find((s) => s.id === id);

/** A sentence as shown: the hero's name in place of the mark. */
export const shown = (sentence: string, name: string) => sentence.split(NAME).join(name);

/** A sentence as read aloud: the name's reading in place of the mark, with the phrase spaces taken out. */
export const spoken = (sentence: string, reading: string) =>
  sentence.split(NAME).join(reading).replace(/[\s　]+/g, "");
