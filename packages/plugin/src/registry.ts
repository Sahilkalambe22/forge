// path: packages\plugin\src\registry.ts

import type { ForgeCapability } from "./capability.js";
import type { ParserCapability } from "./capabilities/parser.js";
import { CapabilityType } from "./capability.js";

export class CapabilityRegistry {

    private readonly capabilities =
        new Map<CapabilityType, ForgeCapability[]>();

    register(
        capability: ForgeCapability,
    ): void {

        const entries =
            this.capabilities.get(capability.type);

        if (entries) {
            entries.push(capability);
            return;
        }

        this.capabilities.set(
            capability.type,
            [capability],
        );
    }

    getAll(): readonly ForgeCapability[] {
        return [
            ...this.capabilities.values(),
        ].flat();
    }

    getByType(
        type: CapabilityType,
    ): readonly ForgeCapability[] {
        return this.capabilities.get(type) ?? [];
    }

    getParserCapabilities(): readonly ParserCapability[] {
        return this.getByType(
            CapabilityType.Parser,
        ) as readonly ParserCapability[];
    }

    clear(): void {
        this.capabilities.clear();
    }
}