// path: packages\core\src\graph\tests\entityIndex.test.ts


import { describe, expect, it } from "vitest";

import { EntityIndex } from "../entityIndex.js";
import type { RepositoryEntity } from "../types.js";

function createEntity(
    id: string,
    name: string,
    file: string,
    type = "component",
): RepositoryEntity {
    return { id, name, file, type };
}

describe("EntityIndex", () => {
    it("removes an entity without affecting other entities sharing its indexes", () => {
        const index = new EntityIndex();

        const first = createEntity(
            "entity-1",
            "Button",
            "src/components.tsx",
        );

        const second = createEntity(
            "entity-2",
            "Button",
            "src/components.tsx",
        );

        const third = createEntity(
            "entity-3",
            "Header",
            "src/Header.tsx",
            "component",
        );

        index.add(first);
        index.add(second);
        index.add(third);

        expect(index.remove("entity-1")).toBe(true);

        expect(index.findById("entity-1")).toBeUndefined();
        expect(index.findById("entity-2")).toEqual(second);

        expect(index.findByName("Button")).toEqual([second]);

        expect(index.findByFile("src/components.tsx")).toEqual([
            second,
        ]);

        expect(index.findByType("component")).toEqual([
            second,
            third,
        ]);

        expect(index.getAll()).toEqual([second, third]);
    });

    it("removes empty index entries", () => {
        const index = new EntityIndex();

        index.add(
            createEntity(
                "entity-1",
                "Button",
                "src/Button.tsx",
            ),
        );

        expect(index.remove("entity-1")).toBe(true);

        expect(index.findByName("Button")).toEqual([]);
        expect(index.findByFile("src/Button.tsx")).toEqual([]);
        expect(index.findByType("component")).toEqual([]);
        expect(index.getAll()).toEqual([]);
    });

    it("returns false when the entity does not exist", () => {
        const index = new EntityIndex();

        expect(index.remove("missing")).toBe(false);
    });

    it("replaces an existing entity without leaving stale index entries", () => {
        const index = new EntityIndex();

        const original = createEntity(
            "entity-1",
            "User",
            "src/User.ts",
            "model",
        );

        const updated = createEntity(
            "entity-1",
            "Customer",
            "src/Customer.ts",
            "model",
        );

        index.add(original);
        index.add(updated);

        expect(index.getAll()).toEqual([updated]);

        expect(index.findById("entity-1")).toEqual(updated);

        expect(index.findByName("User")).toEqual([]);
        expect(index.findByName("Customer")).toEqual([updated]);

        expect(index.findByFile("src/User.ts")).toEqual([]);
        expect(index.findByFile("src/Customer.ts")).toEqual([updated]);

        expect(index.findByType("model")).toEqual([updated]);
    });

});
