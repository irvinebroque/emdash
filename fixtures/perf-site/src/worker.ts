import handler from "@astrojs/cloudflare/entrypoints/server";
import {
	createDurableObjectExecutionContext,
	runWithDurableObjectSqliteContext,
} from "@emdash-cms/cloudflare/db/do-sqlite";
import { DurableObject } from "cloudflare:workers";

interface Env {
	APP?: DurableObjectNamespace<EmDashPerfApp>;
	DB?: D1Database;
	EMDASH_FIXTURE_TARGET?: string;
}

const APP_DO_NAME = "default";

export class EmDashPerfApp extends DurableObject<Env> {
	override async fetch(request: Request): Promise<Response> {
		return runWithDurableObjectSqliteContext(this.ctx, () =>
			handler.fetch(request, this.env, createDurableObjectExecutionContext(this.ctx)),
		);
	}
}

export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
		const url = new URL(request.url);
		if (url.pathname === "/__d1-location") {
			if (!env.DB) return Response.json({ error: "DB binding is not configured" }, { status: 500 });

			const result = await env.DB.prepare("SELECT 1 AS ok").all();
			return Response.json({
				workerColo: request.cf?.colo ?? null,
				cfPlacement: request.headers.get("cf-placement"),
				d1Meta: result.meta,
			});
		}

		if (env.EMDASH_FIXTURE_TARGET === "do") {
			if (!env.APP) throw new Error("APP Durable Object binding is not configured");
			return env.APP.getByName(APP_DO_NAME).fetch(request);
		}
		return handler.fetch(request, env, ctx);
	},
};
