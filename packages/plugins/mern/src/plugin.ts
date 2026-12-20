// path: packages\plugins\mern\src\plugin.ts

import type {
    ForgePlugin,
} from "../../../core/src/pluginManager/index.js";

import { mernParserCapabilities } from "./parser/index.js";
import { mernEntityBuilders } from "./entities/index.js";
import { mernProjectDetector } from "./project/index.js";

import { rename } from "../../../core/src/editor/index.js";
import { reactLazyUsageProvider } from "./analyzers/reactLazyUsageProvider.js";
import { reactDeadCodeProvider } from "./analyzers/reactDeadCodeProvider.js";

import {
    createExpressRouteExecutor,
    createMongooseModelExecutor,
    createReactComponentExecutor,
    manageExpressRouteExecutor,
    manageMongooseModelExecutor,
    manageReactComponentExecutor,
    renameExpressRoute,
    renameMongooseModel,
} from "./editor/index.js";

import {
    createExpressRoutePlanner,
    createMongooseModelPlanner,
    createReactComponentPlanner,
    manageExpressRoutePlanner,
    manageMongooseModelPlanner,
    manageReactComponentPlanner,
} from "./planner/index.js";

export const mernPlugin: ForgePlugin = {

    id: "mern",

    name: "MERN Plugin",

    version: "0.1.0",

    activate(context) {

        for (const parser of mernParserCapabilities) {
            context.registerParser(parser);
        }

        for (const builder of mernEntityBuilders) {
            context.registerEntityBuilder(builder);
        }

        context.registerRenameHandler(
            "component",
            rename,
        );

        context.registerRenameHandler(
            "route",
            renameExpressRoute,
        );

        context.registerRenameHandler(
            "model",
            renameMongooseModel,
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
            manageExpressRouteExecutor,
        );

        context.registerExecutor(
            createMongooseModelExecutor,
        );

        context.registerExecutor(
            manageMongooseModelExecutor,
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

        context.registerPlanner(
            manageMongooseModelPlanner,
        );

        context.registerProjectDetector(
            mernProjectDetector,
        );

        context.registerSymbolUsageProvider(
            reactLazyUsageProvider,
        );

        context.registerDeadCodeProvider(
            reactDeadCodeProvider
        );
    },

};
