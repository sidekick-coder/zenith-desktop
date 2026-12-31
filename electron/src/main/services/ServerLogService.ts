import fs from "node:fs/promises";
import path from "node:path";
import type { ServerLogSchema } from "core/schemas/serverLog.ts";
import type { ProfileSchema } from "core/schemas/profile.ts";

export default class ServerLogService {
    constructor(private readonly profile: ProfileSchema) {}

    public async list(): Promise<ServerLogSchema[]> {
        const directory = path.join(this.profile.data_directory, "logs");
        const entries = await fs.readdir(directory, { withFileTypes: true }).catch(error => {
            if (this.isFileNotFoundError(error)) {
                return [];
            }

            throw new Error(`Unable to list server logs: ${this.errorMessage(error)}`);
        });

        const logs = await Promise.all(entries
            .filter(entry => entry.isFile() && entry.name.endsWith(".log"))
            .map(async entry => {
                const filename = entry.name;
                const logPath = path.join(directory, filename);
                const stats = await fs.stat(logPath);

                return {
                    filename,
                    path: logPath,
                    size: stats.size,
                    updatedAt: stats.mtime.toISOString(),
                };
            }));

        return logs.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
    }

    public async read(filename: string): Promise<string> {
        if (path.basename(filename) !== filename || !filename.endsWith(".log")) {
            throw new Error(`Invalid server log filename: ${filename}`);
        }

        try {
            return await fs.readFile(path.join(this.profile.data_directory, "logs", filename), "utf8");
        } catch (error) {
            throw new Error(`Unable to read server log ${filename}: ${this.errorMessage(error)}`);
        }
    }

    private isFileNotFoundError(error: unknown): error is NodeJS.ErrnoException {
        return error instanceof Error && "code" in error && error.code === "ENOENT";
    }

    private errorMessage(error: unknown): string {
        return error instanceof Error ? error.message : String(error);
    }
}
