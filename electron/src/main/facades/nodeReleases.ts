import NodeReleaseRepository from "../repositories/NodeReleaseRepository.ts";
import { app } from "electron";
import path from "node:path";

const nodeReleases = new NodeReleaseRepository(path.join(app.getPath("userData"), "node"));

export default nodeReleases;
