// path: packages\core\src\ai\contracts\responseValidator.ts


import type { PlannerTask } from "../../planner/index.js";
import type {
    AIRepositoryQuery,
    AIResponse,
    AIProposedTask,
    AIPlannerTask,
} from "./response.js";

export class AIResponseValidationError extends Error {
    constructor(message: string, options?: ErrorOptions) {
        super(message, options);
        this.name = "AIResponseValidationError";
    }
}

function fail(message: string): never {
    throw new AIResponseValidationError(message);
}

function isRecord(
    value: unknown,
): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

function hasExactKeys(
    value: Record<string, unknown>,
    keys: readonly string[],
    label: string,
): void {
    const actual = Object.keys(value);

    if (
        actual.length !== keys.length ||
        !keys.every(key => Object.hasOwn(value, key))
    ) {
        fail(`${label} has missing or unexpected properties.`);
    }
}

function requireString(
    value: unknown,
    label: string,
): string {
    if (typeof value !== "string" || value.trim().length === 0) {
        fail(`${label} must be a non-empty string.`);
    }

    return value;
}

function validateTarget(value: unknown): void {
    if (!isRecord(value)) {
        fail("Planner task target must be an object.");
    }

    hasExactKeys(value, ["type", "name"], "Planner task target");
    requireString(value.type, "Target type");
    requireString(value.name, "Target name");
}

function validatePlannerTask(value: unknown): AIPlannerTask {
    if (!isRecord(value)) {
        return fail("Planner task must be an object.");
    }

    switch (value.intent) {
        case "rename":
            hasExactKeys(
                value,
                ["intent", "target", "parameters"],
                "Rename planner task",
            );

            validateTarget(value.target);

            if (!isRecord(value.parameters)) {
                fail("Rename parameters must be an object.");
            }

            hasExactKeys(
                value.parameters,
                ["newName"],
                "Rename parameters",
            );

            requireString(value.parameters.newName, "New name");
            break;

        case "move":
            hasExactKeys(
                value,
                ["intent", "target", "parameters"],
                "Move planner task",
            );

            validateTarget(value.target);

            if (!isRecord(value.parameters)) {
                fail("Move parameters must be an object.");
            }

            hasExactKeys(
                value.parameters,
                ["destination"],
                "Move parameters",
            );

            requireString(
                value.parameters.destination,
                "Move destination",
            );
            break;

        case "delete":
            hasExactKeys(
                value,
                ["intent", "target"],
                "Delete planner task",
            );

            validateTarget(value.target);
            break;

        case "create":
        case "update":
            hasExactKeys(
                value,
                ["intent", "target", "parameters"],
                `${value.intent} planner task`,
            );

            validateTarget(value.target);

            if (!isRecord(value.parameters)) {
                fail(`${value.intent} parameters must be an object.`);
            }

            hasExactKeys(
                value.parameters,
                [],
                `${value.intent} parameters`,
            );
            break;

        default:
            fail(`Unsupported planner task intent: ${String(value.intent)}.`);
    }

    return value as unknown as AIPlannerTask;
}

function validateQuery(value: unknown): AIRepositoryQuery {
    if (!isRecord(value)) {
        return fail("Inspection query must be an object.");
    }

    const kind = value.kind;

    switch (kind) {
        case "entity_by_name":
            hasExactKeys(
                value,
                ["kind", "name", "entityType"],
                "entity_by_name query",
            );
            requireString(value.name, "Query name");

            if (
                value.entityType !== null &&
                typeof value.entityType !== "string"
            ) {
                fail("Query entityType must be a string or null.");
            }
            break;

        case "entities_by_type":
            hasExactKeys(
                value,
                ["kind", "entityType"],
                "entities_by_type query",
            );
            requireString(value.entityType, "Query entityType");
            break;

        case "file_by_path":
        case "file_dependencies":
        case "file_dependents":
        case "references_by_file":
        case "imports_for_file":
        case "exports_for_file":
            hasExactKeys(value, ["kind", "path"], `${kind} query`);
            requireString(value.path, "Query path");
            break;

        case "symbol_by_name":
        case "references_by_name":
            hasExactKeys(value, ["kind", "name"], `${kind} query`);
            requireString(value.name, "Query name");
            break;

        case "symbols_by_kind":
            hasExactKeys(
                value,
                ["kind", "symbolKind"],
                "symbols_by_kind query",
            );

            if (
                ![
                    "class",
                    "function",
                    "variable",
                    "interface",
                    "type",
                    "enum",
                ].includes(value.symbolKind as string)
            ) {
                fail("Unsupported symbolKind in inspection query.");
            }
            break;

        case "entry_points":
            hasExactKeys(value, ["kind"], "entry_points query");
            break;

        default:
            fail(`Unsupported inspection query kind: ${String(kind)}.`);
    }

    return value as AIRepositoryQuery;
}

function validateInspection(value: unknown): void {
    if (!isRecord(value)) {
        fail("Inspection payload must be an object.");
    }

    hasExactKeys(value, ["reason", "queries"], "Inspection payload");
    requireString(value.reason, "Inspection reason");

    if (!Array.isArray(value.queries) || value.queries.length === 0) {
        fail("Inspection queries must be a non-empty array.");
    }

    value.queries.forEach(validateQuery);
}

function validateTasks(value: unknown): AIProposedTask[] {
    if (!Array.isArray(value) || value.length === 0) {
        fail("Plan tasks must be a non-empty array.");
    }

    const tasks = value.map((task, index): AIProposedTask => {
        if (!isRecord(task)) {
            return fail(`Task at index ${index} must be an object.`);
        }

        hasExactKeys(
            task,
            ["id", "description", "dependsOn", "task"],
            `Task at index ${index}`,
        );

        const id = requireString(task.id, `Task ${index} id`);
        const description = requireString(
            task.description,
            `Task ${id} description`,
        );

        if (
            !Array.isArray(task.dependsOn) ||
            !task.dependsOn.every(
                dependency =>
                    typeof dependency === "string" &&
                    dependency.trim().length > 0,
            )
        ) {
            fail(`Task ${id} dependencies must be an array of non-empty strings.`);
        }

        const plannerTask = validatePlannerTask(task.task);

        return {
            id,
            description,
            dependsOn: task.dependsOn,
            task: plannerTask,
        };
    });

    const taskIds = new Set(tasks.map(task => task.id));

    if (taskIds.size !== tasks.length) {
        fail("Plan contains duplicate task IDs.");
    }

    for (const task of tasks) {
        if (task.dependsOn.includes(task.id)) {
            fail(`Task ${task.id} cannot depend on itself.`);
        }

        for (const dependency of task.dependsOn) {
            if (!taskIds.has(dependency)) {
                fail(
                    `Task ${task.id} depends on unknown task ${dependency}.`,
                );
            }
        }
    }

    validateDependencyCycles(tasks);

    return tasks;
}

function validateDependencyCycles(
    tasks: readonly AIProposedTask[],
): void {
    const dependencies = new Map(
        tasks.map(task => [task.id, task.dependsOn]),
    );

    const visiting = new Set<string>();
    const visited = new Set<string>();

    function visit(taskId: string): void {
        if (visiting.has(taskId)) {
            fail(`Plan contains a dependency cycle involving task ${taskId}.`);
        }

        if (visited.has(taskId)) {
            return;
        }

        visiting.add(taskId);

        for (const dependency of dependencies.get(taskId) ?? []) {
            visit(dependency);
        }

        visiting.delete(taskId);
        visited.add(taskId);
    }

    for (const task of tasks) {
        visit(task.id);
    }
}

function validateProposal(value: unknown): void {
    if (!isRecord(value)) {
        fail("Proposal payload must be an object.");
    }

    hasExactKeys(value, ["summary", "tasks"], "Proposal payload");
    requireString(value.summary, "Proposal summary");
    validateTasks(value.tasks);
}

function validateClarification(value: unknown): void {
    if (!isRecord(value)) {
        fail("Clarification payload must be an object.");
    }

    hasExactKeys(
        value,
        ["question", "reason"],
        "Clarification payload",
    );

    requireString(value.question, "Clarification question");
    requireString(value.reason, "Clarification reason");
}

export function validateAIResponse(value: unknown): AIResponse {
    if (!isRecord(value)) {
        return fail("AI response must be an object.");
    }

    hasExactKeys(
        value,
        ["kind", "inspection", "proposal", "clarification"],
        "AI response",
    );

    switch (value.kind) {
        case "inspection_request":
            if (
                value.proposal !== null ||
                value.clarification !== null
            ) {
                fail("Inspection response contains unrelated payloads.");
            }

            validateInspection(value.inspection);
            return value as AIResponse;

        case "plan_proposal":
            if (
                value.inspection !== null ||
                value.clarification !== null
            ) {
                fail("Plan response contains unrelated payloads.");
            }

            validateProposal(value.proposal);
            return value as AIResponse;

        case "clarification":
            if (
                value.inspection !== null ||
                value.proposal !== null
            ) {
                fail("Clarification response contains unrelated payloads.");
            }

            validateClarification(value.clarification);
            return value as AIResponse;

        default:
            fail(`Unsupported AI response kind: ${String(value.kind)}.`);
    }
}

export function parseAIResponse(content: string): AIResponse {
    let value: unknown;

    try {
        value = JSON.parse(content);
    } catch (error) {
        throw new AIResponseValidationError(
            "AI response is not valid JSON.",
            { cause: error },
        );
    }

    return validateAIResponse(value);
}
