// path: packages\cli\src\tests\validateProject.test.ts

import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import { runCommand } from "../../../core/src/tools/index.js";
import { validateProject } from "../validateProject.js";

vi.mock("../../../core/src/tools/index.js", () => ({
    runCommand: vi.fn(),
}));

describe("validateProject", () => {
    let projectRoot: string;
    let logSpy: ReturnType<typeof vi.spyOn>;
    let errorSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(async () => {
        vi.clearAllMocks();

        projectRoot = await mkdtemp(
            path.join(tmpdir(), "forge-validation-"),
        );

        logSpy = vi.spyOn(console, "log")
            .mockImplementation(() => {});

        errorSpy = vi.spyOn(console, "error")
            .mockImplementation(() => {});
    });

    afterEach(async () => {
        vi.restoreAllMocks();

        await rm(projectRoot, {
            recursive: true,
            force: true,
        });
    });

    async function writeManifest(
        content: string,
    ): Promise<void> {
        await writeFile(
            path.join(projectRoot, "package.json"),
            content,
            "utf8",
        );
    }

    it("skips validation when package.json is missing", async () => {
        const result = await validateProject(projectRoot);

        expect(result).toEqual({
            status: "skipped",
            checks: [
                {
                    name: "typecheck",
                    status: "skipped",
                    message: "package.json was not found.",
                },
                {
                    name: "test",
                    status: "skipped",
                    message: "package.json was not found.",
                },
            ],
        });

        expect(runCommand).not.toHaveBeenCalled();
    });

    it("rejects invalid JSON in package.json", async () => {
        await writeManifest("{ invalid json");

        const result = await validateProject(projectRoot);

        expect(result.status).toBe("failed");
        expect(result.checks).toEqual([
            {
                name: "package.json",
                status: "failed",
                message: "Invalid or unreadable package.json.",
            },
        ]);

        expect(errorSpy).toHaveBeenCalled();
        expect(runCommand).not.toHaveBeenCalled();
    });

    it.each([
        "null",
        "[]",
        JSON.stringify({ scripts: null }),
        JSON.stringify({ scripts: { test: 123 } }),
    ])(
        "rejects invalid package.json structures: %s",
        async (content) => {
            await writeManifest(content);

            const result = await validateProject(projectRoot);

            expect(result.status).toBe("failed");
            expect(result.checks[0].status).toBe("failed");
            expect(runCommand).not.toHaveBeenCalled();
        },
    );

    it("skips scripts that are not defined", async () => {
        await writeManifest(JSON.stringify({
            scripts: {},
        }));

        const result = await validateProject(projectRoot);

        expect(result).toEqual({
            status: "skipped",
            checks: [
                {
                    name: "typecheck",
                    status: "skipped",
                    message: "npm run typecheck is not defined.",
                },
                {
                    name: "test",
                    status: "skipped",
                    message: "npm run test is not defined.",
                },
            ],
        });

        expect(runCommand).not.toHaveBeenCalled();
    });

    it("passes when all declared scripts succeed", async () => {
        await writeManifest(JSON.stringify({
            scripts: {
                typecheck: "tsc --noEmit",
                test: "vitest run",
            },
        }));

        vi.mocked(runCommand).mockResolvedValue({
            exitCode: 0,
            stdout: "",
            stderr: "",
            timedOut: false,
        });

        const result = await validateProject(projectRoot);

        expect(result).toEqual({
            status: "passed",
            checks: [
                { name: "typecheck", status: "passed" },
                { name: "test", status: "passed" },
            ],
        });

        expect(runCommand).toHaveBeenCalledTimes(2);
    });

    it("returns incomplete when some checks pass and others skip", async () => {
        await writeManifest(JSON.stringify({
            scripts: {
                typecheck: "tsc --noEmit",
            },
        }));

        vi.mocked(runCommand).mockResolvedValue({
            exitCode: 0,
            stdout: "",
            stderr: "",
            timedOut: false,
        });

        const result = await validateProject(projectRoot);

        expect(result.status).toBe("incomplete");
        expect(result.checks).toEqual([
            { name: "typecheck", status: "passed" },
            {
                name: "test",
                status: "skipped",
                message: "npm run test is not defined.",
            },
        ]);

        expect(runCommand).toHaveBeenCalledTimes(1);
    });

    it("marks a script as failed when it exits unsuccessfully", async () => {
        await writeManifest(JSON.stringify({
            scripts: {
                typecheck: "tsc --noEmit",
            },
        }));

        vi.mocked(runCommand).mockResolvedValue({
            exitCode: 1,
            stdout: "",
            stderr: "TypeScript errors",
            timedOut: false,
        });

        const result = await validateProject(projectRoot);

        expect(result.status).toBe("failed");
        expect(result.checks).toEqual([
            {
                name: "typecheck",
                status: "failed",
                message: "TypeScript errors",
            },
            {
                name: "test",
                status: "skipped",
                message: "npm run test is not defined.",
            },
        ]);
    });

    it("marks a script as failed when it times out", async () => {
        await writeManifest(JSON.stringify({
            scripts: {
                test: "vitest run",
            },
        }));

        vi.mocked(runCommand).mockResolvedValue({
            exitCode: null,
            stdout: "",
            stderr: "",
            timedOut: true,
        });

        const result = await validateProject(projectRoot);

        expect(result.status).toBe("failed");
        expect(result.checks).toEqual([
            {
                name: "typecheck",
                status: "skipped",
                message: "npm run typecheck is not defined.",
            },
            {
                name: "test",
                status: "failed",
                message: "Validation timed out.",
            },
        ]);
    });

    it("marks a script as failed when execution throws", async () => {
        await writeManifest(JSON.stringify({
            scripts: {
                test: "vitest run",
            },
        }));

        vi.mocked(runCommand).mockRejectedValue(
            new Error("Executable not found"),
        );

        const result = await validateProject(projectRoot);

        expect(result.status).toBe("failed");
        expect(result.checks[1]).toMatchObject({
            name: "test",
            status: "failed",
            message: "Failed to execute npm script.",
        });
    });
});
