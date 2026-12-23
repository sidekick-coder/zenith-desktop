import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";
import type { NodeSchema } from "core/schemas/node.ts";
import BaseNodeRepository from "core/repositories/NodeRepository.ts";

export default class NodeRepository extends BaseNodeRepository {
    public directory: string;

    constructor(directory: string) {
        super();
        this.directory = directory;
        fsSync.mkdirSync(directory, { recursive: true });
    }

    public async list(): Promise<NodeSchema[]> {
        const entries = await fs.readdir(this.directory, { withFileTypes: true });

        return entries
            .filter(entry => entry.isDirectory())
            .map(entry => {
                const folder = path.join(this.directory, entry.name);
                const bin = path.join(folder, "bin");

                return {
                    version: entry.name,
                    installed: true,
                    folder_path: folder,
                    node_path: path.join(bin, "node"),
                    bin_path: bin,
                    npm_path: path.join(bin, "npm"),
                };
            });
    }

    public async find(version: string): Promise<NodeSchema | null> {
        return (await this.list()).find(node => node.version === version) ?? null;
    }

    public async remove(version: string): Promise<void> {
        await fs.rm(path.join(this.directory, version), { force: true, recursive: true });
    }
}
