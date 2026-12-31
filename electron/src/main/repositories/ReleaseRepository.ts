import fs from "node:fs/promises";
import fsSync from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import * as tar from "tar";
import type { ReleaseSchema } from "core/schemas/release.ts";
import type NodeRepository from "./NodeRepository.ts";
import BaseReleaseRepository from "core/repositories/ReleaseRepository.ts";
import emitter from "../facades/emitter.ts";

const API_URL = "https://api.github.com/repos/sidekick-coder/zenith";
const RELEASE_BRANCH = "release";

type GithubCommit = {
    sha: string;
    commit: {
        message: string;
        author: {
            date: string | null;
        } | null;
    };
};

export default class ReleaseRepository extends BaseReleaseRepository {
    public directory: string;
    private nodes: NodeRepository;

    constructor(directory: string, nodes: NodeRepository) {
        super();
        this.directory = directory;
        this.nodes = nodes;
        fsSync.mkdirSync(directory, { recursive: true });
    }

    public async list(): Promise<ReleaseSchema[]> {
        const response = await fetch(`${API_URL}/commits?sha=${RELEASE_BRANCH}&per_page=10`, {
            headers: { Accept: "application/vnd.github+json" },
        });

        if (!response.ok) {
            throw new Error(`Unable to list Zenith releases: ${response.status} ${response.statusText}`);
        }

        const commits = await response.json() as GithubCommit[];
        const downloadedTags = new Set(await this.downloadedTags());
        const remoteReleases = commits.map(commit => this.normalize(commit, downloadedTags));
        const remoteTags = new Set(remoteReleases.map(release => release.tagName));

        for (const tagName of downloadedTags) {
            if (!remoteTags.has(tagName)) {
                remoteReleases.push({
                    tagName,
                    name: tagName,
                    publishedAt: null,
                    downloaded: true,
                    assets: [],
                });
            }
        }

        return remoteReleases;
    }

    public async download(tagName: string): Promise<ReleaseSchema> {
        const release = (await this.list()).find(candidate => candidate.tagName === tagName);

        if (!release) {
            throw new Error(`Zenith release ${tagName} was not found`);
        }

        if (release.downloaded) {
            return release;
        }

        const temporaryDirectory = await fs.mkdtemp(path.join(os.tmpdir(), "zenith-release-"));
        const archivePath = path.join(temporaryDirectory, "release.tar.gz");
        const stagingPath = path.join(temporaryDirectory, "extract");

        await fs.mkdir(stagingPath);
        this.log(tagName, "Starting download.");

        try {
            this.log(tagName, "Downloading release archive.");
            const response = await fetch(`${API_URL}/tarball/${encodeURIComponent(tagName)}`, {
                headers: { Accept: "application/vnd.github+json" },
            });

            if (!response.ok || !response.body) {
                throw new Error(`Unable to download Zenith commit ${tagName}: ${response.status} ${response.statusText}`);
            }

            await this.writeResponse(response, archivePath);
            this.log(tagName, "Extracting release archive.");
            await tar.x({ cwd: stagingPath, file: archivePath, strip: 1 });

            const destination = this.releasePath(tagName);

            await fs.rm(destination, { force: true, recursive: true });
            await fs.cp(stagingPath, destination, { dereference: true, recursive: true });
            this.log(tagName, "Installing release dependencies.");
            await this.installDependencies(destination);
            this.log(tagName, "Release installation complete.");
        } catch (error) {
            this.log(tagName, `Download failed: ${this.errorMessage(error)}`);
            throw error;
        } finally {
            await fs.rm(temporaryDirectory, { force: true, recursive: true });
        }

        if (!await this.isInstalled(tagName)) {
            throw new Error(`Release ${tagName} was downloaded but does not contain bin/server.js`);
        }

        return { ...release, downloaded: true };
    }

    public async remove(tagName: string): Promise<void> {
        await fs.rm(this.releasePath(tagName), { force: true, recursive: true });
    }

    public async path(tagName: string): Promise<string> {
        return this.releasePath(tagName);
    }

    private async downloadedTags(): Promise<string[]> {
        try {
            const entries = await fs.readdir(this.directory, { withFileTypes: true });
            const tags = await Promise.all(entries
                .filter(entry => entry.isDirectory() && /^[0-9a-f]{40}$/i.test(entry.name))
                .map(async entry => await this.isInstalled(entry.name) ? entry.name : null));

            return tags.filter((tag): tag is string => Boolean(tag));
        } catch (error) {
            if (this.isFileNotFoundError(error)) {
                return [];
            }

            throw new Error(`Unable to read downloaded Zenith releases: ${this.errorMessage(error)}`);
        }
    }

    private async isInstalled(tagName: string): Promise<boolean> {
        try {
            await fs.access(path.join(this.releasePath(tagName), "bin", "server.js"));
            return true;
        } catch {
            return false;
        }
    }

    private releasePath(tagName: string): string {
        if (!/^[0-9a-f]{40}$/i.test(tagName)) {
            throw new Error(`Invalid Zenith release tag: ${tagName}`);
        }

        return path.join(this.directory, tagName);
    }

    private normalize(commit: GithubCommit, downloadedTags: Set<string>): ReleaseSchema {
        return {
            tagName: commit.sha,
            name: commit.commit.message.split("\n", 1)[0] || commit.sha,
            publishedAt: commit.commit.author?.date ?? null,
            downloaded: downloadedTags.has(commit.sha),
            assets: [],
        };
    }

    private async writeResponse(response: Response, filename: string): Promise<void> {
        const file = await fs.open(filename, "w");

        try {
            const writer = file.createWriteStream();
            await response.body!.pipeTo(new WritableStream({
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
        } finally {
            await file.close();
        }
    }

    private async installDependencies(directory: string): Promise<void> {
        const [node] = await this.nodes.list();

        if (!node) {
            throw new Error("Unable to install Zenith release dependencies: no installed Node.js version was found");
        }

        try {
            await new Promise<void>((resolve, reject) => {
                const npm = spawn(node.npm_path, ["install", "--omit=dev"], {
                    cwd: directory,
                    env: {
                        ...process.env,
                        PATH: `${node.bin_path}${path.delimiter}${process.env.PATH ?? ""}`,
                    },
                    stdio: ["ignore", "pipe", "pipe"],
                });
                let buffer = "";

                const logData = (data: Buffer) => {
                    buffer += data.toString();
                    const lines = buffer.split(/\r?\n/);

                    buffer = lines.pop() ?? "";

                    for (const line of lines.map(line => line.trim()).filter(Boolean)) {
                        this.log(path.basename(directory), line);
                    }
                };

                npm.stdout.on("data", logData);
                npm.stderr.on("data", logData);
                npm.once("error", reject);
                npm.once("close", code => {
                    if (buffer.trim()) {
                        this.log(path.basename(directory), buffer.trim());
                    }

                    if (code === 0) {
                        resolve();
                    } else {
                        reject(new Error(`npm install exited with code ${code}`));
                    }
                });
            });
        } catch (error) {
            throw new Error(`Unable to install Zenith release dependencies: ${this.errorMessage(error)}`);
        }
    }

    private log(tagName: string, message: string): void {
        emitter.emit("releases:download", { tagName, message });
    }

    private isFileNotFoundError(error: unknown): error is NodeJS.ErrnoException {
        return error instanceof Error && "code" in error && error.code === "ENOENT";
    }

    private errorMessage(error: unknown): string {
        return error instanceof Error ? error.message : String(error);
    }
}
