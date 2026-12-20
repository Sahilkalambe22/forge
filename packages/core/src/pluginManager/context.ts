// path: packages\core\src\pluginManager\context.ts

import type { ParserCapability } from "../parser/index.js";
import type { EntityBuilder, RelationshipBuilder, RepositoryEntity } from "../graph/index.js";
import type {
    Analyzer,
    ExecutorExtension,
    PlannerExtension,
} from "./extensions/index.js";
import type { ProjectDetector } from "../project/index.js";
import type { RenameHandler } from "../editor/handlers/index.js";
import type { SymbolUsageProvider, DeadCodeProvider } from "../analyzer/index.js";

export interface PluginContext {

    registerParser(
        parser: ParserCapability,
    ): void;

    registerEntityBuilder(
        builder: EntityBuilder,
    ): void;

    registerAnalyzer(
        analyzer: Analyzer,
    ): void;

    registerExecutor(
        executor: ExecutorExtension,
    ): void;

    registerPlanner(
        planner: PlannerExtension,
    ): void;

    registerProjectDetector(
        detector: ProjectDetector,
    ): void;

    registerRelationshipBuilder(
        builder: RelationshipBuilder,
    ): void;

    registerRenameHandler(
        type: RepositoryEntity["type"],
        handler: RenameHandler,
    ): void;

    registerSymbolUsageProvider(
        provider: SymbolUsageProvider,
    ): void;

    registerDeadCodeProvider(
        provider: DeadCodeProvider,
    ): void;
}
