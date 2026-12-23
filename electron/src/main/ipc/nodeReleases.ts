import { ipcMain } from "electron";
import nodeReleases from "../facades/nodeReleases.ts";

ipcMain.handle("nodeReleases:list", () => nodeReleases.list());
ipcMain.handle("nodeReleases:download", (_event, version) => nodeReleases.download(version));
