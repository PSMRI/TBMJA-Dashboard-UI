// Node >=22.15 test loader; uses the project's existing TypeScript dependency.
import { registerHooks } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve } from "node:path";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (process.env.TBMJA_TEST_NAVIGATION === "true" && specifier === "next/navigation") {
      return { url: pathToFileURL(resolve(root, "tests/support/navigation.mjs")).href, shortCircuit: true };
    }
    // `next/link` has no plain-Node entry; server-rendered tests only need it to render an anchor.
    if (specifier === "next/link") {
      return { url: pathToFileURL(resolve(root, "tests/support/link.mjs")).href, shortCircuit: true };
    }
    let path;
    if (specifier.startsWith("@/")) path = resolve(root, "src", specifier.slice(2));
    else if (specifier.startsWith(".") && context.parentURL?.startsWith(pathToFileURL(root).href)) {
      path = fileURLToPath(new URL(specifier, context.parentURL));
    }
    for (const extension of [".ts", ".tsx"]) {
      if (path && existsSync(`${path}${extension}`)) return { url: pathToFileURL(`${path}${extension}`).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith(pathToFileURL(root).href) && /\.tsx?$/.test(url) && !url.includes("/node_modules/")) {
      return {
        format: "module", shortCircuit: true,
        source: ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
          compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
        }).outputText,
      };
    }
    return nextLoad(url, context);
  },
});
