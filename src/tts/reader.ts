// Reads a page aloud sentence by sentence. The next sentence is synthesized while the current one plays, and each
// sentence is reported as it starts, so the page can highlight it.
import type { Request, Response } from "./worker";

export type Voice = "yamato" | "mio";
export type LoadState = { state: "idle" } | { state: "loading"; fraction: number } | { state: "ready" } | { state: "error"; message: string };

class ReadAloud {
  private worker: Worker | null = null;
  private ready: Promise<void> | null = null;
  private nextId = 1;
  private pending = new Map<number, { resolve: (a: AudioBuffer) => void; reject: (e: Error) => void }>();
  private context: AudioContext | null = null;
  private session = 0;
  private source: AudioBufferSourceNode | null = null;
  loadState: LoadState = { state: "idle" };
  onLoadState: (s: LoadState) => void = () => {};

  private setLoad(s: LoadState) {
    this.loadState = s;
    this.onLoadState(s);
  }

  /** Starts loading the models (only once). */
  load(): Promise<void> {
    if (this.ready) return this.ready;
    this.worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    this.setLoad({ state: "loading", fraction: 0 });
    this.ready = new Promise<void>((resolve, reject) => {
      this.worker!.onmessage = (event: MessageEvent<Response>) => {
        const m = event.data;
        if (m.type === "progress") this.setLoad({ state: "loading", fraction: m.fraction });
        else if (m.type === "ready") { this.setLoad({ state: "ready" }); resolve(); }
        else if (m.type === "audio") {
          const p = this.pending.get(m.id);
          this.pending.delete(m.id);
          if (p && this.context) {
            const buffer = this.context.createBuffer(1, m.audio.length, m.sampleRate);
            buffer.copyToChannel(m.audio as Float32Array<ArrayBuffer>, 0);
            p.resolve(buffer);
          }
        } else if (m.type === "error") {
          if (m.id !== undefined) {
            this.pending.get(m.id)?.reject(new Error(m.message));
            this.pending.delete(m.id);
          } else {
            this.setLoad({ state: "error", message: m.message });
            this.ready = null;
            this.worker?.terminate();
            this.worker = null;
            reject(new Error(m.message));
          }
        }
      };
      this.worker!.onerror = (e) => {
        this.setLoad({ state: "error", message: e.message });
        this.ready = null;
        reject(new Error(e.message));
      };
      const base = new URL(`${import.meta.env.BASE_URL}models`, location.href).href;
      this.worker!.postMessage({ type: "load", base } satisfies Request);
    });
    return this.ready;
  }

  private synthesize(text: string, voice: Voice): Promise<AudioBuffer> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.worker!.postMessage({ type: "speak", id, text, voice } satisfies Request);
    });
  }

  private play(buffer: AudioBuffer): Promise<void> {
    return new Promise((resolve) => {
      const source = this.context!.createBufferSource();
      source.buffer = buffer;
      source.connect(this.context!.destination);
      source.onended = () => {
        if (this.source === source) this.source = null;
        resolve();
      };
      this.source = source;
      source.start();
    });
  }

  /**
   * Reads `sentences` in order, telling `onSentence` the index of each as it starts and -1 at the end. Resolves when
   * done or stopped. Must be called from a tap, so the browser lets sound play.
   */
  async read(sentences: string[], voice: Voice, onSentence: (index: number) => void): Promise<void> {
    this.stop();
    const session = ++this.session;
    this.context ??= new AudioContext();
    if (this.context.state === "suspended") await this.context.resume();
    await this.load();
    if (session !== this.session) return;
    let next = sentences.length ? this.synthesize(sentences[0], voice) : null;
    try {
      for (let i = 0; i < sentences.length; i++) {
        const buffer = await next!;
        if (session !== this.session) return;
        next = i + 1 < sentences.length ? this.synthesize(sentences[i + 1], voice) : null;
        onSentence(i);
        await this.play(buffer);
        if (session !== this.session) return;
        // A short breath between sentences.
        await new Promise((r) => setTimeout(r, 250));
        if (session !== this.session) return;
      }
    } finally {
      if (session === this.session) onSentence(-1);
    }
  }

  get speaking() {
    return this.source !== null;
  }

  stop() {
    this.session++;
    try { this.source?.stop(); } catch { /* already stopped */ }
    this.source = null;
  }
}

export const readAloud = new ReadAloud();
