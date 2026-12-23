import fsSync from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import extractZip from "extract-zip";
import * as tar from "tar";
import type { NodeReleaseSchema } from "core/schemas/nodeRelease.ts";
import type { NodeSchema } from "core/schemas/node.ts";
import BaseNodeReleaseRepository from "core/repositories/NodeReleaseRepository.ts";

const API_URL = "https://nodejs.org/dist/index.json";

export default class NodeReleaseRepository extends BaseNodeReleaseRepository {
    public directory: string;

    constructor(directory: string) {
        super();
        this.directory = directory;
        fsSync.mkdirSync(directory, { recursive: true });
    }

    public async list(): Promise<NodeReleaseSchema[]> {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error(`Unable to list Node.js releases: ${response.status} ${response.statusText}`);
        }

        const releases = await response.json() as NodeReleaseSchema[];
        const platform = ({
            darwin: "osx",
            linux: "linux",
            win32: "win",
        } as Record<string, string>)[process.platform];
        const architecture = ({
            arm64: "arm64",
            x64: "x64",
        } as Record<string, string>)[process.arch];

        if (!platform || !architecture) {
            throw new Error(`Unsupported Node platform: ${process.platform}-${process.arch}`);
        }

        const fileName = process.platform === "win32"
            ? `${platform}-${architecture}-zip`
            : process.platform === "darwin"
                ? `${platform}-${architecture}-tar`
                : `${platform}-${architecture}`;

        return releases
            .filter(release => Number.parseInt(release.version.slice(1), 10) >= 22)
            .filter(release => release.files.includes(fileName));
    }

    public async download(version: string): Promise<NodeSchema> {
        const release = (await this.list()).find(candidate => candidate.version === version);

        if (!release) {
            throw new Error(`Node.js release ${version} was not found`);
        }

        const platform = {
            darwin: "darwin",
            linux: "linux",
            win32: "win",
        } as Record<string, string>;
        const architecture = {
            arm64: "arm64",
            x64: "x64",
        } as Record<string, string>;
        const platformName = platform[process.platform];
        const architectureName = architecture[process.arch];
        const windows = process.platform === "win32";
        const name = `node-${version}-${platformName}-${architectureName}`;
        const folder = path.join(this.directory, version);
        const archiveType = windows ? "zip" : "tar.gz";
        const url = `https://nodejs.org/dist/${version}/${name}.${archiveType}`;
        const temporaryDirectory = await fs.mkdtemp(path.join(os.tmpdir(), "zenith-node-"));
        const archivePath = path.join(temporaryDirectory, `download.${archiveType}`);
        const stagingPath = path.join(temporaryDirectory, "extract");

        await fs.mkdir(stagingPath);

        try {
            const response = await fetch(url);

            if (!response.ok || !response.body) {
                throw new Error(`Unable to download ${url}: ${response.status} ${response.statusText}`);
            }

            const file = await fs.open(archivePath, "w");
            const writer = file.createWriteStream();

            await response.body.pipeTo(new WritableStream({
                write(chunk) {
                    return new Promise<void>((resolve, reject) => {
                        writer.write(Buffer.from(chunk), error => error ? reject(error) : resolve());
                    });
                },
                close() {
                    return new Promise<void>((resolve, reject) => {
                        writer.end((error?: Error | null) => error ? reject(error) : resolve());
                    });
                },
                abort(reason) {
                    writer.destroy(reason instanceof Error ? reason : new Error(String(reason)));
                },
            }));
            await file.close();

            if (windows) {
                await extractZip(archivePath, { dir: stagingPath });
                await fs.rm(folder, { force: true, recursive: true });
                await fs.cp(path.join(stagingPath, name), folder, {
                    dereference: false,
                    recursive: true,
                    verbatimSymlinks: true,
                });
            } else {
                await tar.x({ cwd: stagingPath, file: archivePath, strip: 1 });
                await fs.rm(folder, { force: true, recursive: true });
                await fs.cp(stagingPath, folder, {
                    dereference: false,
                    recursive: true,
                    verbatimSymlinks: true,
                });
            }
        } finally {
            await fs.rm(temporaryDirectory, { force: true, recursive: true });
        }

        const bin = path.join(folder, "bin");

        return {
            version: release.version,
            installed: true,
            folder_path: folder,
            node_path: windows ? path.join(folder, "node.exe") : path.join(bin, "node"),
            bin_path: windows ? folder : bin,
            npm_path: windows ? path.join(folder, "npm.cmd") : path.join(bin, "npm"),
        };
    }
}
