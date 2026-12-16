// path: packages\plugins\mern\src\editor\modulePath.test.ts

import path from "node:path";
import { describe, expect, it } from "vitest";

import {
    importSpecifier,
    resolvesTo,
} from "./modulePath.js";

const root = path.resolve("repo");

describe("modulePath", () => {
    describe("resolvesTo", () => {
        it("matches an extensionless relative import", () => {
            expect(
                resolvesTo(
                    "./Button",
                    path.join(root, "src/App.tsx"),
                    path.join(root, "src/Button.tsx"),
                ),
            ).toBe(true);
        });

        it("matches a relative import with an extension", () => {
            expect(
                resolvesTo(
                    "./Button.tsx",
                    path.join(root, "src/App.tsx"),
                    path.join(root, "src/Button.tsx"),
                ),
            ).toBe(true);
        });

        it("matches parent-directory imports", () => {
            expect(
                resolvesTo(
                    "../components/Button",
                    path.join(root, "src/pages/App.tsx"),
                    path.join(root, "src/components/Button.tsx"),
                ),
            ).toBe(true);
        });

        it("does not match non-relative imports", () => {
            expect(
                resolvesTo(
                    "react",
                    path.join(root, "src/App.tsx"),
                    path.join(root, "src/react.ts"),
                ),
            ).toBe(false);
        });

        it("does not match a directory import to an index file", () => {
            expect(
                resolvesTo(
                    "./components",
                    path.join(root, "src/App.tsx"),
                    path.join(root, "src/components/index.ts"),
                ),
            ).toBe(false);
        });

        it("normalizes path separators", () => {
            expect(
                resolvesTo(
                    "./Button",
                    path.join(root, "src/App.tsx").replaceAll("/", "\\"),
                    path.join(root, "src/Button.tsx").replaceAll("/", "\\"),
                ),
            ).toBe(true);
        });
    });

    describe("importSpecifier", () => {
        it("creates a same-directory relative import", () => {
            expect(
                importSpecifier(
                    path.join(root, "src/App.tsx"),
                    path.join(root, "src/Button.tsx"),
                ),
            ).toBe("./Button");
        });

        it("creates a parent-directory relative import", () => {
            expect(
                importSpecifier(
                    path.join(root, "src/ui/Card.tsx"),
                    path.join(root, "src/components/Button.tsx"),
                ),
            ).toBe("../components/Button");
        });

        it("creates a nested relative import", () => {
            expect(
                importSpecifier(
                    path.join(root, "src/App.tsx"),
                    path.join(root, "src/components/ui/Button.tsx"),
                ),
            ).toBe("./components/ui/Button");
        });

        it("removes the target file extension", () => {
            expect(
                importSpecifier(
                    path.join(root, "src/App.tsx"),
                    path.join(root, "src/Button.tsx"),
                ),
            ).toBe("./Button");
        });
    });
});
