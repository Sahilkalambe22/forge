// path: packages\plugin\src\capabilities\entityBuilder.ts


import type { ParsedDocument } from "../../../core/src/parser/types.js";
import type { RepositoryEntity } from "../../../core/src/graph/types.js";

import {
    CapabilityType,
    type ForgeCapability,
} from "../capability.js";

export interface EntityCapability extends ForgeCapability {
    readonly type: CapabilityType.Entity;

    build(
        document: ParsedDocument,
    ): RepositoryEntity[];
}