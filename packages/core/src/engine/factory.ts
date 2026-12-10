// packages/core/src/engine/factory.ts


import { Editor } from "../editor/index.js";
import { Repository } from "../repository/index.js";
import { RepositoryIntelligence } from "../intelligence/index.js";
import { Planner } from "../planner/index.js";
import { Resolver } from "../resolver/index.js";
import { registerBuiltinAnalyzers } from "../analyzer/index.js";
import type { ExtensionRegistry } from "../pluginManager/index.js";
import { buildRepository } from "../repository/index.js";


import {
    FileSystemWorkspace,
    type Workspace,
} from "../workspace/index.js";
import { ForgeEngine } from "./engine.js";
import { AnalyzerRunner } from "../analyzer/index.js";

export function createEngine(
    repository: Repository,
    registry: ExtensionRegistry,
    workspace: Workspace = new FileSystemWorkspace(repository.project.root),
): ForgeEngine {
    const resolver =
        new Resolver(
            repository.graph,
        );

    const intelligence =
        new RepositoryIntelligence(
            repository.graph,
            resolver,
            repository.project,
        );

    const planner =
        new Planner(
            intelligence,
            registry.planners.getAll(),
        );

    registerBuiltinAnalyzers(registry);

    const analyzerRunner =
        new AnalyzerRunner(
            registry.analyzers.getAll(),
        );

    const editor =
        new Editor(
            repository.project.root,
            resolver,
            intelligence,
            registry.renameHandlers,
            registry.executors,
        );

const refresh = async () => {
    const updatedRepository = await buildRepository(
        registry,
        repository.project.root,
    );

    return createEngine(
        updatedRepository,
        registry,
        workspace,
    );
};

return new ForgeEngine(
    repository,
    intelligence,
    planner,
    analyzerRunner,
    editor,
    workspace,
    refresh,
);

}
