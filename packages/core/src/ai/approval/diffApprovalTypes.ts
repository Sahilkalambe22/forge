// path: packages\core\src\ai\approval\diffApprovalTypes.ts

export type AIDiffApprovalStatus =
    | "pending"
    | "approved"
    | "rejected";

interface AIDiffApprovalBase {
    readonly planId: string;
    readonly planVersion: number;
    readonly planFingerprint: string;
    readonly diffFingerprint: string;
}

export interface PendingAIDiffApproval
    extends AIDiffApprovalBase {
    readonly status: "pending";
}

export interface ApprovedAIDiffApproval
    extends AIDiffApprovalBase {
    readonly status: "approved";
    readonly approvedAt: number;
}

export interface RejectedAIDiffApproval
    extends AIDiffApprovalBase {
    readonly status: "rejected";
    readonly rejectedAt: number;
    readonly reason?: string;
}

export type AIDiffApproval =
    | PendingAIDiffApproval
    | ApprovedAIDiffApproval
    | RejectedAIDiffApproval;