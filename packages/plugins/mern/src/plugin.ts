// path: packages\plugins\mern\src\plugin.ts

import type {
    ForgePlugin,
} from "../../../core/src/pluginManager/index.js";

import { mernParserCapabilities } from "./parser/index.js";

import { mernEntityBuilders } from "./entities/index.js";

import { mernProjectDetector } from "./project/index.js";

export const mernPlugin: ForgePlugin = {

    id: "mern",

    name: "MERN Plugin",

    version: "0.1.0",

    activate(context) {

        for (const parser of mernParserCapabilities) {

            context.registerParser(
                parser,
            );

        }

        for (const builder of mernEntityBuilders) {

            context.registerEntityBuilder(
                builder,
            );

        }

        context.registerProjectDetector(
            mernProjectDetector,
        );
    },

};