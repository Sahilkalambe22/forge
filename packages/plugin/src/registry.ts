// path: packages\plugin\src\registry.ts

import type {
    CapabilityType,
    ForgeCapability,
} from "./capability.js";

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

    clear(): void {
        this.capabilities.clear();
    }
}