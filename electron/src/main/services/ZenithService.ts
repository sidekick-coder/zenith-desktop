import ServerService from "./ServerService.ts";
import BaseService from "core/services/ZenithService.ts";
import profiles from "../facades/profiles.ts";
import { closeProfileWindows, createProfileWindow } from "../windows/profile.ts";
import { closeProfileLoadingWindow, createProfileLoadingWindow } from "../windows/profileLoading.ts";
import { ServerSchema } from "core/schemas/server.ts";
import { $try } from "core/utils/try.js";
import servers from "../facades/servers.ts";
import { shell } from "electron";
import cp from "node:child_process";
import settings from "../facades/settings.ts";

export default class ZenithService extends BaseService {
    public async isKilled(server: ServerSchema) {
        if (!server.pid) {
            return true;
        }

        const [error] = await $try(() => process.kill(server.pid!, 0));

        if (error) {
            await servers.destoryById(server.id);
            return true;
        }

        return false;
    }


    public async startServer(profileId: string) {
        const profile = await profiles.findByIdOrFail(profileId);

        let server = await servers.findOne({
            profile_id: profile.id,
        });

        const isKilled = server ? await this.isKilled(server) : true;

        if (server && !isKilled) {
            return server;
        }

        const p = new ServerService(profile);

        await p.start();

        server = {
            id: profile.id,
            profile_id: profile.id,
            status: p.status,
            pid: p.process?.pid,
        };

        await servers.create(server);

        return server;
    }

    public async launch(profileId: string, options: { openStrategy?: "window" | "browser" | "browser-app" } = {}) {
        const profile = await profiles.findByIdOrFail(profileId);
        const loadingWindow = await createProfileLoadingWindow(profile);

        await this.startServer(profileId).finally(() => closeProfileLoadingWindow(loadingWindow));

        if (options.openStrategy === "browser") {
            await shell.openExternal(profile.env.ZENITH_APP_URL);
            return;
        }

        if (options.openStrategy === "browser-app") {
            const browser = await settings.get("browser_bin", "");

            if (!browser) {
                throw new Error("Browser binary is not configured.");
            }

            cp.spawn(browser, [`--app=${profile.env.ZENITH_APP_URL}`], {
                detached: true,
                stdio: "ignore",
            }).unref();
            return;
        }

        createProfileWindow(profile);
    }

    public async command(profileId: string, args: string[]) {
        const profile = await profiles.findByIdOrFail(profileId);

        const p = new ServerService(profile);

        return p.command(args);
    }

    public async kill(profileId: string) {
        const server = await servers.findOne({
            profile_id: profileId,
        });

        if (!server) {
            throw new Error(`No server found for profile with id ${profileId}`);
        }

        if (!server.pid) {
            throw new Error(`Server for profile with id ${profileId} has no PID.`);
        }

        const killed = await this.isKilled(server);

        if (!killed && server.pid) {
            process.kill(server.pid);
        }

        await servers.destoryById(server.id);

        closeProfileWindows(profileId);
    }

    public async killAll() {
        const all = await servers.findMany();

        for (const server of all) {
            await this.kill(server.profile_id);
        }
    }

    public async list() {
        return servers.findMany();
    }
}
