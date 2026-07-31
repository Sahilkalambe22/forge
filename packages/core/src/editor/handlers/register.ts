// path: packages\core\src\editor\handlers\register.ts

import { registerRenameHandler } from "./registry.js";

import { rename } from "./rename/rename.js";

export function registerBuiltinHandlers(): void {
    registerRenameHandler(
        "component",
        rename,
    );

    // Future
    // registerRenameHandler("route", renameRoute);
    // registerRenameHandler("model", renameModel);
}