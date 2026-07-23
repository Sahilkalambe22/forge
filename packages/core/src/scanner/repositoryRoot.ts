import path from "node:path";
import { fileExists } from "../shared/fileSystem.js";

/**
 * Finds the root of the repository by looking for package.json.
 */
export async function findRepositoryRoot(
  startDir: string = process.cwd()
): Promise<string> {
  let currentDir = path.resolve(startDir);

  while (true) {
    const packageJsonPath = path.join(currentDir, "package.json");

    if (await fileExists(packageJsonPath)) {
      return currentDir;
    }

    const parentDir = path.dirname(currentDir);

    // Reached filesystem root
    if (parentDir === currentDir) {
      throw new Error(
        "No package.json found. Are you inside a Node.js project?"
      );
    }

    currentDir = parentDir;
  }
}