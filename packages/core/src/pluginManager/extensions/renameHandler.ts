// path: packages\core\src\pluginManager\extensions\renameHandler.ts

import type { RenameHandler } from "../../editor/handlers/types.js";
import type { RepositoryEntity } from "../../graph/index.js";

export interface RenameHandlerExtension {

    readonly type: RepositoryEntity["type"];

    readonly handler: RenameHandler;

}