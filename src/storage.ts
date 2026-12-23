// The one saved character: the drawing, its paper cutout, its name and the name's reading, kept in IndexedDB on this
// device only. Saving a new character replaces the old one.
export interface Character {
  drawing: Blob; // what was drawn, on a transparent background
  cutout: Blob; // the drawing cut out along its shape with a white border
  name: string;
  reading: string; // the name in hiragana, for reading aloud
  updatedAt: number;
}

const DB = "narikiri-ehon";
const STORE = "character";
const KEY = "current";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, body: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = body(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function loadCharacter(): Promise<Character | null> {
  try {
    return (await run<Character | undefined>("readonly", (s) => s.get(KEY))) ?? null;
  } catch {
    return null;
  }
}

export async function saveCharacter(character: Character): Promise<void> {
  await run("readwrite", (s) => s.put(character, KEY));
}
