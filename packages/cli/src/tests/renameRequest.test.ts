import { describe, expect, it } from "vitest";

import { parsePlannerRequest } from "../plannerRequest.js";

describe("parsePlannerRequest", () => {
    it("parses a component rename request", () => {
        expect(
            parsePlannerRequest(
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
        expect(() => parsePlannerRequest("create a component"))
            .toThrow("Unsupported request");
    });

    it("parses a component creation request", () => {
        expect(
            parsePlannerRequest('create component "ProfileCard"'),
        ).toEqual({
            intent: "create",
            target: {
                type: "component",
                name: "ProfileCard",
            },
        });
    });

    it("parses a component creation directory", () => {
        expect(
            parsePlannerRequest('create component "ProfileCard" in "src/ui"'),
        ).toEqual({
            intent: "create",
            target: {
                type: "component",
                name: "ProfileCard",
            },
            parameters: {
                directory: "src/ui",
            },
        });
    });

    it("parses a component parent to render in", () => {
        expect(
            parsePlannerRequest(
                'create component "ProfileCard" in "src/ui" and render in "App"',
            ),
        ).toEqual({
            intent: "create",
            target: {
                type: "component",
                name: "ProfileCard",
            },
            parameters: {
                directory: "src/ui",
                parent: "App",
            },
        });
    });

    it("parses typed component props", () => {
        expect(
            parsePlannerRequest(
                'create component "ProfileCard" with props "title: string, count?: number"',
            ),
        ).toEqual({
            intent: "create",
            target: {
                type: "component",
                name: "ProfileCard",
            },
            parameters: {
                props: "title: string, count?: number",
            },
        });
    });

    it("parses component prop values for a parent", () => {
        expect(
            parsePlannerRequest(
                'create component "ProfileCard" with props "title: string, count?: number" with values "title: \'Welcome\', count: 2" and render in "App"',
            ),
        ).toEqual({
            intent: "create",
            target: {
                type: "component",
                name: "ProfileCard",
            },
            parameters: {
                props: "title: string, count?: number",
                values: "title: 'Welcome', count: 2",
                parent: "App",
            },
        });
    });
});
