// path: packages\core\src\tools\commandRunner.test.ts

import { describe, expect, it } from "vitest";
import { runCommand } from "./commandRunner.js";

describe("runCommand", () => {
    it("runs a command successfully", async () => {
        const result = await runCommand({
            command: process.execPath,
            args: ["-e", "process.exit(0)"],
            cwd: process.cwd(),
        });

        expect(result.exitCode).toBe(0);
        expect(result.timedOut).toBe(false);
    });

    it("captures stdout and stderr", async () => {
        const result = await runCommand({
            command: process.execPath,
            args: [
                "-e",
                "console.log('hello'); console.error('error');",
            ],
            cwd: process.cwd(),
        });

        expect(result.stdout).toContain("hello");
        expect(result.stderr).toContain("error");
        expect(result.exitCode).toBe(0);
    });

    it("returns a non-zero exit code for failed commands", async () => {
        const result = await runCommand({
            command: process.execPath,
            args: ["-e", "process.exit(1)"],
            cwd: process.cwd(),
        });

        expect(result.exitCode).toBe(1);
    });

    it("kills a command when it exceeds the timeout", async () => {
        const result = await runCommand({
            command: process.execPath,
            args: [
                "-e",
                "setInterval(() => {}, 1000)",
            ],
            cwd: process.cwd(),
            timeout: 100,
        });

        expect(result.timedOut).toBe(true);
        expect(result.exitCode).not.toBe(0);
    });

    it("rejects when the executable does not exist", async () => {
        await expect(
            runCommand({
                command: "non-existent-forge-command",
                cwd: process.cwd(),
            }),
        ).rejects.toThrow();
    });
});
