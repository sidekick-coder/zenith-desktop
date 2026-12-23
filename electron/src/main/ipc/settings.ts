import { ipcMain } from "electron";
import settings from "../facades/settings.ts";

ipcMain.handle("settings:getAll", () => settings.getAll());
ipcMain.handle("settings:get", (_event, key, defaultValue) => settings.get(key, defaultValue));
ipcMain.handle("settings:set", (_event, payload) => settings.set(payload));
