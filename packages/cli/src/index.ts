#!/usr/bin/env node

// path: packages/cli/src/index.ts

import path from "node:path";
import { pathToFileURL } from "node:url";
import { confirm } from "@inquirer/prompts";
import { Command } from "commander";
import { scanRepository } from "../../core/src/scanner/scanner.js";
import { createForgeEngine } from "../../core/src/engine/builder.js";
import { mernPlugin } from "../../plugins/mern/src/index.js";
import { formatPreview } from "./preview.js";
import { parsePlannerRequest } from "./plannerRequest.js";
import { validateProject } from "./validateProject.js";

export function createProgram(): Command {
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

    program
        .command("plan")
        .description("Preview a supported repository change")
        .argument(
            "<request>",
            'Supported: component changes; create route "users"; create model "User"',
        )
        .argument("[projectPath]", "Path to the project to change")
        .action(async (request: string, projectPath?: string) => {
            const task = parsePlannerRequest(request);
            const root = resolveProjectPath(projectPath);
            const engine = await createForgeEngine(root, [mernPlugin]);
            const result = await engine.run(task);

            console.log(formatPreview(result, root));

            if (!result.success) {
                process.exitCode = 1;
            }
        });

    program
        .command("apply")
        .description("Confirm and apply a supported repository change")
        .argument(
            "<request>",
            'Supported: component changes; create route "users"; create model "User"',
        )
        .argument("[projectPath]", "Path to the project to change")
        .option("-y, --yes", "Apply without an interactive confirmation")
        .action(async (
            request: string,
            projectPath: string | undefined,
            options: { yes?: boolean },
        ) => {
            const task = parsePlannerRequest(request);
            const root = resolveProjectPath(projectPath);
            const engine = await createForgeEngine(root, [mernPlugin]);
            const result = await engine.run(task);

            console.log(formatPreview(result, root));

            if (!result.success) {
                process.exitCode = 1;
                return;
            }

            if (!options.yes) {
                const accepted = await confirm({
                    message: "Apply this change?",
                    default: false,
                });

                if (!accepted) {
                    console.log("No changes applied.");
                    return;
                }
            }

            const applied = await engine.apply(result);

            console.log(`Applied ${applied.workspace.applied} file edits.`);

            if (!applied.success) {
                for (const diagnostic of applied.diagnostics) {
                    console.error(`Error: ${diagnostic}`);
                }

                process.exitCode = 1;
                return;
            }

            const validation = await validateProject(root);

            console.log("\nValidation summary:");

            for (const check of validation.checks) {
                const icon =
                    check.status === "passed"
                        ? "✓"
                        : check.status === "failed"
                            ? "✗"
                            : "–";

                console.log(`${icon} ${check.name}: ${check.status}`);

                if (check.message) {
                    console.log(`  ${check.message}`);
                }
            }

            console.log(`\nValidation result: ${validation.status}`);

            if (validation.status === "failed") {
                process.exitCode = 1;
            }
        });

    return program;
}

export async function main(
    argv: string[] = process.argv,
): Promise<void> {
    try {
        await createProgram().parseAsync(argv);
    } catch (error) {
        console.error(
            error instanceof Error
                ? error.message
                : String(error),
        );

        process.exitCode = 1;
    }
}

function resolveProjectPath(
    projectPath?: string,
): string {
    return projectPath
        ? path.resolve(projectPath)
        : process.cwd();
}

if (
    process.argv[1] &&
    pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url
) {
    await main();
}