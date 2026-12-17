// path: packages\core\src\tools\types.ts

export interface CommandOptions {
    command: string;
    args?: string[];
    cwd: string;
    timeout?: number;
    shell?: boolean;
}

export interface CommandResult {
    exitCode: number | null;
    stdout: string;
    stderr: string;
    timedOut: boolean;
}
