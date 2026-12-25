// path: packages\core\src\ai\planning\aiPlan.test.ts

import { describe, expect, it } from "vitest";

import type { AIPlanProposal } from "../contracts/response.js";
import {
    AIPlanNormalizationError,
    normalizeAIPlan,
} from "./aiPlan.js";

function createProposal(): AIPlanProposal {
    return {
        summary: "Update application components.",
        tasks: [
            {
                id: "task-2",
                description: "Update Dashboard.",
                dependsOn: ["task-1"],
                task: {
                    intent: "rename",
                    target: {
                        type: "component",
                        name: "Dashboard",
                    },
                    parameters: {
                        newName: "MainDashboard",
                    },
                },
            },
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
                        newName: "Dashboard",
                    },
                },
            },
        ],
    };
}

describe("normalizeAIPlan", () => {
    it("generates a Forge-owned plan ID and initial version", () => {
        const plan = normalizeAIPlan(createProposal());

        expect(plan.id).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
        );
        expect(plan.version).toBe(1);
    });

    it("orders tasks according to their dependencies", () => {
        const plan = normalizeAIPlan(createProposal());

        expect(plan.tasks.map(task => task.id)).toEqual([
            "task-1",
            "task-2",
        ]);
    });

    it("preserves task data and summary", () => {
        const proposal = createProposal();
        const plan = normalizeAIPlan(proposal);

        expect(plan.summary).toBe(proposal.summary);
        expect(plan.tasks[0]).toEqual(proposal.tasks[1]);
        expect(plan.tasks[1]).toEqual(proposal.tasks[0]);
    });

    it("rejects unknown dependencies", () => {
        const proposal = createProposal();
        proposal.tasks[0]!.dependsOn = ["missing-task"];

        expect(() => normalizeAIPlan(proposal)).toThrow(
            AIPlanNormalizationError,
        );
    });

    it("rejects dependency cycles", () => {
        const proposal = createProposal();

        proposal.tasks[0]!.dependsOn = ["task-1"];
        proposal.tasks[1]!.dependsOn = ["task-2"];

        expect(() => normalizeAIPlan(proposal)).toThrow(
            "Plan contains a dependency cycle.",
        );
    });
});