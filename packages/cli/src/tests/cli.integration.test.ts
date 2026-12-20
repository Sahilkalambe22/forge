// path: packages\cli\src\tests\cli.integration.test.ts

import {
    cp,
    mkdtemp,
    readFile,
    rm,
} from "node:fs/promises";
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

import { main } from "../index.js";

const fixtureRoot = path.resolve(
    process.cwd(),
    "tests",
    "fixtures",
    "react-basic",
);

describe("CLI integration", () => {
    let projectRoot: string;
    let logSpy: ReturnType<typeof vi.spyOn>;
    let errorSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(async () => {
        process.exitCode = 0;

        projectRoot = await mkdtemp(
            path.join(tmpdir(), "forge-cli-"),
        );

        await cp(fixtureRoot, projectRoot, {
            recursive: true,
        });

        logSpy = vi.spyOn(console, "log")
            .mockImplementation(() => {});

        errorSpy = vi.spyOn(console, "error")
            .mockImplementation(() => {});
    });

    afterEach(async () => {
        logSpy.mockRestore();
        errorSpy.mockRestore();

        process.exitCode = 0;

        await rm(projectRoot, {
            recursive: true,
            force: true,
        });
    });

    async function runCli(
        command: string,
        request: string,
    ): Promise<void> {
        await main([
            "node",
            "forge",
            command,
            request,
            projectRoot,
            ...(command === "apply" ? ["--yes"] : []),
        ]);
    }

    it("plans a rename without modifying project files", async () => {
        const appPath = path.join(
            projectRoot,
            "src",
            "App.tsx",
        );

        const original = await readFile(appPath, "utf8");

        await runCli(
            "plan",
            'rename component "Home" to "HomePage"',
        );

        const updated = await readFile(appPath, "utf8");

        expect(updated).toBe(original);
        expect(process.exitCode).toBe(0);

        expect(logSpy).toHaveBeenCalledWith(
            expect.stringContaining("Preview:"),
        );
    });

    it("applies a rename and validates the project", async () => {
        const homePath = path.join(
            projectRoot,
            "src",
            "Home.tsx",
        );

        const appPath = path.join(
            projectRoot,
            "src",
            "App.tsx",
        );

        await runCli(
            "apply",
            'rename component "Home" to "HomePage"',
        );

        const homeContent = await readFile(
            homePath,
            "utf8",
        );

        const appContent = await readFile(
            appPath,
            "utf8",
        );

        expect(homeContent).toContain("HomePage");
        expect(homeContent).not.toContain("function Home()");

        expect(appContent).toContain("HomePage");

        expect(logSpy).toHaveBeenCalledWith(
            expect.stringContaining("Applied"),
        );

        expect(logSpy).toHaveBeenCalledWith(
            "– typecheck: skipped",
        );

        expect(logSpy).toHaveBeenCalledWith(
            "– test: skipped",
        );

        expect(process.exitCode).toBe(0);
    });

    it("rejects unsupported requests without modifying files", async () => {
        const appPath = path.join(
            projectRoot,
            "src",
            "App.tsx",
        );

        const original = await readFile(appPath, "utf8");

        await runCli(
            "plan",
            "do something unsupported",
        );

        const updated = await readFile(appPath, "utf8");

        expect(updated).toBe(original);

        expect(errorSpy).toHaveBeenCalledWith(
            expect.stringContaining("Unsupported request."),
        );

        expect(process.exitCode).toBe(1);
    });
});
