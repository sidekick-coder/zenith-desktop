import { BrowserWindow, app } from "electron";
import fs from "node:fs";
import path from "node:path";
import type { SettingsSchema } from "core/schemas/settings.ts";

const DEFAULT_SETTINGS: SettingsSchema = {
    showMenuBar: true,
    darkMode: false,
    browser_bin: "",
};

export default class SettingsService {
    private readonly filename = path.join(app.getPath("userData"), "settings.json");
    private settings: SettingsSchema;

    constructor() {
        fs.mkdirSync(path.dirname(this.filename), { recursive: true });

        this.settings = this.load();
    }

    public async getAll(): Promise<SettingsSchema> {
        return { ...this.settings };
    }

    public async get<T = any>(key: string, defaultValue?: T): Promise<T> {
        return (this.settings as any)[key] as any ?? defaultValue;
    }

    public async set(payload: Partial<SettingsSchema>): Promise<SettingsSchema> {
        this.settings = { ...this.settings, ...payload };

        fs.writeFileSync(this.filename, JSON.stringify(this.settings, null, 4), "utf-8");

        this.applyMenuBarVisibility();

        return this.settings;
    }

    public applyToWindow(window: BrowserWindow): void {
        window.setMenuBarVisibility(this.settings.showMenuBar);
    }

    private applyMenuBarVisibility(): void {
        for (const window of BrowserWindow.getAllWindows()) {
            this.applyToWindow(window);
        }
    }

    private load(): SettingsSchema {
        try {
            const settings = JSON.parse(fs.readFileSync(this.filename, "utf-8")) as Partial<SettingsSchema>;

            return { ...DEFAULT_SETTINGS, ...settings };
        } catch (error) {
            if (this.isFileNotFoundError(error)) {
                return { ...DEFAULT_SETTINGS };
            }

            throw new Error(`Unable to read application settings: ${this.errorMessage(error)}`);
        }
    }

    private isFileNotFoundError(error: unknown): error is NodeJS.ErrnoException {
        return error instanceof Error && "code" in error && error.code === "ENOENT";
    }

    private errorMessage(error: unknown): string {
        return error instanceof Error ? error.message : String(error);
    }
}
