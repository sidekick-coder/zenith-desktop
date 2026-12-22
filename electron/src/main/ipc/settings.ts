import { ipcMain } from "electron";
import settings from "../facades/settings.ts";

ipcMain.handle("settings:get", () => settings.get());
ipcMain.handle("settings:set", (_event, payload) => settings.set(payload));
