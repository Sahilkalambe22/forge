// packages/core/src/references/extractor.ts

import type { JSXIdentifier, SourceLocation } from "@babel/types";

import type { ParsedDocument } from "../parser/types.js";
import { traverse } from "../parser/ast/traverse.js";

import {
    isDeclarationIdentifier,
    isImportOrExportIdentifier,
    isJSXMemberProperty,
    isMemberProperty,
    isObjectPropertyKey,
} from "./helpers.js";
import type { CodeReference } from "./reference.js";
import { referenceId } from "./utils.js";

export function extractReferences(
    document: ParsedDocument,
): CodeReference[] {
    const references: CodeReference[] = [];

    const add = (
        name: string,
        kind: CodeReference["kind"],
        location: SourceLocation | null | undefined,
    ) => {
        if (!location) {
            return;
        }

        references.push({
            id: referenceId(
                document.file.relativePath,
                name,
                location,
            ),
            name,
            kind,
            location,
        });
    };

    const addIdentifierReference = (
        name: string,
        location: SourceLocation | null | undefined,
    ) => {
        add(name, "identifier", location);
    };

    traverse(document.ast, {
        Identifier(path) {
            if (isDeclarationIdentifier(path)) {
                return;
            }

            if (isImportOrExportIdentifier(path)) {
                return;
            }

            if (isObjectPropertyKey(path)) {
                return;
            }

            if (isMemberProperty(path)) {
                return;
            }

            addIdentifierReference(
                path.node.name,
                path.node.loc,
            );
        },

        JSXIdentifier(path) {
            const node = path.node as JSXIdentifier;

            if (isJSXMemberProperty(path)) {
                return;
            }

            addIdentifierReference(
                node.name,
                node.loc,
            );
        },
    });

    return references;
}
