import type { Dialect } from "kysely";

import { DurableObjectSqliteDialect } from "./do-sqlite-dialect.js";

export interface DurableObjectSqliteConfig {
	/** Durable Object binding name used by the Worker wrapper. */
	binding: string;
	/** Named Durable Object instance that owns the EmDash app/database. */
	name?: string;
}

export function createDialect(_config: DurableObjectSqliteConfig): Dialect {
	return new DurableObjectSqliteDialect();
}

export {
	createDurableObjectExecutionContext,
	runWithDurableObjectSqliteContext,
} from "./do-sqlite-context.js";
