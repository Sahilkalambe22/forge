// path: packages\cli\src\tests\cli.test.ts

import path from "node:path";
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
    scanRepository: vi.fn(),
    createForgeEngine: vi.fn(),
    confirm: vi.fn(),
    formatPreview: vi.fn(),
    parsePlannerRequest: vi.fn(),
    validateProject: vi.fn(),
    run: vi.fn(),
    analyze: vi.fn(),
    apply: vi.fn(),
}));

vi.mock("@inquirer/prompts", () => ({
    confirm: mocks.confirm,
}));

vi.mock("../../../core/src/scanner/scanner.js", () => ({
    scanRepository: mocks.scanRepository,
}));

vi.mock("../../../core/src/engine/builder.js", () => ({
    createForgeEngine: mocks.createForgeEngine,
}));

vi.mock("../../../plugins/mern/src/index.js", () => ({
    mernPlugin: {},
}));

vi.mock("../preview.js", () => ({
    formatPreview: mocks.formatPreview,
}));

vi.mock("../plannerRequest.js", () => ({
    parsePlannerRequest: mocks.parsePlannerRequest,
}));

vi.mock("../validateProject.js", () => ({
    validateProject: mocks.validateProject,
}));

import { createProgram, main } from "../index.js";

const successfulResult = {
    success: true,
    operations: [],
    edits: [],
    diagnostics: [],
    workspace: { applied: 0 },
};

const failedResult = {
    ...successfulResult,
    success: false,
    diagnostics: ["Planning failed"],
};

const engine = {
    run: mocks.run,
    analyze: mocks.analyze,
    apply: mocks.apply,
};

async function execute(
    args: string[],
): Promise<void> {
    await createProgram().parseAsync([
        "node",
        "forge",
        ...args,
    ]);
}

describe("CLI commands", () => {
    let logSpy: ReturnType<typeof vi.spyOn>;
    let errorSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
        vi.clearAllMocks();
        process.exitCode = 0;

        logSpy = vi.spyOn(console, "log")
            .mockImplementation(() => { });

        errorSpy = vi.spyOn(console, "error")
            .mockImplementation(() => { });

        mocks.createForgeEngine.mockResolvedValue(engine);
        mocks.run.mockResolvedValue(successfulResult);
        mocks.analyze.mockResolvedValue({
            diagnostics: [],
        });
        mocks.apply.mockResolvedValue({
            ...successfulResult,
            workspace: { applied: 1 },
        });
        mocks.formatPreview.mockReturnValue("Preview output");
        mocks.parsePlannerRequest.mockReturnValue({
            intent: "rename",
            target: {
                type: "component",
                name: "App",
            },
            parameters: {
                newName: "AppShell",
            },
        });
        mocks.confirm.mockResolvedValue(true);
        mocks.validateProject.mockResolvedValue({
            success: true,
            checks: [
                { name: "typecheck", status: "passed" },
                { name: "test", status: "passed" },
            ],
        });
    });

    afterEach(() => {
        logSpy.mockRestore();
        errorSpy.mockRestore();
        process.exitCode = 0;
    });

    it("runs the repository scanner", async () => {
        await execute(["scan"]);

        expect(mocks.scanRepository).toHaveBeenCalledOnce();
    });

    it("analyzes the specified project", async () => {
        await execute(["analyze", "sample-project"]);

        expect(mocks.createForgeEngine).toHaveBeenCalledWith(
            path.resolve("sample-project"),
            [{}],
        );

        expect(mocks.analyze).toHaveBeenCalledOnce();
        expect(logSpy).toHaveBeenCalledWith("Total diagnostics: 0");
    });

    it("prints analysis diagnostics", async () => {
        mocks.analyze.mockResolvedValue({
            diagnostics: [{
                severity: "warning",
                code: "TEST_WARNING",
                file: "src/App.tsx",
                message: "Example warning",
                relatedFiles: ["src/main.tsx"],
            }],
        });

        await execute(["analyze"]);

        expect(logSpy).toHaveBeenCalledWith(
            "[warning] TEST_WARNING (src/App.tsx): Example warning",
        );

        expect(logSpy).toHaveBeenCalledWith(
            "  Related files: src/main.tsx",
        );
    });

    it("generates a plan preview", async () => {
        await execute([
            "plan",
            'rename component "App" to "AppShell"',
            "sample-project",
        ]);

        expect(mocks.run).toHaveBeenCalledOnce();
        expect(mocks.formatPreview).toHaveBeenCalledOnce();
        expect(logSpy).toHaveBeenCalledWith("Preview output");
    });

    it("sets a failure exit code when planning fails", async () => {
        mocks.run.mockResolvedValue(failedResult);

        await execute([
            "plan",
            'rename component "App" to "AppShell"',
        ]);

        expect(process.exitCode).toBe(1);
    });

    it("asks for confirmation before applying changes", async () => {
        await execute([
            "apply",
            'rename component "App" to "AppShell"',
        ]);

        expect(mocks.confirm).toHaveBeenCalledWith({
            message: "Apply this change?",
            default: false,
        });

        expect(mocks.apply).toHaveBeenCalledOnce();
        expect(mocks.validateProject).toHaveBeenCalledOnce();
    });

    it("does not apply changes when confirmation is rejected", async () => {
        mocks.confirm.mockResolvedValue(false);

        await execute([
            "apply",
            'rename component "App" to "AppShell"',
        ]);

        expect(mocks.apply).not.toHaveBeenCalled();
        expect(mocks.validateProject).not.toHaveBeenCalled();
        expect(logSpy).toHaveBeenCalledWith("No changes applied.");
    });

    it("skips confirmation when --yes is provided", async () => {
        await execute([
            "apply",
            'rename component "App" to "AppShell"',
            "--yes",
        ]);

        expect(mocks.confirm).not.toHaveBeenCalled();
        expect(mocks.apply).toHaveBeenCalledOnce();
        expect(mocks.validateProject).toHaveBeenCalledOnce();
    });

    it("does not apply changes when planning fails", async () => {
        mocks.run.mockResolvedValue(failedResult);

        await execute([
            "apply",
            'rename component "App" to "AppShell"',
            "--yes",
        ]);

        expect(mocks.apply).not.toHaveBeenCalled();
        expect(mocks.validateProject).not.toHaveBeenCalled();
        expect(process.exitCode).toBe(1);
    });

    it("does not validate when applying changes fails", async () => {
        mocks.apply.mockResolvedValue({
            ...successfulResult,
            success: false,
            diagnostics: ["Apply failed"],
            workspace: { applied: 0 },
        });

        await execute([
            "apply",
            'rename component "App" to "AppShell"',
            "--yes",
        ]);

        expect(mocks.validateProject).not.toHaveBeenCalled();
        expect(process.exitCode).toBe(1);
    });

    it("sets a failure exit code when project validation fails", async () => {
        mocks.validateProject.mockResolvedValue({
            success: false,
            status: "failed",
            checks: [
                {
                    name: "typecheck",
                    status: "failed",
                    message: "TypeScript errors",
                },
                { name: "test", status: "passed" },
            ],
        });

        await execute([
            "apply",
            'rename component "App" to "AppShell"',
            "--yes",
        ]);

        expect(mocks.apply).toHaveBeenCalledOnce();
        expect(mocks.validateProject).toHaveBeenCalledOnce();
        expect(process.exitCode).toBe(1);
    });

    it("rejects invalid requests before initializing the engine", async () => {
        mocks.parsePlannerRequest.mockImplementation(() => {
            throw new Error("Unsupported request.");
        });

        await expect(
            execute(["plan", "do something unsupported"]),
        ).rejects.toThrow("Unsupported request.");

        expect(mocks.createForgeEngine).not.toHaveBeenCalled();
        expect(mocks.run).not.toHaveBeenCalled();
    });

    it("rejects invalid requests before applying changes", async () => {
        mocks.parsePlannerRequest.mockImplementation(() => {
            throw new Error("Unsupported request.");
        });

        await expect(
            execute(["apply", "do something unsupported", "--yes"]),
        ).rejects.toThrow("Unsupported request.");

        expect(mocks.createForgeEngine).not.toHaveBeenCalled();
        expect(mocks.run).not.toHaveBeenCalled();
        expect(mocks.apply).not.toHaveBeenCalled();
    });

    it("reports unsupported requests through the CLI entry point", async () => {
        mocks.parsePlannerRequest.mockImplementation(() => {
            throw new Error("Unsupported request.");
        });

        await main([
            "node",
            "forge",
            "plan",
            "do something unsupported",
        ]);

        expect(errorSpy).toHaveBeenCalledWith(
            "Unsupported request.",
        );

        expect(process.exitCode).toBe(1);
        expect(mocks.createForgeEngine).not.toHaveBeenCalled();
        expect(mocks.run).not.toHaveBeenCalled();
    });

    it("reports empty requests through the CLI entry point", async () => {
        mocks.parsePlannerRequest.mockImplementation(() => {
            throw new Error("Request cannot be empty.");
        });

        await main([
            "node",
            "forge",
            "plan",
            "",
        ]);

        expect(errorSpy).toHaveBeenCalledWith(
            "Request cannot be empty.",
        );

        expect(process.exitCode).toBe(1);
        expect(mocks.createForgeEngine).not.toHaveBeenCalled();
        expect(mocks.run).not.toHaveBeenCalled();
    });
});
