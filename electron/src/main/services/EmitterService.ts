import type BaseEmitterService from "core/services/EmitterService.ts";
import type { EmitterListener } from "core/services/EmitterService.ts";

export default class EmitterService implements BaseEmitterService {
    private readonly listeners = new Map<string, Set<EmitterListener>>();

    public on(event: string, listener: EmitterListener): () => void {
        const listeners = this.listeners.get(event) ?? new Set<EmitterListener>();

        listeners.add(listener);
        this.listeners.set(event, listeners);

        return () => {
            listeners.delete(listener);

            if (listeners.size === 0) {
                this.listeners.delete(event);
            }
        };
    }

    public emit(event: string, ...args: unknown[]): void {
        for (const listener of this.listeners.get(event) ?? []) {
            listener(...args);
        }
    }
}
