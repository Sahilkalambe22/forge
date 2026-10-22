#!/usr/bin/env node

// path: packages/cli/src/index.ts


import path from "node:path";
import { Command } from "commander";
import { scanRepository } from "../../core/src/scanner/scanner.js";
import { createForgeEngine } from "../../core/src/engine/builder.js";
import { mernPlugin } from "../../plugins/mern/src/index.js";

const program = new Command();

program
    .name("forge")
    .description("Repository-aware coding agent for MERN applications")
    .version("0.1.0");

program
    .command("scan")
    .description("Scan the current repository")
    .action(async () => {
        await scanRepository();
    });

program
    .command("analyze")
    .description("Analyze a repository")
    .argument("[projectPath]", "Path to the project to analyze")
    .action(async (projectPath?: string) => {
        const root = projectPath
            ? path.resolve(projectPath)
            : undefined;

        const engine = await createForgeEngine(root, [mernPlugin]);
        const result = await engine.analyze();

        for (const diagnostic of result.diagnostics) {
            const location = diagnostic.file
                ? ` (${diagnostic.file})`
                : "";

            console.log(
                `[${diagnostic.severity}] ${diagnostic.code}${location}: ${diagnostic.message}`,
            );

            if (diagnostic.relatedFiles?.length) {
                console.log(
                    `  Related files: ${diagnostic.relatedFiles.join(", ")}`,
                );
            }
        }

        console.log(`Total diagnostics: ${result.diagnostics.length}`);
    });

await program.parseAsync();
