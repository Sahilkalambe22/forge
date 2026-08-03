// path: packages\core\src\intelligence\queries\documentQueries.ts

import type {
    ParsedDocument,
    ImportMetadata,
    ExportMetadata,
} from "../../parser/index.js";

import type { Language } from "../../shared/index.js";

import type { RepositoryGraph } from "../../graph/index.js";

export class DocumentQueries {

    constructor(
        private readonly graph: RepositoryGraph,
    ) { }

    findByPath(
        path: string,
    ): ParsedDocument | undefined {

        return this.graph
            .getNode(path)
            ?.document;

    }

    getImports(
        path: string,
    ): readonly ImportMetadata[] {

        return (
            this.findByPath(path)
                ?.imports ??
            []
        );

    }

    getExports(
        path: string,
    ): readonly ExportMetadata[] {

        return (
            this.findByPath(path)
                ?.exports ??
            []
        );

    }

    getMetadata(
        path: string,
    ): Readonly<Record<string, unknown>> {

        return (
            this.findByPath(path)
                ?.metadata ??
            {}
        );

    }

    getLanguage(
        path: string,
    ): Language | undefined {

        return this.findByPath(path)
            ?.language;

    }

    getAST(
        path: string,
    ) {

        return this.findByPath(path)
            ?.ast;

    }

    getAll(): readonly ParsedDocument[] {

        return this.graph
            .getNodes()
            .map(
                node => node.document,
            );

    }

    findByLanguage(
        language: Language,
    ): readonly ParsedDocument[] {

        return this.getAll().filter(
            document =>
                document.language === language,
        );

    }

    findContainingImport(
        source: string,
    ): readonly ParsedDocument[] {

        return this.getAll().filter(
            document =>
                document.imports.some(
                    imported =>
                        imported.source === source,
                ),
        );

    }

    findContainingExport(
        name: string,
    ): readonly ParsedDocument[] {

        return this.getAll().filter(
            document =>
                document.exports.some(
                    exported =>
                        exported.exported === name,
                ),
        );

    }

}