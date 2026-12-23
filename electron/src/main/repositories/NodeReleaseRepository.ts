import type { NodeReleaseSchema } from "core/schemas/nodeRelease.ts";
import BaseNodeReleaseRepository from "core/repositories/NodeReleaseRepository.ts";

const API_URL = "https://nodejs.org/dist/index.json";

export default class NodeReleaseRepository extends BaseNodeReleaseRepository {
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
}
