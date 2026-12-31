// oxlint-disable eslint-plugin-unicorn/no-empty-file
// See the Electron documentation for details on how to use preload scripts:
// https://www.electronjs.org/docs/latest/tutorial/process-model#preload-scripts
//
import { contextBridge, ipcRenderer } from "electron";
import type { DesktopEntrySchema } from "core/schemas/desktopEntry.ts";
import type { ProfileSchema } from "core/schemas/profile.ts";
import type { SettingsSchema } from "core/schemas/settings.ts";
import type { ServerLogSchema } from "core/schemas/serverLog.ts";
import type { MakePayload } from "core/services/DesktopEntryService.ts";

const emitterListeners = new Map<string, Map<(...args: unknown[]) => void, (_event: Electron.IpcRendererEvent, ...args: unknown[]) => void>>();

contextBridge.exposeInMainWorld("platform", {
    profiles: {
        findMany: () => ipcRenderer.invoke("profiles:findMany"),
        findById: (id: string) => ipcRenderer.invoke("profiles:findById", id),
        findByIdOrFail: (id: string) => ipcRenderer.invoke("profiles:findByIdOrFail", id),
        updateById: (id: string, profile: Partial<Omit<ProfileSchema, "id">>) => ipcRenderer.invoke("profiles:updateById", id, profile),
        deleteById: (id: string) => ipcRenderer.invoke("profiles:deleteById", id),
        create: (payload: Partial<ProfileSchema>) => ipcRenderer.invoke("profiles:create", payload),
        selectIcon: (id: string) => ipcRenderer.invoke("profiles:selectIcon", id),
        getIconData: (id: string) => ipcRenderer.invoke("profiles:getIconData", id),
    },
    desktopEntries: {
        make: (payload: MakePayload = {}) => ipcRenderer.invoke("desktopEntries:make", payload),
        create: (entry: DesktopEntrySchema) => ipcRenderer.invoke("desktopEntries:create", entry),
        generate: (entry: Record<string, string>) => ipcRenderer.invoke("desktopEntries:generate", entry),
        list: () => ipcRenderer.invoke("desktopEntries:list"),
        findOne: (filter: { id?: string; profile_id?: string }) => ipcRenderer.invoke("desktopEntries:findOne", filter),
        updateById: (id: string, payload: Record<string, string>) => ipcRenderer.invoke("desktopEntries:updateById", id, payload),
        deleteById: (id: string) => ipcRenderer.invoke("desktopEntries:deleteById", id),
    },
    nodes: {
        list: () => ipcRenderer.invoke("nodes:list"),
        remove: (version: string) => ipcRenderer.invoke("nodes:remove", version),
    },
    nodeReleases: {
        list: () => ipcRenderer.invoke("nodeReleases:list"),
        download: (version: string) => ipcRenderer.invoke("nodeReleases:download", version),
    },
    releases: {
        list: () => ipcRenderer.invoke("releases:list"),
        download: (tagName: string) => ipcRenderer.invoke("releases:download", tagName),
        remove: (tagName: string) => ipcRenderer.invoke("releases:remove", tagName),
        path: (tagName: string) => ipcRenderer.invoke("releases:path", tagName),
    },
    settings: {
        get: (key: string, defaultValue: any) => ipcRenderer.invoke("settings:get", key, defaultValue),
        getAll: () => ipcRenderer.invoke("settings:getAll"),
        set: (payload: Partial<SettingsSchema>) => ipcRenderer.invoke("settings:set", payload),
    },
    servers: {
        findMany: (filter?: { id?: string; profile_id?: string }) => ipcRenderer.invoke("servers:findMany", filter),
    },
    serverLogs: {
        list: (profileId: string): Promise<ServerLogSchema[]> => ipcRenderer.invoke("serverLogs:list", profileId),
        read: (profileId: string, filename: string): Promise<string> => ipcRenderer.invoke("serverLogs:read", profileId, filename),
    },
    zenith: {
        launch: (id: string, options?: { openStrategy?: "window" | "browser" | "browser-app" }) => ipcRenderer.invoke("zenith:launch", id, options),
        startServer: (id: string) => ipcRenderer.invoke("zenith:startServer", id),
        kill: (id: string) => ipcRenderer.invoke("zenith:kill", id),
        list: () => ipcRenderer.invoke("zenith:list"),
    },
    emitter: {
        on: (event: string, listener: (...args: unknown[]) => void) => {
            const handler = (_ipcEvent: Electron.IpcRendererEvent, emittedEvent: unknown, ...args: unknown[]) => {
                if (emittedEvent === event) {
                    listener(...args);
                }
            };
            const listeners = emitterListeners.get(event) ?? new Map();

            listeners.set(listener, handler);
            emitterListeners.set(event, listeners);
            ipcRenderer.on("emitter:event", handler);
            void ipcRenderer.invoke("emitter:on", event);

            return () => {
                ipcRenderer.removeListener("emitter:event", handler);
                listeners.delete(listener);

                if (listeners.size === 0) {
                    emitterListeners.delete(event);
                }
            };
        },
    }
});
