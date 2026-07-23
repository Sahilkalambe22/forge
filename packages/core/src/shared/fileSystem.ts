// path: packages/core/src/shared/fileSystem.ts

import { promises as fs } from "node:fs";

export async function fileExists(path: string): Promise<boolean> {
    try {
        await fs.access(path);
        return true;
    } catch {
        return false;
    }
}

export async function readJson<T>(path: string): Promise<T> {
    const content = await fs.readFile(path, "utf-8");
    return JSON.parse(content) as T;
}

export async function ensureDirectory(path: string): Promise<void> {
    await fs.mkdir(path, { recursive: true });
}