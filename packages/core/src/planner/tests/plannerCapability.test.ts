// path: packages\core\src\planner\tests\plannerCapability.test.ts


import { describe, expect, it, vi } from "vitest";

import { Planner } from "../planner.js";
import type { PlannerTask } from "../task.js";
import type { PlannerExtension } from "../../pluginManager/extensions/index.js";
import {
    createRepositoryGraph,
    createRepositoryIntelligence,
} from "../../testing/fixtures.js";

const moveTask: PlannerTask = {
    intent: "move",
    target: {
        type: "component",
        name: "App",
    },
    parameters: {
        destination: "src/components/App.tsx",
    },
};

const renameTask: PlannerTask = {
    intent: "rename",
    target: {
        type: "component",
        name: "App",
    },
    parameters: {
        newName: "Dashboard",
    },
};

function createExtension(): PlannerExtension {
    return {
        supports: vi.fn(task => task.intent === "move"),
        plan: vi.fn(() => []),
    };
}

function createPlanner(extensions: PlannerExtension[] = []) {
    const intelligence = createRepositoryIntelligence(
        createRepositoryGraph([]),
    );

    return new Planner(intelligence, extensions);
}

describe("Planner capability validation", () => {
    it("supports built-in rename tasks", () => {
        const planner = createPlanner();

        expect(() => planner.assertCanPlan(renameTask))
            .not.toThrow();
    });

    it("supports tasks handled by a registered extension", () => {
        const planner = createPlanner([createExtension()]);

        expect(() => planner.assertCanPlan(moveTask))
            .not.toThrow();
    });

    it("rejects unsupported task intents", () => {
        const planner = createPlanner();

        expect(() => planner.assertCanPlan(moveTask))
            .toThrow("Unsupported planner intent: move");
    });

    it("rejects ambiguous extension registrations", () => {
        const planner = createPlanner([
            createExtension(),
            createExtension(),
        ]);

        expect(() => planner.assertCanPlan(moveTask))
            .toThrow('Ambiguous planner intent "move": 2 planner extensions support this task.');
    });

    it("does not execute extensions during capability validation", () => {
        const extension = createExtension();
        const planner = createPlanner([extension]);

        planner.assertCanPlan(moveTask);

        expect(extension.supports).toHaveBeenCalledTimes(1);
        expect(extension.plan).not.toHaveBeenCalled();
    });
});
