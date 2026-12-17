// path: packages\cli\src\validateProject.ts

import { readFile } from "node:fs/promises";
import path from "node:path";
import { runCommand } from "../../core/src/tools/index.js";

interface PackageManifest {
    scripts?: Record<string, string>;
}

export async function validateProject(
    projectRoot: string,
): Promise<boolean> {
    let manifest: PackageManifest | undefined;

    try {
        manifest = await readManifest(projectRoot);
    } catch {
        console.error(
            "Validation failed: package.json is invalid or unreadable.",
        );
        return false;
    }

    if (!manifest) {
        console.log("Validation skipped: package.json was not found.");
        return true;
    }

    const scripts = ["typecheck", "test"];
    let success = true;

    for (const script of scripts) {
        if (!manifest.scripts?.[script]) {
            console.log(
                `Validation skipped: npm run ${script} is not defined.`,
            );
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

        const passed = result.exitCode === 0 && !result.timedOut;

        console.log(`${passed ? "✓" : "✗"} ${script}`);

        success = success && passed;
    }

    return success;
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
