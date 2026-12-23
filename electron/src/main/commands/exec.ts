import { defineCommand } from "citty";
import zenith from "../facades/zenith.ts";

export default defineCommand({
    meta: {
        name: "exec",
        description: "Send a command to the profile instance",
    },
    args: {
        profile: {
            type: "positional",
            description: "The ID of the profile to open",
            required: false,
        },
    },
    run: async ({ args }) => {
        if (!args.profile) {
            throw new Error("A profile ID is required.");
        }

        const rest = args._.slice(1);

        await zenith.command(args.profile, rest);

        process.exit(0);
    }
})
