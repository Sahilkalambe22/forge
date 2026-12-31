// path: packages\core\src\ai\orchestration\sessionManager.test.ts

import { describe, it, expect } from "vitest";

import { AISessionManager } from "./sessionManager.js";

describe("AISessionManager", () => {
    it("creates a session with initial state", () => {
        const manager = new AISessionManager();

        const session = manager.create("Create a calculator");

        expect(session.id).toBeTruthy();
        expect(session.originalRequest).toBe("Create a calculator");
        expect(session.messages).toEqual([]);
        expect(session.status).toBe("active");
        expect(session.plan).toBeNull();
        expect(session.createdAt).toBeGreaterThan(0);
        expect(session.updatedAt).toBe(session.createdAt);
    });

    it("rejects an empty original request", () => {
        const manager = new AISessionManager();

        expect(() => manager.create("   ")).toThrow(
            "Original request must not be empty.",
        );
    });

    it("retrieves an existing session", () => {
        const manager = new AISessionManager();
        const created = manager.create("Create a calculator");

        const retrieved = manager.get(created.id);

        expect(retrieved).toEqual(created);
    });

    it("returns undefined for a missing session", () => {
        const manager = new AISessionManager();

        expect(manager.get("missing-session")).toBeUndefined();
    });

    it("updates session messages and status", () => {
        const manager = new AISessionManager();
        const session = manager.create("Create a calculator");

        const updated = manager.update(session.id, {
            messages: [
                {
                    role: "user",
                    content: "Use React",
                },
            ],
            status: "awaiting_clarification",
        });

        expect(updated.messages).toEqual([
            {
                role: "user",
                content: "Use React",
            },
        ]);

        expect(updated.status).toBe("awaiting_clarification");
        expect(updated.updatedAt).toBeGreaterThanOrEqual(
            session.updatedAt,
        );
    });

    it("updates the session plan", () => {
        const manager = new AISessionManager();
        const session = manager.create("Rename App");

        const plan = {
            id: "plan-1",
            version: 1,
            summary: "Rename App",
            tasks: [],
        };

        const updated = manager.update(session.id, {
            plan,
            status: "awaiting_approval",
        });

        expect(updated.plan).toEqual(plan);
        expect(updated.status).toBe("awaiting_approval");
    });

    it("throws when updating a missing session", () => {
        const manager = new AISessionManager();

        expect(() => manager.update("missing-session", {
            status: "completed",
        })).toThrow('Session "missing-session" was not found.');
    });

    it("deletes an existing session", () => {
        const manager = new AISessionManager();
        const session = manager.create("Create a calculator");

        expect(manager.delete(session.id)).toBe(true);
        expect(manager.get(session.id)).toBeUndefined();
    });

    it("returns false when deleting a missing session", () => {
        const manager = new AISessionManager();

        expect(manager.delete("missing-session")).toBe(false);
    });

    it("returns all stored sessions", () => {
        const manager = new AISessionManager();

        manager.create("Create a calculator");
        manager.create("Create a login page");

        expect(manager.getAll()).toHaveLength(2);
    });

    it("does not expose internal session messages through returned copies", () => {
        const manager = new AISessionManager();
        const session = manager.create("Create a calculator");

        const retrieved = manager.get(session.id)!;

        const mutableMessages = retrieved.messages as {
            role: "system" | "developer" | "user" | "assistant";
            content: string;
        }[];

        mutableMessages.push({
            role: "user",
            content: "External mutation",
        });

        expect(manager.get(session.id)?.messages).toEqual([]);
    });
});
