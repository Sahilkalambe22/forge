// path: packages\plugins\mern\src\plugin.ts

import type {
    ForgePlugin,
} from "../../../core/src/pluginManager/index.js";

import { mernParserCapabilities } from "./parser/index.js";

import { mernEntityBuilders } from "./entities/index.js";

import { mernProjectDetector } from "./project/index.js";

import { rename } from "../../../core/src/editor/index.js";
import { createExpressRouteExecutor, createMongooseModelExecutor, createReactComponentExecutor, manageExpressRouteExecutor, manageReactComponentExecutor, renameMongooseModel } from "./editor/index.js";
import {
    createExpressRoutePlanner,
    createMongooseModelPlanner,
    createReactComponentPlanner,
    manageExpressRoutePlanner,
    manageReactComponentPlanner,
    manageMongooseModelPlanner,
} from "./planner/index.js";
import { renameExpressRoute, manageMongooseModelExecutor } from "./editor/index.js";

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

        context.registerRenameHandler(
            "component",
            rename,
        );

        context.registerExecutor(
            createReactComponentExecutor,
        );

        context.registerExecutor(
            manageReactComponentExecutor,
        );

        context.registerExecutor(
            createExpressRouteExecutor,
        );

        context.registerExecutor(
            createMongooseModelExecutor,
        );

        context.registerPlanner(
            createReactComponentPlanner,
        );

        context.registerPlanner(
            manageReactComponentPlanner,
        );

        context.registerPlanner(
            createExpressRoutePlanner,
        );

        context.registerPlanner(
            manageExpressRoutePlanner,
        );

        context.registerPlanner(
            createMongooseModelPlanner,
        );

        context.registerProjectDetector(
            mernProjectDetector,
        );

        context.registerRenameHandler(
            "route",
            renameExpressRoute,
        );

        context.registerExecutor(
            manageExpressRouteExecutor,
        );
        context.registerExecutor(
            manageMongooseModelExecutor,
        );
        context.registerPlanner(
            manageMongooseModelPlanner,
        );
        context.registerExecutor(
            createMongooseModelExecutor,
        );
        context.registerRenameHandler(
            "model",
            renameMongooseModel,
        );
    },

};
