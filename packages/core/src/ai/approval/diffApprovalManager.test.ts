// path: packages\core\src\ai\approval\diffApprovalManager.test.ts

import { describe, expect, it } from "vitest";

import type { AIPlan } from "../planning/aiPlan.js";
import type { FileEdit } from "../../editor/types.js";

import { AIDiffApprovalManager } from "./diffApprovalManager.js";

function createPlan(): AIPlan {
    return {
        id: "plan-1",
        version: 1,
        summary: "Rename App to AppTest.",
        tasks: [
            {
                id: "task-1",
                description: "Rename App.",
                dependsOn: [],
                task: {
                    intent: "rename",
                    target: {
                        type: "component",
                        name: "App",
                    },
                    parameters: {
                        newName: "AppTest",
                    },
                },
            },
        ],
    };
}

function createEdits(): FileEdit[] {
    return [
        {
            path: "src/App.tsx",
            original: "export default App;",
            updated: "export default AppTest;",
        },
        {
            path: "src/index.tsx",
            original: "import App from './App';",
            updated: "import AppTest from './AppTest';",
        },
    ];
}

describe("AIDiffApprovalManager", () => {
    it("creates a pending diff approval", () => {
        const manager = new AIDiffApprovalManager();
        const plan = createPlan();
        const edits = createEdits();

        const approval = manager.createPending(plan, edits);

        expect(approval).toMatchObject({
            status: "pending",
            planId: plan.id,
            planVersion: plan.version,
        });

        expect(approval.planFingerprint).toBeTruthy();
        expect(approval.diffFingerprint).toBeTruthy();
    });

    it("approves the exact pending diff", () => {
        const manager = new AIDiffApprovalManager();
        const plan = createPlan();
        const edits = createEdits();

        manager.createPending(plan, edits);

        const approval = manager.approve(plan, edits);

        expect(approval.status).toBe("approved");
        expect(manager.isApproved(plan, edits)).toBe(true);
    });

    it("rejects the exact pending diff", () => {
        const manager = new AIDiffApprovalManager();
        const plan = createPlan();
        const edits = createEdits();

        manager.createPending(plan, edits);

        const approval = manager.reject(
            plan,
            edits,
            "Changes need revision.",
        );

        expect(approval).toMatchObject({
            status: "rejected",
            reason: "Changes need revision.",
        });

        expect(manager.isApproved(plan, edits)).toBe(false);
    });

    it("does not approve without a pending record", () => {
        const manager = new AIDiffApprovalManager();

        expect(() =>
            manager.approve(createPlan(), createEdits()),
        ).toThrow("does not have a pending diff approval.");
    });

    it("rejects duplicate pending approvals", () => {
        const manager = new AIDiffApprovalManager();
        const plan = createPlan();
        const edits = createEdits();

        manager.createPending(plan, edits);

        expect(() =>
            manager.createPending(plan, edits),
        ).toThrow("A diff approval already exists");
    });

    it("does not approve if the plan changes", () => {
        const manager = new AIDiffApprovalManager();
        const plan = createPlan();
        const edits = createEdits();

        manager.createPending(plan, edits);

        plan.summary = "Modified plan.";

        expect(() =>
            manager.approve(plan, edits),
        ).toThrow("Plan or diff changed");
    });

    it("does not approve if the diff changes", () => {
        const manager = new AIDiffApprovalManager();
        const plan = createPlan();
        const edits = createEdits();

        manager.createPending(plan, edits);

        edits[0]!.updated = "export default ModifiedApp;";

        expect(() =>
            manager.approve(plan, edits),
        ).toThrow("Plan or diff changed");
    });

    it("invalidates approval when the plan changes", () => {
        const manager = new AIDiffApprovalManager();
        const plan = createPlan();
        const edits = createEdits();

        manager.createPending(plan, edits);
        manager.approve(plan, edits);

        expect(manager.isApproved(plan, edits)).toBe(true);

        plan.version = 2;

        expect(manager.isApproved(plan, edits)).toBe(false);
    });

    it("invalidates approval when the diff changes", () => {
        const manager = new AIDiffApprovalManager();
        const plan = createPlan();
        const edits = createEdits();

        manager.createPending(plan, edits);
        manager.approve(plan, edits);

        expect(manager.isApproved(plan, edits)).toBe(true);

        edits[0]!.updated = "export default ModifiedApp;";

        expect(manager.isApproved(plan, edits)).toBe(false);
    });

    it("requires a higher plan version for reapproval", () => {
        const manager = new AIDiffApprovalManager();
        const plan = createPlan();
        const edits = createEdits();

        manager.createPending(plan, edits);
        manager.approve(plan, edits);

        const updatedPlan: AIPlan = {
            ...plan,
            version: 2,
            summary: "Updated plan.",
        };

        const approval = manager.createPending(
            updatedPlan,
            edits,
        );

        expect(approval.status).toBe("pending");
        expect(approval.planVersion).toBe(2);
    });

    it("does not expose mutable internal approval records", () => {
        const manager = new AIDiffApprovalManager();
        const plan = createPlan();
        const edits = createEdits();

        const approval = manager.createPending(plan, edits);

        (approval as { status: string }).status = "approved";

        expect(manager.isApproved(plan, edits)).toBe(false);
        expect(manager.getApproval(plan.id)?.status).toBe("pending");
    });

    it("returns undefined for an unknown plan", () => {
        const manager = new AIDiffApprovalManager();

        expect(manager.getApproval("missing-plan")).toBeUndefined();
    });
});
