// path: packages\core\src\ai\contracts\response.ts

import type { PlannerTask } from "../../planner/task.js";

export interface AIInspectionRequest {
    reason: string;
    queries: AIRepositoryQuery[];
}

export type AIRepositoryQuery =
    | {
        kind: "entity_by_name";
        name: string;
        entityType: string | null;
    }
    | {
        kind: "entities_by_type";
        entityType: string;
    }
    | {
        kind: "file_by_path";
        path: string;
    }
    | {
        kind: "file_dependencies";
        path: string;
    }
    | {
        kind: "file_dependents";
        path: string;
    }
    | {
        kind: "symbol_by_name";
        name: string;
    }
    | {
        kind: "symbols_by_kind";
        symbolKind:
            | "class"
            | "function"
            | "variable"
            | "interface"
            | "type"
            | "enum";
    }
    | {
        kind: "references_by_name";
        name: string;
    }
    | {
        kind: "references_by_file";
        path: string;
    }
    | {
        kind: "imports_for_file";
        path: string;
    }
    | {
        kind: "exports_for_file";
        path: string;
    }
    | {
        kind: "entry_points";
    };

export type AIPlannerTask =
    | Extract<PlannerTask, { intent: "rename" }>
    | Extract<PlannerTask, { intent: "move" }>
    | Extract<PlannerTask, { intent: "delete" }>;

export interface AIProposedTask {
    id: string;
    description: string;
    dependsOn: string[];
    task: AIPlannerTask;
}

export interface AIPlanProposal {
    summary: string;
    tasks: AIProposedTask[];
}

export interface AIClarification {
    question: string;
    reason: string;
}

export type AIResponse =
    | {
        kind: "inspection_request";
        inspection: AIInspectionRequest;
        proposal: null;
        clarification: null;
    }
    | {
        kind: "plan_proposal";
        inspection: null;
        proposal: AIPlanProposal;
        clarification: null;
    }
    | {
        kind: "clarification";
        inspection: null;
        proposal: null;
        clarification: AIClarification;
    };