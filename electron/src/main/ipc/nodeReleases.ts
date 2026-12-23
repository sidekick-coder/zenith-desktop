import { ipcMain } from "electron";
import nodeReleases from "../facades/nodeReleases.ts";

ipcMain.handle("nodeReleases:list", () => nodeReleases.list());
