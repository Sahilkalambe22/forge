// path: packages\plugins\mern\src\parser\capabilities.ts

import type { ParserCapability } from "../../../../plugin/src/capabilities/parser.js";
import { CapabilityType } from "../../../../plugin/src/capability.js";

import { analyzeReact } from "./react/index.js";
import { analyzeExpress } from "./express/index.js";
import { analyzeMongoose } from "./mongoose/index.js";

export const mernParserCapabilities: readonly ParserCapability[] = [
    {
        id: "react",
        name: "React Parser",
        type: CapabilityType.Parser,
        parse: analyzeReact,
    },
    {
        id: "express",
        name: "Express Parser",
        type: CapabilityType.Parser,
        parse: analyzeExpress,
    },
    {
        id: "mongoose",
        name: "Mongoose Parser",
        type: CapabilityType.Parser,
        parse: analyzeMongoose,
    },
];