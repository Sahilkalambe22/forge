// path: packages\cli\src\validateProject.test.ts

import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runCommand } from "../../core/src/tools/index.js";
import { validateProject } from "./validateProject.js";

vi.mock("../../core/src/tools/index.js", () => ({
    runCommand: vi.fn(),
}));

describe("validateProject", () => {
    let projectRoot: string;
    let logSpy: ReturnType<typeof vi.spyOn>;
    let errorSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(async () => {
        vi.clearAllMocks();
        projectRoot = await mkdtemp(
            path.join(os.tmpdir(), "forge-validation-"),
        );

        logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
        errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(async () => {
        vi.restoreAllMocks();
        await rm(projectRoot, { recursive: true, force: true });
    });

    async function writeManifest(content: string): Promise<void> {
        await writeFile(
            path.join(projectRoot, "package.json"),
            content,
            "utf8",
        );
    }

    it("skips validation when package.json is missing", async () => {
        const result = await validateProject(projectRoot);

        expect(result).toBe(true);
        expect(runCommand).not.toHaveBeenCalled();
    });

    it("returns false when package.json contains invalid JSON", async () => {
        await writeManifest("{ invalid json");

        const result = await validateProject(projectRoot);

        expect(result).toBe(false);
        expect(errorSpy).toHaveBeenCalled();
        expect(runCommand).not.toHaveBeenCalled();
    });

    it.each([
        "null",
        "[]",
        JSON.stringify({ scripts: null }),
        JSON.stringify({ scripts: { test: 123 } }),
    ])("returns false when package.json has an invalid structure: %s", async (content) => {
        await writeManifest(content);

        const result = await validateProject(projectRoot);

        expect(result).toBe(false);
        expect(errorSpy).toHaveBeenCalled();
        expect(runCommand).not.toHaveBeenCalled();
    });

    it("skips scripts that are not defined", async () => {
        await writeManifest(JSON.stringify({ scripts: {} }));

        const result = await validateProject(projectRoot);

        expect(result).toBe(true);
        expect(runCommand).not.toHaveBeenCalled();
    });

    it("returns true when all defined scripts pass", async () => {
        await writeManifest(
            JSON.stringify({
                scripts: {
                    typecheck: "tsc --noEmit",
                    test: "vitest run",
                },
            }),
        );

        vi.mocked(runCommand).mockResolvedValue({
            exitCode: 0,
            stdout: "",
            stderr: "",
            timedOut: false,
        });

        const result = await validateProject(projectRoot);

        expect(result).toBe(true);
        expect(runCommand).toHaveBeenCalledTimes(2);
    });

    it("returns false when a script fails", async () => {
        await writeManifest(
            JSON.stringify({
                scripts: {
                    typecheck: "tsc --noEmit",
                },
            }),
        );

        vi.mocked(runCommand).mockResolvedValue({
            exitCode: 1,
            stdout: "",
            stderr: "TypeScript errors",
            timedOut: false,
        });

        const result = await validateProject(projectRoot);

        expect(result).toBe(false);
        expect(runCommand).toHaveBeenCalledTimes(1);
    });

    it("returns false when a script times out", async () => {
        await writeManifest(
            JSON.stringify({
                scripts: {
                    test: "vitest run",
                },
            }),
        );

        vi.mocked(runCommand).mockResolvedValue({
            exitCode: null,
            stdout: "",
            stderr: "",
            timedOut: true,
        });

        const result = await validateProject(projectRoot);

        expect(result).toBe(false);
    });

    it("returns false when the command cannot be started", async () => {
        await writeManifest(
            JSON.stringify({
                scripts: {
                    test: "vitest run",
                },
            }),
        );

        vi.mocked(runCommand).mockRejectedValue(
            new Error("Executable not found"),
        );

        const result = await validateProject(projectRoot);

        expect(result).toBe(false);
    });
});
