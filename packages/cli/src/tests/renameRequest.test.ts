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

    it("parses a component prop update", () => {
        expect(parsePlannerRequest(
            'add prop "status: string" to component "Button"',
        )).toEqual({
            intent: "update",
            target: { type: "component", name: "Button" },
            parameters: { prop: "status: string" },
        });
    });

    it("parses a component move", () => {
        expect(parsePlannerRequest(
            'move component "Button" to "src/ui"',
        )).toEqual({
            intent: "move",
            target: { type: "component", name: "Button" },
            parameters: { destination: "src/ui" },
        });
    });

    it("parses a component deletion", () => {
        expect(parsePlannerRequest('delete component "Dashboard"')).toEqual({
            intent: "delete",
            target: { type: "component", name: "Dashboard" },
        });
    });

    it("parses Express route creation", () => {
        expect(parsePlannerRequest('create route "users"')).toEqual({
            intent: "create",
            target: { type: "route", name: "users" },
        });
    });

    it("parses Mongoose model creation", () => {
        expect(parsePlannerRequest('create model "User"')).toEqual({
            intent: "create",
            target: { type: "model", name: "User" },
        });
    });

    it("parses Mongoose model fields", () => {
        expect(parsePlannerRequest(
            'create model "User" with fields "email: string required, age?: number"',
        )).toEqual({
            intent: "create",
            target: { type: "model", name: "User" },
            parameters: { fields: "email: string required, age?: number" },
        });
    });
    it.each([
        'create component ""',
        'create route ""',
        'create model ""',
        'delete component ""',
        'move component "" to "src/ui"',
        'move component "Button" to ""',
        'add prop "" to component "Button"',
        'add prop "status: string" to component ""',
        'rename component "" to "NewName"',
        'rename component "OldName" to ""',
        'create model "User" with fields ""',
        'create component "Card" in ""',
    ])("rejects requests with empty required values: %s", (request) => {
        expect(() => parsePlannerRequest(request)).toThrow();
    });

    it("rejects whitespace-only quoted names", () => {
        expect(() => parsePlannerRequest('create route "   "'))
            .toThrow("Route name is required.");
    });

    it("rejects an empty request", () => {
        expect(() => parsePlannerRequest(""))
            .toThrow("Request cannot be empty.");
    });

    it("rejects whitespace-only requests", () => {
        expect(() => parsePlannerRequest("   "))
            .toThrow("Request cannot be empty.");
    });

    it("rejects unsupported non-empty requests", () => {
        expect(() => parsePlannerRequest("update database schema"))
            .toThrow("Unsupported request");
    });

    it("rejects incomplete rename requests", () => {
        expect(() => parsePlannerRequest("rename component App"))
            .toThrow("Unsupported request");
    });
});
