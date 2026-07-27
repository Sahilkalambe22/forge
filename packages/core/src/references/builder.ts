// path: packages/core/src/references/builder.ts

// packages/core/src/references/builder.ts

import type { ParsedDocument } from "../parser/types.js";

import { extractReferences } from "./extractor.js";
import { ReferenceTable } from "./referenceTable.js";

export function buildReferences(
    document: ParsedDocument,
): ReferenceTable {
    const table = new ReferenceTable();

    const references = extractReferences(document);

    for (const reference of references) {
        table.add(reference);
    }

    return table;
}