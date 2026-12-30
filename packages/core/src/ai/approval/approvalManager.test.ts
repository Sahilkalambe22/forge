// path: packages\core\src\ai\approval\approvalManager.test.ts

import { describe, expect, it } from "vitest";

import type { AIPlan } from "../planning/aiPlan.js";
import { AIPlanApprovalManager } from "./approvalManager.js";
import { fingerprintAIPlan } from "./fingerprint.js";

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

describe("AIPlanApprovalManager", () => {
    it("creates a pending approval", () => {
        const manager = new AIPlanApprovalManager();
        const plan = createPlan();

        const approval = manager.createPending(plan);

        expect(approval).toMatchObject({
            status: "pending",
            planId: plan.id,
            planVersion: plan.version,
            planFingerprint: fingerprintAIPlan(plan),
        });
    });

    it("approves a pending plan", () => {
        const manager = new AIPlanApprovalManager();
        const plan = createPlan();

        manager.createPending(plan);

        const approval = manager.approve(plan);

        expect(approval.status).toBe("approved");
        expect(manager.isApproved(plan)).toBe(true);
    });

    it("rejects a pending plan", () => {
        const manager = new AIPlanApprovalManager();
        const plan = createPlan();

        manager.createPending(plan);

        const approval = manager.reject(
            plan,
            "The proposed changes need revision.",
        );

        expect(approval).toMatchObject({
            status: "rejected",
            reason: "The proposed changes need revision.",
        });

        expect(manager.isApproved(plan)).toBe(false);
    });

    it("does not approve a plan without a pending record", () => {
        const manager = new AIPlanApprovalManager();

        expect(() => manager.approve(createPlan())).toThrow(
            "does not have a pending approval.",
        );
    });

    it("rejects duplicate pending records", () => {
        const manager = new AIPlanApprovalManager();
        const plan = createPlan();

        manager.createPending(plan);

        expect(() => manager.createPending(plan)).toThrow(
            "An approval record already exists",
        );
    });

    it("does not approve a modified plan", () => {
        const manager = new AIPlanApprovalManager();
        const plan = createPlan();

        manager.createPending(plan);

        plan.summary = "Modified plan.";

        expect(() => manager.approve(plan)).toThrow(
            "changed after approval was requested.",
        );
    });

    it("invalidates approval when plan content changes", () => {
        const manager = new AIPlanApprovalManager();
        const plan = createPlan();

        manager.createPending(plan);
        manager.approve(plan);

        expect(manager.isApproved(plan)).toBe(true);

        const task = plan.tasks[0]!.task;

        if (task.intent !== "rename") {
            throw new Error("Expected a rename task.");
        }

        task.parameters.newName = "UpdatedApp";

        expect(manager.isApproved(plan)).toBe(false);
    });

    it("invalidates approval when the plan version changes", () => {
        const manager = new AIPlanApprovalManager();
        const plan = createPlan();

        manager.createPending(plan);
        manager.approve(plan);

        plan.version = 2;

        expect(manager.isApproved(plan)).toBe(false);
    });

    it("returns the stored approval record", () => {
        const manager = new AIPlanApprovalManager();
        const plan = createPlan();

        manager.createPending(plan);

        expect(manager.getApproval(plan.id)?.status).toBe("pending");
        expect(manager.getApproval("missing-plan")).toBeUndefined();
    });
    it("requires a higher version for reapproval", () => {
        const manager = new AIPlanApprovalManager();
        const plan = createPlan();

        manager.createPending(plan);
        manager.approve(plan);

        const updatedPlan = {
            ...plan,
            version: 2,
            summary: "Updated plan.",
        };

        const approval = manager.createPending(updatedPlan);

        expect(approval.status).toBe("pending");
        expect(approval.planVersion).toBe(2);
        expect(manager.isApproved(updatedPlan)).toBe(false);
    });

    it("rejects a new approval with the same version", () => {
        const manager = new AIPlanApprovalManager();
        const plan = createPlan();

        manager.createPending(plan);
        manager.approve(plan);

        expect(() => manager.createPending(plan)).toThrow(
            "Plan version must be greater than 1.",
        );
    });

    it("does not expose mutable internal approval records", () => {
        const manager = new AIPlanApprovalManager();
        const plan = createPlan();

        const approval = manager.createPending(plan);

        (approval as { status: string }).status = "approved";

        expect(manager.isApproved(plan)).toBe(false);
        expect(manager.getApproval(plan.id)?.status).toBe("pending");
    });
});

describe("fingerprintAIPlan", () => {
    it("produces the same fingerprint for equivalent plans", () => {
        const first = createPlan();

        const second = {
            tasks: first.tasks,
            summary: first.summary,
            version: first.version,
            id: first.id,
        };

        expect(fingerprintAIPlan(first)).toBe(
            fingerprintAIPlan(second),
        );
    });

    it("produces a different fingerprint when content changes", () => {
        const first = createPlan();
        const second = createPlan();

        second.summary = "Different plan.";

        expect(fingerprintAIPlan(first)).not.toBe(
            fingerprintAIPlan(second),
        );
    });
});
