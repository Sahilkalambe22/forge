// path: packages\cli\src\validateProject.ts

// path: packages/cli/src/validateProject.ts

import { readFile } from "node:fs/promises";
import path from "node:path";
import { runCommand } from "../../core/src/tools/index.js";

export type ValidationStatus = "passed" | "failed" | "skipped";

export type ValidationOutcome =
    | "passed"
    | "failed"
    | "incomplete"
    | "skipped";

export interface ValidationCheck {
    name: string;
    status: ValidationStatus;
    message?: string;
}

export interface ValidationResult {
    status: ValidationOutcome;
    checks: ValidationCheck[];
}

interface PackageManifest {
    scripts?: Record<string, string>;
}

export async function validateProject(
    projectRoot: string,
): Promise<ValidationResult> {
    let manifest: PackageManifest | undefined;

    try {
        manifest = await readManifest(projectRoot);
    } catch {
        console.error(
            "Validation failed: package.json is invalid or unreadable.",
        );

        return {
            status: "failed",
            checks: [{
                name: "package.json",
                status: "failed",
                message: "Invalid or unreadable package.json.",
            }],
        };
    }

    if (!manifest) {
        console.log("Validation skipped: package.json was not found.");

        return {
            status: "skipped",
            checks: [
                skippedCheck("typecheck", "package.json was not found."),
                skippedCheck("test", "package.json was not found."),
            ],
        };
    }

    const checks: ValidationCheck[] = [];

    for (const script of ["typecheck", "test"]) {
        if (!manifest.scripts?.[script]) {
            const check = skippedCheck(
                script,
                `npm run ${script} is not defined.`,
            );

            checks.push(check);
            console.log(`Validation skipped: ${check.message}`);
            continue;
        }

        console.log(`\nRunning npm run ${script}...`);

        const result = await runNpmScript(projectRoot, script);

        if (result.stdout) {
            process.stdout.write(result.stdout);
        }

        if (result.stderr) {
            process.stderr.write(result.stderr);
        }

        const passed =
            result.exitCode === 0 && !result.timedOut;

        checks.push({
            name: script,
            status: passed ? "passed" : "failed",
            ...(!passed
                ? {
                    message: result.timedOut
                        ? "Validation timed out."
                        : result.stderr || "Validation command failed.",
                }
                : {}),
        });

        console.log(`${passed ? "✓" : "✗"} ${script}`);
    }

    const failed = checks.some(
        (check) => check.status === "failed",
    );

    const passed = checks.some(
        (check) => check.status === "passed",
    );

    const skipped = checks.some(
        (check) => check.status === "skipped",
    );

    return {
        status: failed
            ? "failed"
            : passed && skipped
                ? "incomplete"
                : passed
                    ? "passed"
                    : "skipped",
        checks,
    };
}

function skippedCheck(
    name: string,
    message: string,
): ValidationCheck {
    return {
        name,
        status: "skipped",
        message,
    };
}

async function readManifest(
    projectRoot: string,
): Promise<PackageManifest | undefined> {
    const manifestPath = path.join(projectRoot, "package.json");

    let content: string;

    try {
        content = await readFile(manifestPath, "utf8");
    } catch (error) {
        if (
            error instanceof Error &&
            "code" in error &&
            error.code === "ENOENT"
        ) {
            return undefined;
        }

        throw error;
    }

    const parsed: unknown = JSON.parse(content);

    if (
        parsed === null ||
        typeof parsed !== "object" ||
        Array.isArray(parsed)
    ) {
        throw new Error("Invalid package.json structure.");
    }

    const scripts = (parsed as Record<string, unknown>).scripts;

    if (scripts !== undefined) {
        if (
            scripts === null ||
            typeof scripts !== "object" ||
            Array.isArray(scripts) ||
            !Object.values(scripts).every(
                (script) => typeof script === "string",
            )
        ) {
            throw new Error("Invalid package.json scripts.");
        }
    }

    return parsed as PackageManifest;
}

async function runNpmScript(
    projectRoot: string,
    script: string,
) {
    try {
        return await runCommand({
            command: process.platform === "win32"
                ? "npm.cmd"
                : "npm",
            args: ["run", script],
            cwd: projectRoot,
            timeout: 120_000,
            shell: process.platform === "win32",
        });
    } catch {
        return {
            exitCode: null,
            stdout: "",
            stderr: "Failed to execute npm script.",
            timedOut: false,
        };
    }
}
