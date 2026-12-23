import type { NodeReleaseSchema } from "../schemas/nodeRelease.ts";

export default class NodeReleaseRepository {
    public async list(): Promise<NodeReleaseSchema[]> {
        throw new Error("Method not implemented.");
    }
}
