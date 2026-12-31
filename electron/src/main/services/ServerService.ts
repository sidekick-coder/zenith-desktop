import { ProfileSchema } from "core/schemas/profile.ts";
import cp from "node:child_process";
import path from "node:path";
import { $try } from "core/utils/try.ts";
import emitter from "../facades/emitter.ts";
import ServerLogService from "./ServerLogService.ts";

export default class ServerService {
    public profile: ProfileSchema;
    public process: cp.ChildProcessWithoutNullStreams | null = null;
    public status: "stopped" | "starting" | "running" | "stopping" = "stopped";
    public logs: ServerLogService;

    constructor(profile: ProfileSchema) {
        this.profile = profile;
        this.logs = new ServerLogService(profile);
    }

    public onStdout(data: string) {
        const log = data.toString();

        this.emitLog(log);

        console.log(`[${this.profile.name}] ${log}`);
    }

    public onStderr(data: string) {
        return this.onStdout(data);
    }

    public onExit(code: number | null, signal: NodeJS.Signals | null) {
        this.status = "stopped";
        this.process = null;
        this.emitLog(`Server exited with code ${code} and signal ${signal}.`);

        console.log(`[${this.profile.name}] exited with code ${code} and signal ${signal}`);
    }

    public async command(args: string[]) {
        return new Promise<void>(async (resolve, reject) => {
            if (!this.profile.node_path || !this.profile.zenith_path) {
                return reject("Node.js path or Zenith path is not defined in the profile.");
            }

            const env: Record<string, string | undefined> = {}

            Object.entries(process.env).forEach(([key, value]) => {
                env[key] = value;
            })

            Object.entries(this.profile.env).forEach(([key, value]) => {
                env[key] = value;
            })

            env["PATH"] = `${this.profile.node_path}${path.delimiter}${env["PATH"]}`;
            env["ZENITH_PATH"] = this.profile.zenith_path;
            env["ZENITH_DATA_PATH"] = this.profile.data_directory;

            const finalArgs = [
                path.join(this.profile.zenith_path, "bin", "cli.js"),
                ...args,
            ]

            const node = cp.spawn("node", finalArgs, {
                stdio: 'inherit',
                env: env,
            })

            // node.stdout.on("data", this.onStdout.bind(this));
            // node.stderr.on("data", this.onStderr.bind(this));

            if (!this.profile.node_path || !this.profile.zenith_path) {
                throw new Error("Node.js path or Zenith path is not defined in the profile.");
            }

            node.once("exit", (code, signal) => {
                if (code === 0) {
                    return resolve();
                }

                reject(new Error(`Command exited with code ${code} and signal ${signal}`));
            });
        })
    }

    public async start() {
        return new Promise<void>(async (resolve, reject) => {
            if (!this.profile.node_path || !this.profile.zenith_path) {
                return reject("Node.js path or Zenith path is not defined in the profile.");
            }

            this.status = "starting";
            this.emitLog("Starting server.");

            const env: Record<string, string | undefined> = {}
            const args = [
                path.join(this.profile.zenith_path, "bin", "server.js"),
            ]

            Object.entries(process.env).forEach(([key, value]) => {
                env[key] = value;
            })

            Object.entries(this.profile.env).forEach(([key, value]) => {
                env[key] = value;
            })

            env["PATH"] = `${this.profile.node_path}${path.delimiter}${env["PATH"]}`;
            env["ZENITH_PATH"] = this.profile.zenith_path;
            env["ZENITH_DATA_PATH"] = this.profile.data_directory;

            this.process = cp.spawn("node", args, {
                stdio: ['pipe', 'pipe', 'pipe'],
                env: env,
            })

            this.process.stdout.on("data", this.onStdout.bind(this));
            this.process.stderr.on("data", this.onStderr.bind(this));

            this.process.once("exit", this.onExit.bind(this));
            this.process.once("error", (err) => {
                this.status = "stopped";

                this.process = null;
                this.emitLog(`Server failed to start: ${err.message}`);

                reject(err);
            });

            this.emitLog("Waiting for the server to be ready.");
            const [error] = await $try(() => this.isOnline())

            if (error) {
                this.status = "stopped";
                this.process = null;
                this.emitLog(`Server did not become ready: ${error instanceof Error ? error.message : String(error)}`);

                return reject(error);
            }

            this.status = "running";
            this.emitLog("Server is ready.");

            resolve();
        })
    }

    public async stop() {
        if (!this.process) {
            throw new Error("Server is not running.");
        }

        this.status = "stopping";

        this.process.kill();
    }

    async isOnline() {
        const maxRetries = 10
        const retryInterval = 5000

        const url = this.profile.env["ZENITH_APP_URL"]

        for (let i = 0; i < maxRetries; i++) {
            const [, response] = await $try(() => fetch(url))

            if (response?.ok) {
                return true
            }

            await new Promise(resolve => setTimeout(resolve, retryInterval))
        }

        throw new Error('Server did not start in time')
    }

    private emitLog(message: string): void {
        emitter.emit("server:log", {
            profileId: this.profile.id,
            message,
        });
    }
}

