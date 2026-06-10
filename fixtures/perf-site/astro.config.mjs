import cloudflare from "@astrojs/cloudflare";
import node from "@astrojs/node";
import react from "@astrojs/react";
import { d1, durableObjectSqlite, r2 } from "@emdash-cms/cloudflare";
import { defineConfig } from "astro/config";
import emdash, { local } from "emdash/astro";
import { sqlite } from "emdash/db";

const target = process.env.EMDASH_FIXTURE_TARGET ?? "sqlite";

const sqliteIntegration = emdash({
	database: sqlite({ url: "file:./data.db" }),
	storage: local({
		directory: "./uploads",
		baseUrl: "/_emdash/api/media/file",
	}),
});

const d1Integration = emdash({
	database: d1({ binding: "DB", session: "auto" }),
	storage: r2({ binding: "MEDIA" }),
});

const durableObjectIntegration = emdash({
	database: durableObjectSqlite({ binding: "APP", name: "default" }),
	storage: r2({ binding: "MEDIA" }),
});

const cloudflareIntegration = target === "do" ? durableObjectIntegration : d1Integration;

export default defineConfig({
	output: "server",
	adapter:
		target === "d1" || target === "do"
			? cloudflare()
			: node({
					mode: "standalone",
				}),
	integrations: [react(), target === "sqlite" ? sqliteIntegration : cloudflareIntegration],
	devToolbar: { enabled: false },
});
