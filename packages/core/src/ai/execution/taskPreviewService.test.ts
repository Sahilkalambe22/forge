// path: packages\core\src\ai\execution\taskPreviewService.test.ts

import { describe, expect, it, vi } from "vitest";

import type { ForgeEngine } from "../../engine/engine.js";
import type { FileEdit } from "../../editor/types.js";
import type { RepositoryFileOverlay } from "../../shared/types.js";
import type { AIPlan } from "../planning/aiPlan.js";
import type { AIPlannerTask } from "../contracts/response.js";
import type { Operation } from "../../operations/index.js";

import { AIExecutionManager } from "./executionManager.js";
import { AITaskPreviewService } from "./taskPreviewService.js";

function createPlan(): AIPlan {
    const createTask = (
        id: string,
        name: string,
        dependsOn: string[] = [],
    ) => ({
        id,
        description: `Rename ${name}.`,
        dependsOn,
        task: {
            intent: "rename" as const,
            target: {
                type: "component" as const,
                name,
            },
            parameters: {
                newName: `${name}Updated`,
            },
        },
    });

    return {
        id: "plan-1",
        version: 1,
        summary: "Rename components.",
        tasks: [
            createTask("task-1", "App"),
            createTask("task-2", "Header", ["task-1"]),
            createTask("task-3", "Footer"),
        ],
    };
}

function createEdit(path: string): FileEdit {
    return {
        path,
        original: `function ${path}() {}`,
        updated: `function ${path}Updated() {}`,
    };
}

function getOperationEntityId(operation: Operation): string {
    if (operation.kind === "rename") {
        return operation.entityId;
    }

    throw new Error(
        `Unexpected operation kind: ${operation.kind}`,
    );
}

function createOperation(name: string): Operation {
    return {
        kind: "rename",
        entityId: `component:${name}`,
        data: {
            newName: `${name}Updated`,
        },
    };
}

function createMockEngine(
    options: {
        execute?: (operation: Operation) => {
            success: boolean;
            edits: FileEdit[];
            diagnostics: string[];
        };
        createPreviewEngine?: (
            overlay: RepositoryFileOverlay,
        ) => Promise<ForgeEngine>;
    } = {},
): ForgeEngine {
    let engine: ForgeEngine;

    const createPreviewEngine =
        options.createPreviewEngine ??
        (async (): Promise<ForgeEngine> => engine);

    engine = {
        assertAIPlanApproved: vi.fn(),

        plan: vi.fn((task: AIPlannerTask) => [
            createOperation(task.target.name),
        ]),

        execute: vi.fn((operation: Operation) =>
            options.execute
                ? options.execute(operation)
                : {
                    success: true,
                    edits: [
                        createEdit(
                            getOperationEntityId(operation),
                        ),
                    ],
                    diagnostics: [],
                },
        ),
        getRepositoryRevision: vi.fn(() => 0),
        createPendingAITaskBatchApproval: vi.fn(),

        createPreviewEngine: vi.fn(createPreviewEngine),
    } as unknown as ForgeEngine;

    return engine;
}

describe("AITaskPreviewService", () => {
    it("requires plan approval before previewing tasks", async () => {
        const plan = createPlan();
        const engine = createMockEngine();
        const manager = new AIExecutionManager();

        const service = new AITaskPreviewService(
            engine,
            manager,
        );

        vi.mocked(engine.assertAIPlanApproved).mockImplementation(
            () => {
                throw new Error("Plan is not approved.");
            },
        );

        await expect(service.preview(plan)).rejects.toThrow(
            "Plan is not approved.",
        );

        expect(manager.get(plan.id)).toBeUndefined();
        expect(engine.plan).not.toHaveBeenCalled();
    });

    it("previews dependent tasks using the accumulated overlay", async () => {
        const plan = createPlan();
        const manager = new AIExecutionManager();

        const receivedOverlays: RepositoryFileOverlay[] = [];
        const previewEngine = createMockEngine();

        const engine = createMockEngine({
            createPreviewEngine: async overlay => {
                receivedOverlays.push(new Map(overlay));
                return previewEngine;
            },
        });

        const service = new AITaskPreviewService(
            engine,
            manager,
        );

        const result = await service.preview(plan);

        expect(result.success).toBe(true);

        expect(result.tasks.map(task => task.status)).toEqual([
            "awaiting_batch_approval",
            "awaiting_batch_approval",
            "awaiting_batch_approval",
        ]);

        // Task 2 sees Task 1's changes.
        expect(receivedOverlays[0]?.size).toBe(1);

        expect(
            [...receivedOverlays[0]!.values()],
        ).toContain("function component:AppUpdated() {}");

        // Task 3 sees the accumulated changes from Tasks 1 and 2.
        expect(receivedOverlays[1]?.size).toBe(2);

        expect(result.edits).toHaveLength(3);
        expect(
            engine.createPendingAITaskBatchApproval,
        ).toHaveBeenCalledOnce();

        expect(
            engine.createPendingAITaskBatchApproval,
        ).toHaveBeenCalledWith(plan, result);

        expect(engine.assertAIPlanApproved).toHaveBeenCalledWith(
            plan,
        );
    });

    it("blocks dependent tasks but continues independent tasks after failure", async () => {
        const plan = createPlan();
        const manager = new AIExecutionManager();

        const engine = createMockEngine({
            execute: operation => {
                if (
                    getOperationEntityId(operation) ===
                    "component:App"
                ) {
                    return {
                        success: false,
                        edits: [],
                        diagnostics: ["App rename failed."],
                    };
                }

                return {
                    success: true,
                    edits: [
                        createEdit(
                            getOperationEntityId(operation),
                        ),
                    ],
                    diagnostics: [],
                };
            },
        });

        const service = new AITaskPreviewService(
            engine,
            manager,
        );

        const result = await service.preview(plan);

        expect(result.success).toBe(true);

        expect(result.tasks.map(task => task.status)).toEqual([
            "failed",
            "blocked",
            "awaiting_batch_approval",
        ]);

        expect(result.edits).toHaveLength(1);

        expect(result.edits[0]?.path).toBe(
            "component:Footer",
        );

        expect(result.diagnostics).toContain(
            "App rename failed.",
        );

        expect(
            engine.createPendingAITaskBatchApproval,
        ).toHaveBeenCalledOnce();
    });

    it("does not mark a task successful when overlay engine creation fails", async () => {
        const plan = createPlan();
        const manager = new AIExecutionManager();

        const previewEngine = createMockEngine();

        const createPreviewEngine = vi.fn()
            .mockRejectedValueOnce(
                new Error("Overlay rebuild failed."),
            )
            .mockResolvedValue(previewEngine);

        const engine = createMockEngine({
            createPreviewEngine,
        });

        const service = new AITaskPreviewService(
            engine,
            manager,
        );

        const result = await service.preview(plan);

        expect(result.tasks.map(task => task.status)).toEqual([
            "failed",
            "blocked",
            "awaiting_batch_approval",
        ]);

        expect(result.tasks[0]?.preview).toBeUndefined();

        expect(result.diagnostics).toContain(
            "Overlay rebuild failed.",
        );

        expect(
            engine.createPendingAITaskBatchApproval,
        ).toHaveBeenCalledOnce();
    });

    it("does not write changes to the workspace", async () => {
        const plan = createPlan();
        const manager = new AIExecutionManager();

        const engine = createMockEngine();

        const service = new AITaskPreviewService(
            engine,
            manager,
        );

        const result = await service.preview(plan);

        expect(result.success).toBe(true);
        expect(engine.execute).toHaveBeenCalled();
        expect(engine.createPreviewEngine).toHaveBeenCalled();
    });

    it("does not request approval when every task preview fails", async () => {
        const plan = createPlan();
        const manager = new AIExecutionManager();

        const engine = createMockEngine({
            execute: () => ({
                success: false,
                edits: [],
                diagnostics: ["Operation failed."],
            }),
        });

        const service = new AITaskPreviewService(
            engine,
            manager,
        );

        const result = await service.preview(plan);

        expect(result.success).toBe(false);

        expect(
            engine.createPendingAITaskBatchApproval,
        ).not.toHaveBeenCalled();

        expect(result.tasks.map(task => task.status)).toEqual([
            "failed",
            "blocked",
            "failed",
        ]);
    });
});
