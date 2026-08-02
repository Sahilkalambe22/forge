// path: packages\core\src\analyzer\analyzers\dependencyCycleAnalyzer.ts

import type {
    Analyzer,
    AnalyzerContext,
    AnalysisResult,
    Diagnostic,
} from "../index.js";

interface DependencyCycle {
    readonly files: readonly string[];
}

export class DependencyCycleAnalyzer
    implements Analyzer {

    readonly id = "dependency-cycle";

    readonly name = "Dependency Cycle";

    analyze(
        context: AnalyzerContext,
    ): AnalysisResult {

        const cycles =
            this.detectCycles(context);

        const diagnostics: Diagnostic[] =
            cycles.map(cycle =>
                this.buildDiagnostic(cycle),
            );

        return {
            diagnostics,
        };
    }

    private detectCycles(
        context: AnalyzerContext,
    ): DependencyCycle[] {

        const visited = new Set<string>();

        const stack: string[] = [];

        const cycles: DependencyCycle[] = [];

        const files =
            context.intelligence.getFiles();

        for (const file of files) {

            this.visit(
                file.document.file.path,
                context,
                visited,
                stack,
                cycles,
            );

        }

        return cycles;

    }

    private visit(
        path: string,
        context: AnalyzerContext,
        visited: Set<string>,
        stack: string[],
        cycles: DependencyCycle[],
    ): void {

        if (visited.has(path)) {
            return;
        }

        visited.add(path);

        stack.push(path);

        const dependencies =
            context.intelligence.getFileDependencies(path);

        for (const dependency of dependencies) {

            const dependencyPath =
                dependency.document.file.path;

            //
            // Back edge detected.
            //
            if (stack.includes(dependencyPath)) {

                const index =
                    stack.indexOf(dependencyPath);

                cycles.push({
                    files: [
                        ...stack.slice(index),
                        dependencyPath,
                    ],
                });

                continue;
            }

            //
            // Already explored.
            //
            if (visited.has(dependencyPath)) {
                continue;
            }

            this.visit(
                dependencyPath,
                context,
                visited,
                stack,
                cycles,
            );

        }

        console.log(
            stack
                .map(path => this.displayPath(context, path))
                .join(" -> "),
        );

        stack.pop();

    }

    private buildDiagnostic(
        cycle: DependencyCycle,
    ): Diagnostic {

        return {
            code: "dependency-cycle",
            severity: "warning",
            message:
                "Circular dependency detected.",
            file: cycle.files[0],
            relatedFiles: cycle.files,
        };

    }

    /**
     * Temporary helper.
     *
     * Once RepositoryIntelligence exposes
     * repository-relative paths, only this
     * method needs to change.
     */
    private displayPath(
        context: AnalyzerContext,
        path: string,
    ): string {

        return context.intelligence
            .toRepositoryPath(path);

    }

}