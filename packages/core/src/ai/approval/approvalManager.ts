// path: packages\core\src\ai\approval\approvalManager.ts

import type { AIPlan } from "../planning/aiPlan.js";
import { fingerprintAIPlan } from "./fingerprint.js";
import type { AIPlanApproval } from "./types.js";

export class AIPlanApprovalManager {
    private readonly approvals = new Map<
        string,
        AIPlanApproval
    >();

    createPending(plan: AIPlan): AIPlanApproval {
        const existing = this.approvals.get(plan.id);

        if (existing?.status === "pending") {
            throw new Error(
                `An approval record already exists for plan "${plan.id}".`,
            );
        }

        if (existing && plan.version <= existing.planVersion) {
            throw new Error(
                `Plan version must be greater than ${existing.planVersion}.`,
            );
        }

        const approval: AIPlanApproval = {
            status: "pending",
            planId: plan.id,
            planVersion: plan.version,
            planFingerprint: fingerprintAIPlan(plan),
        };

        this.approvals.set(plan.id, approval);

        return copyApproval(approval);
    }

    approve(plan: AIPlan): AIPlanApproval {
        const approval = this.getMatchingPending(plan);

        const approved: AIPlanApproval = {
            ...approval,
            status: "approved",
            approvedAt: Date.now(),
        };

        this.approvals.set(plan.id, approved);

        return copyApproval(approved);
    }

    reject(
        plan: AIPlan,
        reason?: string,
    ): AIPlanApproval {
        const approval = this.getMatchingPending(plan);

        const rejected: AIPlanApproval = {
            ...approval,
            status: "rejected",
            rejectedAt: Date.now(),
            ...(reason ? { reason } : {}),
        };

        this.approvals.set(plan.id, rejected);

        return copyApproval(rejected);
    }

    isApproved(plan: AIPlan): boolean {
        const approval = this.approvals.get(plan.id);

        if (!approval || approval.status !== "approved") {
            return false;
        }

        return (
            approval.planVersion === plan.version &&
            approval.planFingerprint === fingerprintAIPlan(plan)
        );
    }

    getApproval(planId: string): AIPlanApproval | undefined {
        const approval = this.approvals.get(planId);

        return approval ? copyApproval(approval) : undefined;
    }

    private getMatchingPending(plan: AIPlan): Extract<
        AIPlanApproval,
        { status: "pending" }
    > {
        const approval = this.approvals.get(plan.id);

        if (!approval || approval.status !== "pending") {
            throw new Error(
                `Plan "${plan.id}" does not have a pending approval.`,
            );
        }

        if (
            approval.planVersion !== plan.version ||
            approval.planFingerprint !== fingerprintAIPlan(plan)
        ) {
            throw new Error(
                `Plan "${plan.id}" changed after approval was requested.`,
            );
        }

        return approval;
    }
}

function copyApproval(
    approval: AIPlanApproval,
): AIPlanApproval {
    return { ...approval };
}
