import { describe, expect, it } from "vitest";

import { parseRenameRequest } from "../renameRequest.js";

describe("parseRenameRequest", () => {
    it("parses a component rename request", () => {
        expect(
            parseRenameRequest(
                'rename component "App" to "AppShell"',
            ),
        ).toEqual({
            intent: "rename",
            target: {
                type: "component",
                name: "App",
            },
            parameters: {
                newName: "AppShell",
            },
        });
    });

    it("rejects unsupported requests", () => {
        expect(() => parseRenameRequest("create a component"))
            .toThrow("Unsupported request");
    });
});
