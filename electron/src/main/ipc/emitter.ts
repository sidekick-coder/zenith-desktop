import { ipcMain } from "electron";
import emitter from "../facades/emitter.ts";

ipcMain.handle("emitter:on", (event, eventName: string) => {
    const unsubscribe = emitter.on(eventName, (...args) => {
        if (!event.sender.isDestroyed()) {
            event.sender.send("emitter:event", eventName, ...args);
        }
    });

    event.sender.once("destroyed", unsubscribe);
});
