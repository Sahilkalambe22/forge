import { readFile } from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";

interface PackageManifest {
    scripts?: Record<string, string>;
}

export async function validateProject(
    projectRoot: string,
): Promise<boolean> {
    const manifest = await readManifest(projectRoot);

    if (!manifest) {
        console.log("Validation skipped: package.json was not found.");
        return true;
    }

    const scripts = ["typecheck", "test"];
    let success = true;

    for (const script of scripts) {
        if (!manifest.scripts?.[script]) {
            console.log(`Validation skipped: npm run ${script} is not defined.`);
            continue;
        }

        console.log(`\nRunning npm run ${script}...`);
        const passed = await runNpmScript(projectRoot, script);

        console.log(
            `${passed ? "✓" : "✗"} ${script}`,
        );

        success = success && passed;
    }

    return success;
}

async function readManifest(
    projectRoot: string,
): Promise<PackageManifest | undefined> {
    try {
        return JSON.parse(
            await readFile(
                path.join(projectRoot, "package.json"),
                "utf8",
            ),
        ) as PackageManifest;
    } catch {
        return undefined;
    }
}

function runNpmScript(
    projectRoot: string,
    script: string,
): Promise<boolean> {
    return new Promise((resolve) => {
        try {
            const child = process.platform === "win32"
                ? spawn(
                    "cmd.exe",
                    ["/d", "/s", "/c", `npm.cmd run ${script}`],
                    {
                        cwd: projectRoot,
                        stdio: "inherit",
                    },
                )
                : spawn(
                    "npm",
                    ["run", script],
                    {
                        cwd: projectRoot,
                        stdio: "inherit",
                    },
                );

            child.once("error", () => resolve(false));
            child.once("exit", (code) => resolve(code === 0));
        } catch {
            resolve(false);
        }
    });
}
