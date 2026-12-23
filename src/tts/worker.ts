/// <reference lib="webworker" />
// Reading aloud runs here, off the page's thread, so the book keeps turning smoothly while a sentence is spoken.
// chibi-tts speaks; chibi-yomi decides readings and accents. Both models come from the site itself (public/models,
// fetched at build time) and chibi-runtime keeps them in Cache Storage, so after the first time they work offline.
import { load, type Speaker } from "chibi-runtime/tts";

export type Request =
  | { type: "load"; base: string }
  | { type: "speak"; id: number; text: string; voice: string };

export type Response =
  | { type: "progress"; fraction: number }
  | { type: "ready"; voices: string[]; sampleRate: number }
  | { type: "audio"; id: number; audio: Float32Array; sampleRate: number }
  | { type: "error"; id?: number; message: string };

let speaker: Promise<Speaker> | null = null;
const post = (message: Response, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(message, transfer);

self.onmessage = async (event: MessageEvent<Request>) => {
  const message = event.data;
  if (message.type === "load") {
    if (!speaker) {
      speaker = load("chibi-tts", { base: message.base, progress: (fraction) => post({ type: "progress", fraction }) });
      speaker.catch(() => { speaker = null; });
    }
    try {
      const s = await speaker;
      post({ type: "ready", voices: s.voices, sampleRate: s.sampleRate });
    } catch (error) {
      post({ type: "error", message: String((error as Error)?.message ?? error) });
    }
    return;
  }
  if (message.type === "speak") {
    try {
      if (!speaker) throw new Error("not loaded");
      const s = await speaker;
      const { audio, sampleRate } = s.speak(message.text, { voice: message.voice });
      post({ type: "audio", id: message.id, audio, sampleRate }, [audio.buffer]);
    } catch (error) {
      post({ type: "error", id: message.id, message: String((error as Error)?.message ?? error) });
    }
  }
};
