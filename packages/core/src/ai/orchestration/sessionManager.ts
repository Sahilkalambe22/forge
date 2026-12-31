// path: packages\core\src\ai\orchestration\sessionManager.ts

import { randomUUID } from "node:crypto";

import type {
    AIOrchestrationSession,
    AIOrchestrationSessionStatus,
} from "./sessionTypes.js";

import type { LLMMessage } from "../llm/types.js";
import type { AIPlan } from "../planning/aiPlan.js";

export class AISessionManager {
    private readonly sessions = new Map<
        string,
        AIOrchestrationSession
    >();

    create(originalRequest: string): AIOrchestrationSession {
        if (!originalRequest.trim()) {
            throw new Error("Original request must not be empty.");
        }

        const now = Date.now();

        const session: AIOrchestrationSession = {
            id: randomUUID(),
            originalRequest: originalRequest.trim(),
            messages: [],
            status: "active",
            plan: null,
            createdAt: now,
            updatedAt: now,
        };

        this.sessions.set(session.id, session);

        return copySession(session);
    }

    get(sessionId: string): AIOrchestrationSession | undefined {
        const session = this.sessions.get(sessionId);

        return session ? copySession(session) : undefined;
    }

    update(
        sessionId: string,
        changes: {
            messages?: readonly LLMMessage[];
            status?: AIOrchestrationSessionStatus;
            plan?: AIPlan | null;
        },
    ): AIOrchestrationSession {
        const existing = this.sessions.get(sessionId);

        if (!existing) {
            throw new Error(`Session "${sessionId}" was not found.`);
        }

        const updated: AIOrchestrationSession = {
            ...existing,
            ...changes,
            updatedAt: Date.now(),
        };

        this.sessions.set(sessionId, updated);

        return copySession(updated);
    }

    delete(sessionId: string): boolean {
        return this.sessions.delete(sessionId);
    }

    getAll(): AIOrchestrationSession[] {
        return [...this.sessions.values()].map(copySession);
    }
}

function copySession(
    session: AIOrchestrationSession,
): AIOrchestrationSession {
    return {
        ...session,
        messages: session.messages.map(message => ({ ...message })),
        plan: session.plan
            ? {
                ...session.plan,
                tasks: session.plan.tasks.map(task => ({
                    ...task,
                    dependsOn: [...task.dependsOn],
                    task: { ...task.task },
                })),
            }
            : null,
    };
}
