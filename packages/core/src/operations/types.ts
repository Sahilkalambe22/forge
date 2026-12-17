// path: packages/core/src/operations/types.ts

export interface BaseOperation {
    entityId: string;
}

export interface RenameOperation extends BaseOperation {
    kind: "rename";
    data: {
        newName: string;
    };
}

export interface CreateOperation {
    kind: "create";

    data: Record<string, unknown>;
}

export interface DeleteOperation extends BaseOperation {
    kind: "delete";
    data?: Record<string, unknown>;
}

export interface MoveOperation extends BaseOperation {
    kind: "move";
    data: {
        type?: string;
        destination: string;
    };
}

export interface UpdateOperation extends BaseOperation {
    kind: "update";
    data: Record<string, unknown>;
}

export type Operation =
    | RenameOperation
    | CreateOperation
    | DeleteOperation
    | MoveOperation
    | UpdateOperation;
