import { ipcMain } from "electron";
import ServerLogService from "../services/ServerLogService.ts";
import profiles from "../facades/profiles.ts";

ipcMain.handle("serverLogs:list", async (_event, profileId: string) => {
    const profile = await profiles.findByIdOrFail(profileId);

    return new ServerLogService(profile).list();
});

ipcMain.handle("serverLogs:read", async (_event, profileId: string, filename: string) => {
    const profile = await profiles.findByIdOrFail(profileId);

    return new ServerLogService(profile).read(filename);
});
