// path: packages\plugins\mern\src\parser\capabilities.ts

import type { ParserCapability } from "../../../../core/src/parser/index.js";

import { analyzeReact } from "./react/index.js";
import { analyzeExpress } from "./express/index.js";
import { analyzeMongoose } from "./mongoose/index.js";

export const mernParserCapabilities: readonly ParserCapability[] = [
    {
        id: "react",
        name: "React Parser",
        parse: analyzeReact,
    },
    {
        id: "express",
        name: "Express Parser",
        parse: analyzeExpress,
    },
    {
        id: "mongoose",
        name: "Mongoose Parser",
        parse: analyzeMongoose,
    },
];