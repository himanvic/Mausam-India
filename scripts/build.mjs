import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const PUBLIC_DIR = path.resolve("public");
const DIST_DIR = path.resolve("dist");

function hashContent(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex").slice(0, 8);
}

async function main() {
  let esbuild = null;
  try {
    esbuild = await import("esbuild");
  } catch {
    console.warn("esbuild not installed locally; copying & hashing static assets cleanly.");
  }

  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  fs.cpSync(PUBLIC_DIR, DIST_DIR, { recursive: true });

  const targets = ["app.js", "vayunel-pro.js", "app.css", "credits.js", "credits.css", "widget-view.js", "widget.css"];
  const replacements = {};

  for (const file of targets) {
    const srcPath = path.join(DIST_DIR, file);
    if (!fs.existsSync(srcPath)) continue;
    let outBuf;
    if (esbuild) {
      const res = await esbuild.build({
        entryPoints: [srcPath],
        bundle: false,
        minify: true,
        write: false,
        loader: file.endsWith(".css") ? "css" : "js",
      });
      outBuf = Buffer.from(res.outputFiles[0].contents);
    } else {
      outBuf = fs.readFileSync(srcPath);
    }
    const ext = path.extname(file);
    const base = path.basename(file, ext);
    const hashed = `${base}.${hashContent(outBuf)}${ext}`;
    fs.writeFileSync(path.join(DIST_DIR, hashed), outBuf);
    fs.rmSync(srcPath);
    replacements[file] = hashed;
  }

  for (const htmlFile of ["index.html", "credits.html", "widget.html"]) {
    const htmlPath = path.join(DIST_DIR, htmlFile);
    if (!fs.existsSync(htmlPath)) continue;
    let html = fs.readFileSync(htmlPath, "utf8");
    for (const [orig, hashed] of Object.entries(replacements)) {
      html = html.replaceAll(`./${orig}`, `./${hashed}`).replaceAll(`"${orig}"`, `"${hashed}"`);
    }
    fs.writeFileSync(htmlPath, html);
  }

  console.log("Build complete in dist/:", replacements);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
