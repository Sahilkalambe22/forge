// path: packages\plugins\mern\src\analyzers\reactDeadCodeProvider.test.ts

import { describe, expect, it } from "vitest";

import type { RepositoryEntity } from "../../../../core/src/graph/index.js";
import { createComponentEntity } from "../../../../core/src/testing/fixtures.js";

import { reactDeadCodeProvider } from "./reactDeadCodeProvider.js";

describe("ReactDeadCodeProvider", () => {
    it("accepts unexported components", () => {
        const component = {
            ...createComponentEntity({
                name: "UnusedWidget",
            }),
            exported: false,
        };

        expect(
            reactDeadCodeProvider.isCandidate(component),
        ).toBe(true);
    });

    it("rejects exported components", () => {
        const component = {
            ...createComponentEntity({
                name: "ExportedWidget",
            }),
            exported: true,
        };

        expect(
            reactDeadCodeProvider.isCandidate(component),
        ).toBe(false);
    });

    it("rejects non-component entities", () => {
        const route: RepositoryEntity = {
            id: "route:users",
            type: "route",
            name: "users",
            file: "src/routes/users.ts",
        };

        expect(
            reactDeadCodeProvider.isCandidate(route),
        ).toBe(false);
    });
});
