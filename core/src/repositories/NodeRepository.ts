import type { NodeSchema } from "../schemas/node.ts";

export default class NodeRepository {
    public async list(): Promise<NodeSchema[]> {
        throw new Error("Method not implemented.");
    }

    public async find(_version: string): Promise<NodeSchema | null> {
        throw new Error("Method not implemented.");
    }

    public async remove(_version: string): Promise<void> {
        throw new Error("Method not implemented.");
    }

}
