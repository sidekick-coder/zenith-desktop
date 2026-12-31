import { app } from "electron";
import path from "node:path";
import ReleaseRepository from "../repositories/ReleaseRepository.ts";
import nodes from "./nodes.ts";

const releases = new ReleaseRepository(path.join(app.getPath("userData"), "zenith"), nodes);

export default releases;
