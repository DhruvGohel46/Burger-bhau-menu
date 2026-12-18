#!/usr/bin/env node
/**
 * Unit test runner for TypeScript store & config modules.
 * Compiles tested TypeScript modules into an isolated temporary directory
 * using the installed TypeScript compiler API, resolves `@/` path aliases,
 * runs `node --test tests/unit/store-and-cart.test.mjs`, and cleans up.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "../..");

const ENTRY_FILES = [
    "app/store/cartStore.ts",
    "app/data/shopConfig.ts",
    "app/data/storeConfig.ts",
    "app/data/galleryData.ts",
    "app/data/menu.ts",
    "lib/useStoreDistance.ts",
];

function resolveLocalModule(fromRelPath, specifier) {
    let baseRel;
    if (specifier.startsWith("@/")) {
        baseRel = specifier.slice(2);
    } else if (specifier.startsWith("./") || specifier.startsWith("../")) {
        baseRel = path.posix.normalize(path.posix.join(path.posix.dirname(fromRelPath), specifier));
    } else {
        return null;
    }

    const candidates = [
        baseRel,
        `${baseRel}.ts`,
        `${baseRel}.tsx`,
        `${baseRel}.js`,
        `${baseRel}.json`,
        path.posix.join(baseRel, "index.ts"),
        path.posix.join(baseRel, "index.tsx"),
    ];

    for (const candidate of candidates) {
        const abs = path.join(REPO_ROOT, candidate);
        if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
            return candidate;
        }
    }
    return null;
}

function createAliasTransformer(fromRelPath) {
    return (context) => {
        const visit = (node) => {
            if (
                (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
                node.moduleSpecifier &&
                ts.isStringLiteral(node.moduleSpecifier)
            ) {
                const spec = node.moduleSpecifier.text;
                if (spec.startsWith("@/")) {
                    const resolved = resolveLocalModule(fromRelPath, spec);
                    if (resolved) {
                        const targetNoExt = resolved.endsWith(".json")
                            ? resolved
                            : resolved.replace(/\.(tsx?|js)$/, "");
                        let rel = path.posix.relative(path.posix.dirname(fromRelPath), targetNoExt);
                        if (!rel.startsWith(".")) rel = `./${rel}`;

                        if (ts.isImportDeclaration(node)) {
                            return ts.factory.updateImportDeclaration(
                                node,
                                node.modifiers,
                                node.importClause,
                                ts.factory.createStringLiteral(rel),
                                node.attributes
                            );
                        }
                        return ts.factory.updateExportDeclaration(
                            node,
                            node.modifiers,
                            node.isTypeOnly,
                            node.exportClause,
                            ts.factory.createStringLiteral(rel),
                            node.attributes
                        );
                    }
                }
            }
            return ts.visitEachChild(node, visit, context);
        };
        return (sourceFile) => ts.visitNode(sourceFile, visit);
    };
}

function compileModuleGraph(entries, outDir) {
    const queue = [...entries];
    const visited = new Set();

    while (queue.length > 0) {
        const relPath = queue.shift();
        if (visited.has(relPath)) continue;
        visited.add(relPath);

        const srcAbs = path.join(REPO_ROOT, relPath);
        const srcText = fs.readFileSync(srcAbs, "utf8");

        if (relPath.endsWith(".json")) {
            const destAbs = path.join(outDir, relPath);
            fs.mkdirSync(path.dirname(destAbs), { recursive: true });
            fs.writeFileSync(destAbs, srcText, "utf8");
            continue;
        }

        const pre = ts.preProcessFile(srcText, true, true);
        for (const imp of pre.importedFiles) {
            const resolved = resolveLocalModule(relPath, imp.fileName);
            if (resolved && !visited.has(resolved)) {
                queue.push(resolved);
            }
        }

        const result = ts.transpileModule(srcText, {
            fileName: srcAbs,
            compilerOptions: {
                target: ts.ScriptTarget.ES2022,
                module: ts.ModuleKind.CommonJS,
                moduleResolution: ts.ModuleResolutionKind.Node10,
                esModuleInterop: true,
                resolveJsonModule: true,
                isolatedModules: true,
                jsx: ts.JsxEmit.ReactJSX,
                skipLibCheck: true,
            },
            transformers: {
                before: [createAliasTransformer(relPath)],
            },
            reportDiagnostics: true,
        });

        const errors = (result.diagnostics || []).filter(
            (d) => d.category === ts.DiagnosticCategory.Error
        );
        if (errors.length > 0) {
            const msg = errors
                .map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n"))
                .join("\n");
            throw new Error(`TypeScript transpile error in ${relPath}:\n${msg}`);
        }

        const outRel = relPath.replace(/\.(tsx?|js)$/, ".js");
        const destAbs = path.join(outDir, outRel);
        fs.mkdirSync(path.dirname(destAbs), { recursive: true });
        fs.writeFileSync(destAbs, result.outputText, "utf8");
    }
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "bb-unit-"));

try {
    fs.writeFileSync(
        path.join(tmpDir, "package.json"),
        JSON.stringify({ name: "bb-unit-tmp", private: true, type: "commonjs" }, null, 2)
    );
    fs.symlinkSync(
        path.join(REPO_ROOT, "node_modules"),
        path.join(tmpDir, "node_modules"),
        "dir"
    );

    compileModuleGraph(ENTRY_FILES, tmpDir);

    const testFile = path.join(__dirname, "store-and-cart.test.mjs");
    const nodeMajor = Number(process.versions.node.split(".")[0]);
    const childArgs = nodeMajor < 22 ? ["--experimental-websocket", "--test", testFile] : ["--test", testFile];
    const run = spawnSync(process.execPath, childArgs, {
        stdio: "inherit",
        cwd: REPO_ROOT,
        env: {
            ...process.env,
            BB_UNIT_DIR: tmpDir,
            BB_REPO_ROOT: REPO_ROOT,
        },
    });

    process.exitCode = run.status ?? 1;
} finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
}
