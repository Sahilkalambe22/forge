// path: packages\core\src\engine\tests\aiPreview.test.ts

import { describe, expect, it, vi } from "vitest";

import { ForgeEngine } from "../engine.js";
import { AIPlanApprovalManager } from "../../ai/approval/approvalManager.js";
import { AIDiffApprovalManager } from "../../ai/approval/diffApprovalManager.js";
import type { AIPlan } from "../../ai/planning/aiPlan.js";
import type { Planner } from "../../planner/index.js";
import type { Editor } from "../../editor/index.js";
import type { Workspace } from "../../workspace/index.js";
import type { Repository } from "../../repository/index.js";
import type { RepositoryIntelligence } from "../../intelligence/index.js";
import type { AnalyzerRunner } from "../../analyzer/index.js";

import type {
    AITaskBatchPreview,
} from "../../ai/execution/types.js";
import { fingerprintAIPlan } from "../../ai/approval/fingerprint.js";
import { fingerprintAIDiff } from "../../ai/approval/diffFingerprint.js";

function createPlan(): AIPlan {
    return {
        id: "plan-1",
        version: 1,
        summary: "Rename App component",
        tasks: [
            {
                id: "task-1",
                description: "Rename App to AppShell",
                dependsOn: [],
                task: {
                    intent: "rename",
                    target: {
                        type: "component",
                        name: "App",
                    },
                    parameters: {
                        newName: "AppShell",
                    },
                },
            },
        ],
    };
}

function createBatchPreview(
    plan: AIPlan,
    edits = [{
        path: "src/App.tsx",
        original: "function App() {}",
        updated: "function AppShell() {}",
    }],
): AITaskBatchPreview {
    return {
        planId: plan.id,
        planVersion: plan.version,
        planFingerprint: fingerprintAIPlan(plan),
        repositoryRevision: 0,
        success: true,
        tasks: [],
        edits,
        diffFingerprint: fingerprintAIDiff(edits),
        diagnostics: [],
    };
}

function createEngine(
    planner: Planner,
    editor: Editor,
    workspace: Workspace,
    planApprovals: AIPlanApprovalManager,
    diffApprovals: AIDiffApprovalManager,
): ForgeEngine {
    let engine: ForgeEngine;

    engine = new ForgeEngine(
        {} as Repository,
        {} as RepositoryIntelligence,
        planner,
        {} as AnalyzerRunner,
        editor,
        workspace,
        async () => engine,
        undefined,
        planApprovals,
        diffApprovals,
    );

    return engine;
}

describe("ForgeEngine AI preview", () => {
    it("requires plan approval before generating a preview", () => {
        const plan = createPlan();
        const planApprovals = new AIPlanApprovalManager();

        const engine = createEngine(
            {} as Planner,
            {} as Editor,
            { apply: vi.fn() },
            planApprovals,
            new AIDiffApprovalManager(),
        );

        expect(() => engine.previewAIPlan(plan)).toThrow(
            "is not approved or has changed",
        );
    });

    it("generates a preview and creates pending diff approval", () => {
        const plan = createPlan();

        const planApprovals = new AIPlanApprovalManager();
        const diffApprovals = new AIDiffApprovalManager();

        planApprovals.createPending(plan);
        planApprovals.approve(plan);

        const edit = {
            path: "src/App.tsx",
            original: "function App() {}",
            updated: "function AppShell() {}",
        };

        const planner = {
            plan: vi.fn().mockReturnValue([
                { kind: "rename" },
            ]),
        } as unknown as Planner;

        const editor = {
            execute: vi.fn().mockReturnValue({
                success: true,
                edits: [edit],
                diagnostics: [],
            }),
        } as unknown as Editor;

        const apply = vi.fn();

        const engine = createEngine(
            planner,
            editor,
            { apply },
            planApprovals,
            diffApprovals,
        );

        const preview = engine.previewAIPlan(plan);

        expect(preview.success).toBe(true);
        expect(preview.edits).toEqual([edit]);
        expect(preview.planId).toBe(plan.id);
        expect(preview.planVersion).toBe(plan.version);

        expect(
            diffApprovals.getApproval(plan.id)?.status,
        ).toBe("pending");

        expect(apply).not.toHaveBeenCalled();
    });

    it("does not create diff approval when preview generation fails", () => {
        const plan = createPlan();

        const planApprovals = new AIPlanApprovalManager();
        const diffApprovals = new AIDiffApprovalManager();

        planApprovals.createPending(plan);
        planApprovals.approve(plan);

        const planner = {
            plan: vi.fn().mockImplementation(() => {
                throw new Error("Planning failed");
            }),
        } as unknown as Planner;

        const engine = createEngine(
            planner,
            {} as Editor,
            { apply: vi.fn() },
            planApprovals,
            diffApprovals,
        );

        const preview = engine.previewAIPlan(plan);

        expect(preview.success).toBe(false);
        expect(preview.edits).toEqual([]);
        expect(preview.diagnostics[0]).toContain("Planning failed");
        expect(diffApprovals.getApproval(plan.id)).toBeUndefined();
    });

    it("approves the exact generated diff", () => {
        const plan = createPlan();
        const planApprovals = new AIPlanApprovalManager();
        const diffApprovals = new AIDiffApprovalManager();

        planApprovals.createPending(plan);
        planApprovals.approve(plan);

        const edit = {
            path: "src/App.tsx",
            original: "function App() {}",
            updated: "function AppShell() {}",
        };

        const engine = createEngine(
            {
                plan: vi.fn().mockReturnValue([
                    { kind: "rename" },
                ]),
            } as unknown as Planner,
            {
                execute: vi.fn().mockReturnValue({
                    success: true,
                    edits: [edit],
                    diagnostics: [],
                }),
            } as unknown as Editor,
            { apply: vi.fn() },
            planApprovals,
            diffApprovals,
        );

        const preview = engine.previewAIPlan(plan);
        const approval = engine.approveAIDiff(plan, preview);

        expect(approval.status).toBe("approved");
        expect(approval.planId).toBe(plan.id);
        expect(approval.diffFingerprint).toBe(
            preview.diffFingerprint,
        );
    });

    it("rejects approval when preview edits have changed", () => {
        const plan = createPlan();
        const planApprovals = new AIPlanApprovalManager();
        const diffApprovals = new AIDiffApprovalManager();

        planApprovals.createPending(plan);
        planApprovals.approve(plan);

        const engine = createEngine(
            {
                plan: vi.fn().mockReturnValue([
                    { kind: "rename" },
                ]),
            } as unknown as Planner,
            {
                execute: vi.fn().mockReturnValue({
                    success: true,
                    edits: [{
                        path: "src/App.tsx",
                        original: "old",
                        updated: "new",
                    }],
                    diagnostics: [],
                }),
            } as unknown as Editor,
            { apply: vi.fn() },
            planApprovals,
            diffApprovals,
        );

        const preview = engine.previewAIPlan(plan);

        preview.edits[0]!.updated = "modified";

        expect(() => engine.approveAIDiff(plan, preview)).toThrow(
            "Generated diff changed after preview generation.",
        );
    });
    it("applies an approved AI diff", async () => {
        const plan = createPlan();
        const planApprovals = new AIPlanApprovalManager();
        const diffApprovals = new AIDiffApprovalManager();

        planApprovals.createPending(plan);
        planApprovals.approve(plan);

        const edit = {
            path: "src/App.tsx",
            original: "function App() {}",
            updated: "function AppShell() {}",
        };

        const apply = vi.fn(async (edits: readonly typeof edit[]) => ({
            applied: edits.length,
        }));

        const engine = createEngine(
            {
                plan: vi.fn().mockReturnValue([{ kind: "rename" }]),
            } as unknown as Planner,
            {
                execute: vi.fn().mockReturnValue({
                    success: true,
                    edits: [edit],
                    diagnostics: [],
                }),
            } as unknown as Editor,
            { apply },
            planApprovals,
            diffApprovals,
        );

        const preview = engine.previewAIPlan(plan);

        engine.approveAIDiff(plan, preview);

        const result = await engine.applyApprovedAIDiff(plan, preview);

        expect(result.success).toBe(true);
        expect(result.workspace.applied).toBe(1);
        expect(apply).toHaveBeenCalledWith([edit]);
    });

    it("does not apply an unapproved AI diff", async () => {
        const plan = createPlan();
        const planApprovals = new AIPlanApprovalManager();
        const diffApprovals = new AIDiffApprovalManager();

        planApprovals.createPending(plan);
        planApprovals.approve(plan);

        const apply = vi.fn(async () => ({ applied: 0 }));

        const engine = createEngine(
            {
                plan: vi.fn().mockReturnValue([{ kind: "rename" }]),
            } as unknown as Planner,
            {
                execute: vi.fn().mockReturnValue({
                    success: true,
                    edits: [{
                        path: "src/App.tsx",
                        original: "old",
                        updated: "new",
                    }],
                    diagnostics: [],
                }),
            } as unknown as Editor,
            { apply },
            planApprovals,
            diffApprovals,
        );

        const preview = engine.previewAIPlan(plan);

        await expect(
            engine.applyApprovedAIDiff(plan, preview),
        ).rejects.toThrow("Generated diff has not been approved");

        expect(apply).not.toHaveBeenCalled();
    });

    it("rejects application when the plan changes after diff approval", async () => {
        const plan = createPlan();
        const planApprovals = new AIPlanApprovalManager();
        const diffApprovals = new AIDiffApprovalManager();

        planApprovals.createPending(plan);
        planApprovals.approve(plan);

        const apply = vi.fn(async () => ({ applied: 0 }));

        const engine = createEngine(
            {
                plan: vi.fn().mockReturnValue([{ kind: "rename" }]),
            } as unknown as Planner,
            {
                execute: vi.fn().mockReturnValue({
                    success: true,
                    edits: [{
                        path: "src/App.tsx",
                        original: "old",
                        updated: "new",
                    }],
                    diagnostics: [],
                }),
            } as unknown as Editor,
            { apply },
            planApprovals,
            diffApprovals,
        );

        const preview = engine.previewAIPlan(plan);

        engine.approveAIDiff(plan, preview);

        // Simulate a plan modification after approval.
        plan.summary = "Modified plan";

        await expect(
            engine.applyApprovedAIDiff(plan, preview),
        ).rejects.toThrow(
            "AI plan changed after preview generation.",
        );

        expect(apply).not.toHaveBeenCalled();
    });

    it("rejects application when the diff changes after approval", async () => {
        const plan = createPlan();
        const planApprovals = new AIPlanApprovalManager();
        const diffApprovals = new AIDiffApprovalManager();

        planApprovals.createPending(plan);
        planApprovals.approve(plan);

        const apply = vi.fn(async () => ({ applied: 0 }));

        const engine = createEngine(
            {
                plan: vi.fn().mockReturnValue([{ kind: "rename" }]),
            } as unknown as Planner,
            {
                execute: vi.fn().mockReturnValue({
                    success: true,
                    edits: [{
                        path: "src/App.tsx",
                        original: "old",
                        updated: "new",
                    }],
                    diagnostics: [],
                }),
            } as unknown as Editor,
            { apply },
            planApprovals,
            diffApprovals,
        );

        const preview = engine.previewAIPlan(plan);

        engine.approveAIDiff(plan, preview);

        // Simulate modification after diff approval.
        preview.edits[0].updated = "tampered";

        await expect(
            engine.applyApprovedAIDiff(plan, preview),
        ).rejects.toThrow(
            "Generated diff changed after preview generation.",
        );

        expect(apply).not.toHaveBeenCalled();
    });

    it("does not allow an already applied AI diff to be applied again", async () => {
        const plan = createPlan();
        const planApprovals = new AIPlanApprovalManager();
        const diffApprovals = new AIDiffApprovalManager();

        planApprovals.createPending(plan);
        planApprovals.approve(plan);

        const apply = vi.fn(async () => ({ applied: 1 }));

        const engine = createEngine(
            {
                plan: vi.fn().mockReturnValue([{ kind: "rename" }]),
            } as unknown as Planner,
            {
                execute: vi.fn().mockReturnValue({
                    success: true,
                    edits: [{
                        path: "src/App.tsx",
                        original: "old",
                        updated: "new",
                    }],
                    diagnostics: [],
                }),
            } as unknown as Editor,
            { apply },
            planApprovals,
            diffApprovals,
        );

        const preview = engine.previewAIPlan(plan);

        engine.approveAIDiff(plan, preview);

        await engine.applyApprovedAIDiff(plan, preview);

        await expect(
            engine.applyApprovedAIDiff(plan, preview),
        ).rejects.toThrow();

        expect(apply).toHaveBeenCalledTimes(1);
    });

    it("rejects application when the repository refreshes after preview generation", async () => {
        const plan = createPlan();
        const planApprovals = new AIPlanApprovalManager();
        const diffApprovals = new AIDiffApprovalManager();

        planApprovals.createPending(plan);
        planApprovals.approve(plan);

        const apply = vi.fn(async () => ({ applied: 1 }));

        const engine = createEngine(
            {
                plan: vi.fn().mockReturnValue([{ kind: "rename" }]),
            } as unknown as Planner,
            {
                execute: vi.fn().mockReturnValue({
                    success: true,
                    edits: [{
                        path: "src/App.tsx",
                        original: "old",
                        updated: "new",
                    }],
                    diagnostics: [],
                }),
            } as unknown as Editor,
            { apply },
            planApprovals,
            diffApprovals,
        );

        const preview = engine.previewAIPlan(plan);

        engine.approveAIDiff(plan, preview);

        // Repository state changes after preview generation.
        await engine.refreshRepository();

        await expect(
            engine.applyApprovedAIDiff(plan, preview),
        ).rejects.toThrow(
            "Repository changed after AI preview generation.",
        );

        expect(apply).not.toHaveBeenCalled();
    });

    it("handles workspace failure without allowing diff replay", async () => {
        const plan = createPlan();
        const planApprovals = new AIPlanApprovalManager();
        const diffApprovals = new AIDiffApprovalManager();

        planApprovals.createPending(plan);
        planApprovals.approve(plan);

        const apply = vi.fn(async () => {
            throw new Error("Workspace write failed");
        });

        const engine = createEngine(
            {
                plan: vi.fn().mockReturnValue([{ kind: "rename" }]),
            } as unknown as Planner,
            {
                execute: vi.fn().mockReturnValue({
                    success: true,
                    edits: [{
                        path: "src/App.tsx",
                        original: "old",
                        updated: "new",
                    }],
                    diagnostics: [],
                }),
            } as unknown as Editor,
            { apply },
            planApprovals,
            diffApprovals,
        );

        const preview = engine.previewAIPlan(plan);

        engine.approveAIDiff(plan, preview);

        await expect(
            engine.applyApprovedAIDiff(plan, preview),
        ).rejects.toThrow("Workspace write failed");

        expect(apply).toHaveBeenCalledTimes(1);

        await expect(
            engine.applyApprovedAIDiff(plan, preview),
        ).rejects.toThrow();

        expect(apply).toHaveBeenCalledTimes(1);
    });

    it("creates pending approval for a valid task batch preview", () => {
        const plan = createPlan();
        const planApprovals = new AIPlanApprovalManager();
        const diffApprovals = new AIDiffApprovalManager();

        planApprovals.createPending(plan);
        planApprovals.approve(plan);

        const engine = createEngine(
            {} as Planner,
            {} as Editor,
            { apply: vi.fn() },
            planApprovals,
            diffApprovals,
        );

        const preview = createBatchPreview(plan);

        const approval = engine.createPendingAITaskBatchApproval(
            plan,
            preview,
        );

        expect(approval.status).toBe("pending");
        expect(approval.diffFingerprint).toBe(
            preview.diffFingerprint,
        );
    });

    it("rejects a batch preview when the repository has changed", () => {
        const plan = createPlan();
        const planApprovals = new AIPlanApprovalManager();
        const diffApprovals = new AIDiffApprovalManager();

        planApprovals.createPending(plan);
        planApprovals.approve(plan);

        const engine = createEngine(
            {} as Planner,
            {} as Editor,
            { apply: vi.fn() },
            planApprovals,
            diffApprovals,
        );

        const preview = {
            ...createBatchPreview(plan),
            repositoryRevision: 1,
        };

        expect(() =>
            engine.createPendingAITaskBatchApproval(plan, preview),
        ).toThrow("Repository changed after batch preview generation.");

        expect(diffApprovals.getApproval(plan.id)).toBeUndefined();
    });

    it("rejects a modified batch diff", () => {
        const plan = createPlan();
        const planApprovals = new AIPlanApprovalManager();
        const diffApprovals = new AIDiffApprovalManager();

        planApprovals.createPending(plan);
        planApprovals.approve(plan);

        const engine = createEngine(
            {} as Planner,
            {} as Editor,
            { apply: vi.fn() },
            planApprovals,
            diffApprovals,
        );

        const preview = createBatchPreview(plan);

        const modifiedPreview = {
            ...preview,
            edits: [{
                ...preview.edits[0]!,
                updated: "tampered",
            }],
        };

        expect(() =>
            engine.createPendingAITaskBatchApproval(
                plan,
                modifiedPreview,
            ),
        ).toThrow("Batch diff changed after preview generation.");

        expect(diffApprovals.getApproval(plan.id)).toBeUndefined();
    });

    it("rejects a failed batch preview", () => {
        const plan = createPlan();
        const planApprovals = new AIPlanApprovalManager();
        const diffApprovals = new AIDiffApprovalManager();

        planApprovals.createPending(plan);
        planApprovals.approve(plan);

        const engine = createEngine(
            {} as Planner,
            {} as Editor,
            { apply: vi.fn() },
            planApprovals,
            diffApprovals,
        );

        const preview = {
            ...createBatchPreview(plan),
            success: false,
        };

        expect(() =>
            engine.createPendingAITaskBatchApproval(plan, preview),
        ).toThrow("Cannot approve a failed batch preview.");

        expect(diffApprovals.getApproval(plan.id)).toBeUndefined();
    });

    it("approves the exact task batch diff", () => {
        const plan = createPlan();
        const planApprovals = new AIPlanApprovalManager();
        const diffApprovals = new AIDiffApprovalManager();

        planApprovals.createPending(plan);
        planApprovals.approve(plan);

        const engine = createEngine(
            {} as Planner,
            {} as Editor,
            { apply: vi.fn() },
            planApprovals,
            diffApprovals,
        );

        const preview = createBatchPreview(plan);
        engine.createPendingAITaskBatchApproval(plan, preview);

        const approval = engine.approveAITaskBatch(plan, preview);

        expect(approval.status).toBe("approved");
        expect(approval.planId).toBe(plan.id);
        expect(approval.diffFingerprint).toBe(preview.diffFingerprint);
    });

    it("rejects the exact task batch diff", () => {
        const plan = createPlan();
        const planApprovals = new AIPlanApprovalManager();
        const diffApprovals = new AIDiffApprovalManager();

        planApprovals.createPending(plan);
        planApprovals.approve(plan);

        const engine = createEngine(
            {} as Planner,
            {} as Editor,
            { apply: vi.fn() },
            planApprovals,
            diffApprovals,
        );

        const preview = createBatchPreview(plan);
        engine.createPendingAITaskBatchApproval(plan, preview);

        const approval = engine.rejectAITaskBatch(
            plan,
            preview,
            "Changes are not acceptable.",
        );

        expect(approval.status).toBe("rejected");

        if (approval.status === "rejected") {
            expect(approval.reason).toBe("Changes are not acceptable.");
        }
    });
});