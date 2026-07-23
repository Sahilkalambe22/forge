// path: packages/core/src/scanner/dependencyScanner.ts

import type {
  DetectedDependencies,
  PackageJson,
} from "../shared/types.js";


export function scanDependencies(
  packageJson: PackageJson
): DetectedDependencies {
  const dependencies = {
    ...packageJson.dependencies,
    ...packageJson.devDependencies,
  };

  return {
    react: dependencies.react,
    express: dependencies.express,
    mongoose: dependencies.mongoose,
    mongodb: dependencies.mongodb,
    node: packageJson.engines?.node,
  };
}