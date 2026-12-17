// path: packages\core\src\tools\commandRunner.ts

import { spawn } from "node:child_process";
import type {
    CommandOptions,
    CommandResult,
} from "./types.js";

export function runCommand(
    options: CommandOptions,
): Promise<CommandResult> {
    return new Promise((resolve, reject) => {
        const child = spawn(
            options.command,
            options.args ?? [],
            {
                cwd: options.cwd,
                shell: options.shell ?? false,
                stdio: ["ignore", "pipe", "pipe"],
            },
        );

        let stdout = "";
        let stderr = "";
        let timedOut = false;
        let settled = false;
        let timer: ReturnType<typeof setTimeout> | undefined;

        const clearTimer = () => {
            if (timer) clearTimeout(timer);
        };

        const finish = (result: CommandResult) => {
            if (settled) return;
            settled = true;
            clearTimer();
            resolve(result);
        };

        child.stdout.on("data", (chunk: Buffer) => {
            stdout += chunk.toString();
        });

        child.stderr.on("data", (chunk: Buffer) => {
            stderr += chunk.toString();
        });

        child.once("exit", clearTimer);

        child.once("error", (error) => {
            if (settled) return;
            settled = true;
            clearTimer();
            reject(error);
        });

        child.once("close", (code) => {
            finish({
                exitCode: code,
                stdout,
                stderr,
                timedOut,
            });
        });

        timer = setTimeout(() => {
            if (settled) return;

            timedOut = true;

            if (process.platform === "win32" && child.pid !== undefined) {
                const killer = spawn(
                    "taskkill",
                    ["/pid", String(child.pid), "/t", "/f"],
                    { stdio: "ignore" },
                );

                killer.once("error", () => child.kill("SIGKILL"));
                killer.once("close", (code) => {
                    if (code !== 0) child.kill("SIGKILL");
                });
                return;
            }

            child.kill("SIGKILL");
        }, options.timeout ?? 120_000);
    });
}
