// path: packages\cli\src\tests\preview.test.ts

import { describe, expect, it } from "vitest";

import { formatUnifiedDiff } from "../preview.js";

describe("formatUnifiedDiff", () => {
    it("renders a simple replacement", () => {
        expect(formatUnifiedDiff({
            path: "src/App.tsx",
            original: "one\ntwo\nthree",
            updated: "one\nnext\nthree",
        }, "src/App.tsx")).toBe([
            "--- a/src/App.tsx",
            "+++ b/src/App.tsx",
            "@@ -1,3 +1,3 @@",
            " one",
            "-two",
            "+next",
            " three",
        ].join("\n"));
    });

    it("renders separate changes as separate hunks", () => {
        const original = Array.from(
            { length: 20 },
            (_, index) => `line${index + 1}`,
        );

        const updated = [...original];
        updated[1] = "changed2";
        updated[17] = "changed18";

        const result = formatUnifiedDiff({
            path: "src/App.tsx",
            original: original.join("\n"),
            updated: updated.join("\n"),
        }, "src/App.tsx");

        expect(result).toContain(
            "@@ -1,5 +1,5 @@",
        );

        expect(result).toContain(
            "@@ -15,6 +15,6 @@",
        );

        expect(result).toContain("-line2");
        expect(result).toContain("+changed2");
        expect(result).toContain("-line18");
        expect(result).toContain("+changed18");
    });

    it("handles inserted lines", () => {
        expect(formatUnifiedDiff({
            path: "src/App.tsx",
            original: "one\ntwo",
            updated: "one\nnew\ntwo",
        }, "src/App.tsx")).toContain([
            "@@ -1,2 +1,3 @@",
            " one",
            "+new",
            " two",
        ].join("\n"));
    });

    it("handles deleted lines", () => {
        expect(formatUnifiedDiff({
            path: "src/App.tsx",
            original: "one\nremove\ntwo",
            updated: "one\ntwo",
        }, "src/App.tsx")).toContain([
            "@@ -1,3 +1,2 @@",
            " one",
            "-remove",
            " two",
        ].join("\n"));
    });

    it("merges nearby changes into one hunk", () => {
        const original = Array.from(
            { length: 10 },
            (_, index) => `line${index + 1}`,
        );

        const updated = [...original];
        updated[1] = "changed2";
        updated[5] = "changed6";

        const result = formatUnifiedDiff({
            path: "src/App.tsx",
            original: original.join("\n"),
            updated: updated.join("\n"),
        }, "src/App.tsx");

        expect(result.match(/@@/g)).toHaveLength(2);
    });

    it("returns only file headers when there are no changes", () => {
        expect(formatUnifiedDiff({
            path: "src/App.tsx",
            original: "one\ntwo",
            updated: "one\ntwo",
        }, "src/App.tsx")).toBe([
            "--- a/src/App.tsx",
            "+++ b/src/App.tsx",
        ].join("\n"));
    });
});
