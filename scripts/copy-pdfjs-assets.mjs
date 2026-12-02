/*
 * Copies the PDF.js runtime assets into `public/pdfjs/`.
 *
 * The worker, character maps, standard fonts and WASM files are not bundled by
 * Next.js, but the flipbook needs them at stable public URLs. Running this on
 * install (and before dev/build) keeps them in step with the installed
 * `pdfjs-dist` version.
 */
import { createRequire } from "module";
import {
    cpSync,
    existsSync,
    mkdirSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "fs";
import path from "path";

const require = createRequire(import.meta.url);
const pdfjsRoot = path.dirname(require.resolve("pdfjs-dist/package.json"));
const targetRoot = path.join(process.cwd(), "public", "pdfjs");
const workerSource = path.join(pdfjsRoot, "build", "pdf.worker.min.mjs");
const workerTarget = path.join(targetRoot, "pdf.worker.min.mjs");
const marker = path.join(targetRoot, ".version");
const version = JSON.parse(
    readFileSync(path.join(pdfjsRoot, "package.json"), "utf8"),
).version;

if (
    existsSync(marker) &&
    readFileSync(marker, "utf8").trim() === version &&
    existsSync(workerTarget)
) {
    process.exit(0);
}

rmSync(targetRoot, { recursive: true, force: true });
mkdirSync(targetRoot, { recursive: true });

cpSync(workerSource, workerTarget);
for (const directory of ["cmaps", "standard_fonts", "wasm"]) {
    const source = path.join(pdfjsRoot, directory);
    if (existsSync(source)) {
        cpSync(source, path.join(targetRoot, directory), {
            recursive: true,
        });
    }
}

writeFileSync(marker, `${version}\n`);
console.log(`Copied PDF.js ${version} assets to public/pdfjs`);
