// path: packages\core\src\ai\planning\aiPlan.ts

import { randomUUID } from "node:crypto";

import type {
    AIPlanProposal,
    AIProposedTask,
} from "../contracts/index.js";

export interface AIPlan {
    id: string;
    version: number;
    summary: string;
    tasks: AIProposedTask[];
}

export class AIPlanNormalizationError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "AIPlanNormalizationError";
    }
}

function orderTasks(
    tasks: readonly AIProposedTask[],
): AIProposedTask[] {
    const taskIds = new Set(tasks.map(task => task.id));

    if (taskIds.size !== tasks.length) {
        throw new AIPlanNormalizationError(
            "Plan contains duplicate task IDs.",
        );
    }

    const dependents = new Map<string, string[]>();
    const remainingDependencies = new Map<string, number>();

    for (const task of tasks) {
        remainingDependencies.set(task.id, task.dependsOn.length);

        for (const dependency of task.dependsOn) {
            if (!taskIds.has(dependency)) {
                throw new AIPlanNormalizationError(
                    `Task "${task.id}" depends on unknown task "${dependency}".`,
                );
            }

            const dependentTasks = dependents.get(dependency) ?? [];
            dependentTasks.push(task.id);
            dependents.set(dependency, dependentTasks);
        }
    }

    const ready = tasks
        .filter(task => remainingDependencies.get(task.id) === 0)
        .map(task => task.id);

    const taskById = new Map(tasks.map(task => [task.id, task]));
    const ordered: AIProposedTask[] = [];

    while (ready.length > 0) {
        const taskId = ready.shift()!;
        ordered.push(taskById.get(taskId)!);

        for (const dependentId of dependents.get(taskId) ?? []) {
            const remaining =
                remainingDependencies.get(dependentId)! - 1;

            remainingDependencies.set(dependentId, remaining);

            if (remaining === 0) {
                ready.push(dependentId);
            }
        }

        // Preserve original proposal order among ready tasks.
        ready.sort(
            (a, b) =>
                tasks.findIndex(task => task.id === a) -
                tasks.findIndex(task => task.id === b),
        );
    }

    if (ordered.length !== tasks.length) {
        throw new AIPlanNormalizationError(
            "Plan contains a dependency cycle.",
        );
    }

    return ordered;
}

export function normalizeAIPlan(
    proposal: AIPlanProposal,
): AIPlan {
    return {
        id: randomUUID(),
        version: 1,
        summary: proposal.summary,
        tasks: orderTasks(proposal.tasks),
    };
}