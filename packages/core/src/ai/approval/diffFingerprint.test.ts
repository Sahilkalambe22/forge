// path: packages\core\src\ai\approval\diffFingerprint.test.ts

import { describe, expect, it } from "vitest";

import type { FileEdit } from "../../editor/types.js";
import { fingerprintAIDiff } from "./diffFingerprint.js";

function createEdits(): FileEdit[] {
    return [
        {
            path: "src/App.tsx",
            original: "export default App;",
            updated: "export default AppTest;",
        },
        {
            path: "src/index.tsx",
            original: "import App from './App';",
            updated: "import AppTest from './AppTest';",
        },
    ];
}

describe("fingerprintAIDiff", () => {
    it("produces the same fingerprint for identical edits", () => {
        const first = createEdits();
        const second = createEdits();

        expect(fingerprintAIDiff(first)).toBe(
            fingerprintAIDiff(second),
        );
    });

    it("changes when updated content changes", () => {
        const edits = createEdits();
        edits[0]!.updated = "export default UpdatedApp;";

        expect(fingerprintAIDiff(edits)).not.toBe(
            fingerprintAIDiff(createEdits()),
        );
    });

    it("changes when original content changes", () => {
        const edits = createEdits();
        edits[0]!.original = "export default OldApp;";

        expect(fingerprintAIDiff(edits)).not.toBe(
            fingerprintAIDiff(createEdits()),
        );
    });

    it("changes when the file path changes", () => {
        const edits = createEdits();
        edits[0]!.path = "src/Other.tsx";

        expect(fingerprintAIDiff(edits)).not.toBe(
            fingerprintAIDiff(createEdits()),
        );
    });

    it("changes when create or delete flags change", () => {
        const baseline = fingerprintAIDiff(createEdits());

        const created = createEdits();
        created[0]!.create = true;

        const deleted = createEdits();
        deleted[0]!.delete = true;

        expect(fingerprintAIDiff(created)).not.toBe(baseline);
        expect(fingerprintAIDiff(deleted)).not.toBe(baseline);
    });

    it("changes when edit order changes", () => {
        const edits = createEdits();

        expect(fingerprintAIDiff([...edits].reverse())).not.toBe(
            fingerprintAIDiff(edits),
        );
    });
});