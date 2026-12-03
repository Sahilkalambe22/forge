// path: packages/core/src/editor/types.ts

export interface FileEdit {
    path: string;

    original: string;

    updated: string;

    create?: boolean;

    delete?: boolean;
}

export interface EditResult {
    success: boolean;
    edits: FileEdit[];
    diagnostics: string[];
}
