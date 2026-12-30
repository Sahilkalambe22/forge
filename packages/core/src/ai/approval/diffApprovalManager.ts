// path: packages\core\src\ai\approval\diffApprovalManager.ts

import type { AIPlan } from "../planning/aiPlan.js";
import type { FileEdit } from "../../editor/types.js";

import { fingerprintAIPlan } from "./fingerprint.js";
import { fingerprintAIDiff } from "./diffFingerprint.js";

import type { AIDiffApproval } from "./diffApprovalTypes.js";

export class AIDiffApprovalManager {
    private readonly approvals = new Map<
        string,
        AIDiffApproval
    >();

    createPending(
        plan: AIPlan,
        edits: readonly FileEdit[],
    ): AIDiffApproval {
        const existing = this.approvals.get(plan.id);

        if (existing?.status === "pending") {
            throw new Error(
                `A diff approval already exists for plan "${plan.id}".`,
            );
        }

        if (existing && plan.version <= existing.planVersion) {
            throw new Error(
                `Plan version must be greater than ${existing.planVersion}.`,
            );
        }

        const approval: AIDiffApproval = {
            status: "pending",
            planId: plan.id,
            planVersion: plan.version,
            planFingerprint: fingerprintAIPlan(plan),
            diffFingerprint: fingerprintAIDiff(edits),
        };

        this.approvals.set(plan.id, approval);

        return { ...approval };
    }

    approve(
        plan: AIPlan,
        edits: readonly FileEdit[],
    ): AIDiffApproval {
        const approval = this.getMatchingPending(plan, edits);

        const approved: AIDiffApproval = {
            ...approval,
            status: "approved",
            approvedAt: Date.now(),
        };

        this.approvals.set(plan.id, approved);

        return { ...approved };
    }

    reject(
        plan: AIPlan,
        edits: readonly FileEdit[],
        reason?: string,
    ): AIDiffApproval {
        const approval = this.getMatchingPending(plan, edits);

        const rejected: AIDiffApproval = {
            ...approval,
            status: "rejected",
            rejectedAt: Date.now(),
            ...(reason ? { reason } : {}),
        };

        this.approvals.set(plan.id, rejected);

        return { ...rejected };
    }

    isApproved(
        plan: AIPlan,
        edits: readonly FileEdit[],
    ): boolean {
        const approval = this.approvals.get(plan.id);

        if (!approval || approval.status !== "approved") {
            return false;
        }

        return (
            approval.planVersion === plan.version &&
            approval.planFingerprint === fingerprintAIPlan(plan) &&
            approval.diffFingerprint === fingerprintAIDiff(edits)
        );
    }

    markApplied(
        plan: AIPlan,
        edits: readonly FileEdit[],
    ): AIDiffApproval {
        if (!this.isApproved(plan, edits)) {
            throw new Error(
                `Plan "${plan.id}" does not have a valid approved diff.`,
            );
        }

        const approval = this.approvals.get(plan.id);

        if (!approval || approval.status !== "approved") {
            throw new Error(
                `Plan "${plan.id}" does not have an approved diff.`,
            );
        }

        const applied: AIDiffApproval = {
            ...approval,
            status: "applied",
            appliedAt: Date.now(),
        };

        this.approvals.set(plan.id, applied);

        return { ...applied };
    }

    getApproval(planId: string): AIDiffApproval | undefined {
        const approval = this.approvals.get(planId);

        return approval ? { ...approval } : undefined;
    }

    private getMatchingPending(
        plan: AIPlan,
        edits: readonly FileEdit[],
    ): Extract<AIDiffApproval, { status: "pending" }> {
        const approval = this.approvals.get(plan.id);

        if (!approval || approval.status !== "pending") {
            throw new Error(
                `Plan "${plan.id}" does not have a pending diff approval.`,
            );
        }

        if (
            approval.planVersion !== plan.version ||
            approval.planFingerprint !== fingerprintAIPlan(plan) ||
            approval.diffFingerprint !== fingerprintAIDiff(edits)
        ) {
            throw new Error(
                `Plan or diff changed after diff approval was requested.`,
            );
        }

        return approval;
    }
}