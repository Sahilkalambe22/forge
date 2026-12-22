import { describe, expect, it, vi } from "vitest";

import { AnalyzerRunner } from "../../analyzer/index.js";
import { Editor } from "../../editor/index.js";
import type { FileEdit } from "../../editor/types.js";
import { ForgeEngine } from "../engine.js";
import type { Repository } from "../../repository/index.js";
import type { RepositoryIntelligence } from "../../intelligence/index.js";
import type { Planner, PlannerTask } from "../../planner/index.js";
import type { RenameOperation } from "../../operations/index.js";
import type { Workspace } from "../../workspace/index.js";
import { WorkspaceApplyError } from "../../workspace/types.js";

describe("ForgeEngine", () => {
    it("only applies an explicit successful preview", async () => {
        const apply = vi.fn(async (edits: readonly FileEdit[]) => ({
            applied: edits.length,
        }));

        const workspace: Workspace = { apply };

        let engine: ForgeEngine;

        engine = new ForgeEngine(
            {} as Repository,
            {} as RepositoryIntelligence,
            {} as Planner,
            {} as AnalyzerRunner,
            {} as Editor,
            workspace,
            async () => engine,
        );

        const operation: RenameOperation = {
            kind: "rename",
            entityId: "component:App",
            data: {
                newName: "AppShell",
            },
        };

        const edit: FileEdit = {
            path: "src/App.tsx",
            original: "export default function App() {}",
            updated: "export default function AppShell() {}",
        };

        vi.spyOn(engine, "plan").mockReturnValue([operation]);
        vi.spyOn(engine, "execute").mockReturnValue({
            success: true,
            edits: [edit],
            diagnostics: [],
        });

        const preview = await engine.run({} as PlannerTask);

        expect(preview.success).toBe(true);
        expect(preview.workspace.applied).toBe(0);
        expect(apply).not.toHaveBeenCalled();

        const applied = await engine.apply(preview);

        expect(applied.workspace.applied).toBe(1);
        expect(apply).toHaveBeenCalledWith([edit]);
    });

    it("refuses to apply a failed preview", async () => {
        const apply = vi.fn(async (edits: readonly FileEdit[]) => ({
            applied: edits.length,
        }));
        const workspace: Workspace = { apply };
        let engine: ForgeEngine;

        engine = new ForgeEngine(
            {} as Repository,
            {} as RepositoryIntelligence,
            {} as Planner,
            {} as AnalyzerRunner,
            {} as Editor,
            workspace,
            async () => engine,
        );

        vi.spyOn(engine, "plan").mockReturnValue([
            {
                kind: "rename",
                entityId: "component:Missing",
                data: {
                    newName: "Found",
                },
            },
        ]);
        vi.spyOn(engine, "execute").mockReturnValue({
            success: false,
            edits: [],
            diagnostics: ["Unable to resolve entity"],
        });

        const preview = await engine.run({} as PlannerTask);
        const result = await engine.apply(preview);

        expect(result.success).toBe(false);
        expect(result.workspace.applied).toBe(0);
        expect(apply).not.toHaveBeenCalled();
    });

    it("skips workspace and repository refresh when there are no edits", async () => {
        let engine: ForgeEngine;

        const apply = vi.fn(async () => ({ applied: 0 }));
        const refresh = vi.fn(async () => engine);

        engine = new ForgeEngine(
            {} as Repository,
            {} as RepositoryIntelligence,
            {} as Planner,
            {} as AnalyzerRunner,
            {} as Editor,
            { apply },
            refresh,
        );

        const result = await engine.apply({
            success: true,
            operations: [],
            edits: [],
            diagnostics: [],
            workspace: { applied: 0 },
        });

        expect(result.success).toBe(true);
        expect(result.workspace.applied).toBe(0);
        expect(apply).not.toHaveBeenCalled();
        expect(refresh).not.toHaveBeenCalled();
    });

    it("adopts the refreshed repository after applying edits", async () => {
        const updatedRepository = {} as Repository;
        const updatedIntelligence = {} as RepositoryIntelligence;

        let refreshedEngine!: ForgeEngine;

        refreshedEngine = new ForgeEngine(
            updatedRepository,
            updatedIntelligence,
            {} as Planner,
            {} as AnalyzerRunner,
            {} as Editor,
            { apply: vi.fn(async () => ({ applied: 1 })) },
            async () => refreshedEngine,
        );

        let engine!: ForgeEngine;

        engine = new ForgeEngine(
            {} as Repository,
            {} as RepositoryIntelligence,
            {} as Planner,
            {} as AnalyzerRunner,
            {} as Editor,
            { apply: vi.fn(async () => ({ applied: 1 })) },
            async () => refreshedEngine,
        );

        const result = await engine.apply({
            success: true,
            operations: [],
            edits: [{
                path: "src/App.tsx",
                original: "old",
                updated: "new",
            }],
            diagnostics: [],
            workspace: { applied: 0 },
        });

        expect(result.success).toBe(true);
        expect(engine.repository).toBe(updatedRepository);
        expect(engine.intelligence).toBe(updatedIntelligence);
    });

    it("recovers synchronization after a failed refresh", async () => {
        const planner = {
            plan: vi.fn().mockReturnValue([]),
        } as unknown as Planner;

        let refreshedEngine!: ForgeEngine;

        refreshedEngine = new ForgeEngine(
            {} as Repository,
            {} as RepositoryIntelligence,
            planner,
            {} as AnalyzerRunner,
            {} as Editor,
            { apply: vi.fn(async () => ({ applied: 1 })) },
            async () => refreshedEngine,
        );

        const refresh = vi.fn()
            .mockRejectedValueOnce(new Error("Temporary refresh failure"))
            .mockResolvedValueOnce(refreshedEngine);

        const engine = new ForgeEngine(
            {} as Repository,
            {} as RepositoryIntelligence,
            planner,
            {} as AnalyzerRunner,
            {} as Editor,
            { apply: vi.fn(async () => ({ applied: 1 })) },
            refresh,
        );

        const result = await engine.apply({
            success: true,
            operations: [],
            edits: [{
                path: "src/App.tsx",
                original: "old",
                updated: "new",
            }],
            diagnostics: [],
            workspace: { applied: 0 },
        });

        expect(result.success).toBe(false);
        expect(result.diagnostics[0]).toContain(
            "repository refresh failed",
        );

        expect(() => engine.plan({} as PlannerTask)).toThrow(
            "Repository state is stale",
        );

        await engine.refreshRepository();

        expect(engine.plan({} as PlannerTask)).toEqual([]);
        expect(refresh).toHaveBeenCalledTimes(2);
    });

    it("refreshes the repository after a workspace failure", async () => {
        const planner = {
            plan: vi.fn().mockReturnValue([]),
        } as unknown as Planner;

        let refreshedEngine!: ForgeEngine;

        refreshedEngine = new ForgeEngine(
            {} as Repository,
            {} as RepositoryIntelligence,
            planner,
            {} as AnalyzerRunner,
            {} as Editor,
            { apply: vi.fn(async () => ({ applied: 0 })) },
            async () => refreshedEngine,
        );

        const workspaceError = new Error("Workspace apply failed");

        const engine = new ForgeEngine(
            {} as Repository,
            {} as RepositoryIntelligence,
            planner,
            {} as AnalyzerRunner,
            {} as Editor,
            {
                apply: vi.fn(async () => {
                    throw workspaceError;
                }),
            },
            async () => refreshedEngine,
        );

        await expect(
            engine.apply({
                success: true,
                operations: [],
                edits: [{
                    path: "src/App.tsx",
                    original: "old",
                    updated: "new",
                }],
                diagnostics: [],
                workspace: { applied: 0 },
            }),
        ).rejects.toBe(workspaceError);

        expect(engine.repository).toBe(refreshedEngine.repository);
        expect(engine.plan({} as PlannerTask)).toEqual([]);
    });

    it("preserves workspace recovery details after repository refresh", async () => {
        const planner = {
            plan: vi.fn().mockReturnValue([]),
        } as unknown as Planner;

        let refreshedEngine!: ForgeEngine;

        refreshedEngine = new ForgeEngine(
            {} as Repository,
            {} as RepositoryIntelligence,
            planner,
            {} as AnalyzerRunner,
            {} as Editor,
            { apply: vi.fn(async () => ({ applied: 0 })) },
            async () => refreshedEngine,
        );

        const workspaceError = new WorkspaceApplyError(
            "Failed to apply edits and fully recover the workspace.",
            new Error("Apply failed"),
            [
                {
                    operation: "restore-file",
                    path: "src/App.tsx",
                    error: new Error("Rollback failed"),
                },
            ],
        );

        const engine = new ForgeEngine(
            {} as Repository,
            {} as RepositoryIntelligence,
            planner,
            {} as AnalyzerRunner,
            {} as Editor,
            {
                apply: vi.fn(async () => {
                    throw workspaceError;
                }),
            },
            async () => refreshedEngine,
        );

        await expect(
            engine.apply({
                success: true,
                operations: [],
                edits: [
                    {
                        path: "src/App.tsx",
                        original: "old",
                        updated: "new",
                    },
                ],
                diagnostics: [],
                workspace: { applied: 0 },
            }),
        ).rejects.toBe(workspaceError);

        expect(workspaceError.recoveryFailures).toHaveLength(1);
        expect(workspaceError.recoveryFailures[0].path).toBe(
            "src/App.tsx",
        );

        expect(engine.repository).toBe(refreshedEngine.repository);
        expect(engine.plan({} as PlannerTask)).toEqual([]);
    });

    it("marks the engine stale when workspace and refresh both fail", async () => {
        const planner = {
            plan: vi.fn().mockReturnValue([]),
        } as unknown as Planner;

        const engine = new ForgeEngine(
            {} as Repository,
            {} as RepositoryIntelligence,
            planner,
            {} as AnalyzerRunner,
            {} as Editor,
            {
                apply: vi.fn(async () => {
                    throw new Error("Workspace apply failed");
                }),
            },
            async () => {
                throw new Error("Repository refresh failed");
            },
        );

        await expect(
            engine.apply({
                success: true,
                operations: [],
                edits: [{
                    path: "src/App.tsx",
                    original: "old",
                    updated: "new",
                }],
                diagnostics: [],
                workspace: { applied: 0 },
            }),
        ).rejects.toBeInstanceOf(AggregateError);

        expect(() => engine.plan({} as PlannerTask)).toThrow(
            "Repository state is stale",
        );
    });

    it("preserves workspace recovery details when repository refresh also fails", async () => {
        const workspaceError = new WorkspaceApplyError(
            "Failed to apply edits and fully recover the workspace.",
            new Error("Apply failed"),
            [
                {
                    operation: "restore-file",
                    path: "src/App.tsx",
                    error: new Error("Rollback failed"),
                },
            ],
        );

        const refreshError = new Error("Repository refresh failed");

        const engine = new ForgeEngine(
            {} as Repository,
            {} as RepositoryIntelligence,
            {
                plan: vi.fn().mockReturnValue([]),
            } as unknown as Planner,
            {} as AnalyzerRunner,
            {} as Editor,
            {
                apply: vi.fn(async () => {
                    throw workspaceError;
                }),
            },
            async () => {
                throw refreshError;
            },
        );

        let caughtError: unknown;

        try {
            await engine.apply({
                success: true,
                operations: [],
                edits: [
                    {
                        path: "src/App.tsx",
                        original: "old",
                        updated: "new",
                    },
                ],
                diagnostics: [],
                workspace: { applied: 0 },
            });
        } catch (error) {
            caughtError = error;
        }

        expect(caughtError).toBeInstanceOf(AggregateError);

        const aggregateError = caughtError as AggregateError;

        expect(aggregateError.errors).toEqual([
            workspaceError,
            refreshError,
        ]);

        expect(aggregateError.errors[0]).toBeInstanceOf(
            WorkspaceApplyError,
        );

        expect(
            (aggregateError.errors[0] as WorkspaceApplyError)
                .recoveryFailures[0].path,
        ).toBe("src/App.tsx");

        expect(() => engine.plan({} as PlannerTask)).toThrow(
            "Repository state is stale",
        );
    });

    it("keeps the engine stale when an explicit refresh fails", async () => {
        const engine = new ForgeEngine(
            {} as Repository,
            {} as RepositoryIntelligence,
            {} as Planner,
            {} as AnalyzerRunner,
            {} as Editor,
            { apply: vi.fn(async () => ({ applied: 0 })) },
            async () => {
                throw new Error("Repository refresh failed");
            },
        );

        await expect(
            engine.refreshRepository(),
        ).rejects.toThrow("Repository refresh failed");

        expect(() => engine.plan({} as PlannerTask)).toThrow(
            "Repository state is stale",
        );
    });
    it("discards partial edits when any operation fails", async () => {
        let engine: ForgeEngine;

        engine = new ForgeEngine(
            {} as Repository,
            {} as RepositoryIntelligence,
            {} as Planner,
            {} as AnalyzerRunner,
            {} as Editor,
            { apply: vi.fn(async () => ({ applied: 0 })) },
            async () => engine,
        );

        const successfulOperation: RenameOperation = {
            kind: "rename",
            entityId: "component:App",
            data: { newName: "AppShell" },
        };

        const failedOperation: RenameOperation = {
            kind: "rename",
            entityId: "component:Missing",
            data: { newName: "Missing" },
        };

        const edit: FileEdit = {
            path: "src/App.tsx",
            original: "export default function App() {}",
            updated: "export default function AppShell() {}",
        };

        vi.spyOn(engine, "plan").mockReturnValue([
            successfulOperation,
            failedOperation,
        ]);

        vi.spyOn(engine, "execute")
            .mockReturnValueOnce({
                success: true,
                edits: [edit],
                diagnostics: [],
            })
            .mockReturnValueOnce({
                success: false,
                edits: [],
                diagnostics: ["Unable to resolve entity"],
            });

        const preview = await engine.run({} as PlannerTask);

        expect(preview.success).toBe(false);
        expect(preview.edits).toEqual([]);
        expect(preview.diagnostics).toEqual([
            "Unable to resolve entity",
        ]);
        expect(engine.execute).toHaveBeenCalledTimes(2);
    });
});
