// path: packages\plugins\mern\src\entities\component.ts

import type { BaseEntity } from "../../../../core/src/graph/entities/base.js";

export interface ReactComponentEntity
    extends BaseEntity {

    type: "component";

    kind:
        | "function"
        | "arrow"
        | "class";

    exported: boolean;

    defaultExport: boolean;
}