import type { ExecutorExtension } from "../extensions/index.js";

export class ExecutorRegistry {
    private readonly executors: ExecutorExtension[] = [];

    register(
        executor: ExecutorExtension,
    ): void {
        if (!this.executors.includes(executor)) {
            this.executors.push(executor);
        }
    }

    getAll(): readonly ExecutorExtension[] {
        return [...this.executors];
    }

    clear(): void {
        this.executors.length = 0;
    }
}
