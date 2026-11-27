import { describe, expect, it } from "vitest";

import { formatUnifiedDiff } from "../preview.js";

describe("formatUnifiedDiff", () => {
    it("renders the changed lines as a unified diff", () => {
        expect(formatUnifiedDiff({
            path: "src/App.tsx",
            original: "one\ntwo\nthree",
            updated: "one\nnext\nthree",
        }, "src/App.tsx")).toBe([
            "--- a/src/App.tsx",
            "+++ b/src/App.tsx",
            "@@ -2,1 +2,1 @@",
            "-two",
            "+next",
        ].join("\n"));
    });
});
