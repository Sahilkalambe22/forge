// path: packages/core/src/operations/types.ts

import type { RepositoryEntity } from "../graph/types.js";

export interface BaseOperation {
    entityType: RepositoryEntity["type"];
    entityId: string;
}

export interface RenameOperation extends BaseOperation {
    kind: "rename";
    data: {
        newName: string;
    };
}

export interface CreateOperation extends BaseOperation {
    kind: "create";
    data: {};
}

export interface DeleteOperation extends BaseOperation {
    kind: "delete";
    data: {};
}

export interface MoveOperation extends BaseOperation {
    kind: "move";
    data: {
        destination: string;
    };
}

export interface UpdateOperation extends BaseOperation {
    kind: "update";
    data: {};
}

export type Operation =
    | RenameOperation
    | CreateOperation
    | DeleteOperation
    | MoveOperation
    | UpdateOperation;