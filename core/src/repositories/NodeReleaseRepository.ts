import type { NodeReleaseSchema } from "../schemas/nodeRelease.ts";
import type { NodeSchema } from "../schemas/node.ts";

export default class NodeReleaseRepository {
    public async list(): Promise<NodeReleaseSchema[]> {
        throw new Error("Method not implemented.");
    }

    public async download(_version: string): Promise<NodeSchema> {
        throw new Error("Method not implemented.");
    }
}
