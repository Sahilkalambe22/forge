// path: packages\core\src\ai\approval\types.ts

export type AIPlanApprovalStatus =
    | "pending"
    | "approved"
    | "rejected";

interface AIPlanApprovalBase {
    readonly planId: string;
    readonly planVersion: number;

    /**
     * Fingerprint of the exact plan content being reviewed.
     */
    readonly planFingerprint: string;
}

export interface PendingAIPlanApproval
    extends AIPlanApprovalBase {
    readonly status: "pending";
}

export interface ApprovedAIPlanApproval
    extends AIPlanApprovalBase {
    readonly status: "approved";
    readonly approvedAt: number;
}

export interface RejectedAIPlanApproval
    extends AIPlanApprovalBase {
    readonly status: "rejected";
    readonly rejectedAt: number;
    readonly reason?: string;
}

export type AIPlanApproval =
    | PendingAIPlanApproval
    | ApprovedAIPlanApproval
    | RejectedAIPlanApproval;