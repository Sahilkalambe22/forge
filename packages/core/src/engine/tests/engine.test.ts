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
});
