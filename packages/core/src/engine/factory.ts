// packages/core/src/engine/factory.ts

import { Editor } from "../editor/index.js";
import { Repository } from "../repository/index.js";
import { RepositoryIntelligence } from "../intelligence/index.js";
import { Planner } from "../planner/index.js";
import { Resolver } from "../resolver/index.js";
import { registerBuiltinAnalyzers } from "../analyzer/index.js";
import type {
    ExtensionRegistry,
    PluginManager,
} from "../pluginManager/index.js";
import { buildRepository } from "../repository/index.js";

import {
    FileSystemWorkspace,
    type Workspace,
} from "../workspace/index.js";

import { ForgeEngine } from "./engine.js";
import { AnalyzerRunner } from "../analyzer/index.js";
import { AIPlanApprovalManager } from "../ai/approval/approvalManager.js";
import { AIDiffApprovalManager } from "../ai/approval/diffApprovalManager.js";
import type { RepositoryFileOverlay } from "../shared/types.js";

function createEngineInstance(
    repository: Repository,
    registry: ExtensionRegistry,
    workspace: Workspace,
    pluginManager: PluginManager | undefined,
    aiPlanApprovalManager: AIPlanApprovalManager,
    aiDiffApprovalManager: AIDiffApprovalManager,
    overlay?: RepositoryFileOverlay,
): ForgeEngine {
    const resolver = new Resolver(repository.graph);

    const intelligence = new RepositoryIntelligence(
        repository.graph,
        resolver,
        repository.project,
    );

    const planner = new Planner(
        intelligence,
        registry.planners.getAll(),
    );

    const analyzerRunner = new AnalyzerRunner(
        registry.analyzers.getAll(),
        registry.symbolUsageProviders.getAll(),
        registry.deadCodeProviders.getAll(),
    );

    const editor = new Editor(
        repository.project.root,
        resolver,
        intelligence,
        registry.renameHandlers,
        registry.executors,
    );

    const refresh = async (): Promise<ForgeEngine> => {
        const updatedRepository = await buildRepository(
            registry,
            repository.project.root,
            overlay,
        );

        return createEngineInstance(
            updatedRepository,
            registry,
            workspace,
            pluginManager,
            aiPlanApprovalManager,
            aiDiffApprovalManager,
            overlay,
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
        pluginManager,
        aiPlanApprovalManager,
        aiDiffApprovalManager,
        async (nextOverlay) => {
            const overlayRepository = await buildRepository(
                registry,
                repository.project.root,
                nextOverlay,
            );

            return createEngineInstance(
                overlayRepository,
                registry,
                workspace,
                pluginManager,
                aiPlanApprovalManager,
                aiDiffApprovalManager,
                nextOverlay,
            );
        },
    );
}

export function createEngine(
    repository: Repository,
    registry: ExtensionRegistry,
    workspace: Workspace = new FileSystemWorkspace(
        repository.project.root,
    ),
    pluginManager?: PluginManager,
): ForgeEngine {
    registerBuiltinAnalyzers(registry);

    const aiPlanApprovalManager = new AIPlanApprovalManager();
    const aiDiffApprovalManager = new AIDiffApprovalManager();

    return createEngineInstance(
        repository,
        registry,
        workspace,
        pluginManager,
        aiPlanApprovalManager,
        aiDiffApprovalManager,
    );
}