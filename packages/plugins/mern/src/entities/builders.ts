// path: packages\plugins\mern\src\entities\builders.ts

import type { EntityBuilder } from "../../../../core/src/graph/entities/entityBuilder.js";

import { buildReactEntities } from "./react.js";
import { buildExpressEntities } from "./express.js";
import { buildMongooseEntities } from "./mongoose.js";

export const mernEntityBuilders: readonly EntityBuilder[] = [
    {
        build: buildReactEntities,
    },
    {
        build: buildExpressEntities,
    },
    {
        build: buildMongooseEntities,
    },
];