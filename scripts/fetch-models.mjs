// Downloads the speech models that the book reads aloud with into public/models/, laid out as the Hugging Face
// repositories are (<model>/<file>), so chibi-runtime can load them with { base }. The files and their revisions,
// sizes and SHA-256 come from the catalog of the chibi-runtime version in package.json, so the app and the files
// always match. The files are not committed: GitHub Actions runs this before every build.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

const root = join(import.meta.dirname, "..");
const catalogUrl = pathToFileURL(join(root, "node_modules/chibi-runtime/js/catalog.mjs"));
const { default: catalog } = await import(catalogUrl.href);
const HUB = process.env.HF_ENDPOINT ?? "https://huggingface.co";

// The voice model and the reading model at the precision chibi-runtime uses by default, and the English word list.
const wanted = [
  ["chibi-tts", "int4"],
  ["chibi-yomi", "int4"],
  ["chibi-yomi", "words"],
];

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
let failed = false;

for (const [name, type] of wanted) {
  const model = catalog.models.find((m) => m.name === name);
  const file = model?.files.find((f) => f.type === type);
  if (!model || !file || !model.revision) {
    console.error(`✗ ${name}:${type} is not in chibi-runtime's catalog`);
    failed = true;
    continue;
  }
  const target = join(root, "public/models", name, file.file);
  if (existsSync(target)) {
    const bytes = readFileSync(target);
    if (bytes.length === file.size && sha256(bytes) === file.sha256) {
      console.log(`✓ ${name}/${file.file} (already here)`);
      continue;
    }
  }
  const url = `${HUB}/${model.repository}/resolve/${model.revision}/${file.file}`;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length !== file.size) throw new Error(`got ${bytes.length} bytes, expected ${file.size}`);
    if (sha256(bytes) !== file.sha256) throw new Error("SHA-256 does not match the catalog");
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, bytes);
    console.log(`✓ ${name}/${file.file} (${(bytes.length / 1e6).toFixed(1)} MB)`);
  } catch (error) {
    console.error(`✗ ${name}/${file.file}: ${url}: ${error.message}`);
    failed = true;
  }
}

if (failed) {
  console.error("Some model files could not be fetched. Reading aloud will not work in this build.");
  process.exit(process.env.ALLOW_MISSING_MODELS ? 0 : 1);
}
