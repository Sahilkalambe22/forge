// path: packages\core\src\analyzer\deadCodeProvider.ts

import type { RepositoryEntity } from "../graph/index.js";

export interface DeadCodeProvider {
    isCandidate(entity: RepositoryEntity): boolean;
}