import type {
	CompiledQuery,
	DatabaseConnection,
	DatabaseIntrospector,
	Dialect,
	Driver,
	Kysely,
	QueryResult,
} from "kysely";
import { SqliteAdapter, SqliteQueryCompiler } from "kysely";

import { D1Introspector } from "./d1-introspector.js";
import { getDurableObjectSqliteStorage } from "./do-sqlite-context.js";

const READ_PREFIXES = ["SELECT", "PRAGMA", "EXPLAIN", "WITH"];

export class DurableObjectSqliteDialect implements Dialect {
	createAdapter(): SqliteAdapter {
		return new SqliteAdapter();
	}

	createDriver(): Driver {
		return new DurableObjectSqliteDriver();
	}

	createQueryCompiler(): SqliteQueryCompiler {
		return new SqliteQueryCompiler();
	}

	createIntrospector(db: Kysely<any>): DatabaseIntrospector {
		return new D1Introspector(db);
	}
}

class DurableObjectSqliteDriver implements Driver {
	async init(): Promise<void> {}

	async acquireConnection(): Promise<DatabaseConnection> {
		return new DurableObjectSqliteConnection();
	}

	async beginTransaction(): Promise<void> {
		throw new Error("transactions are not supported by the Durable Object SQLite dialect");
	}

	async commitTransaction(): Promise<void> {}

	async rollbackTransaction(): Promise<void> {}

	async releaseConnection(): Promise<void> {}

	async destroy(): Promise<void> {}
}

class DurableObjectSqliteConnection implements DatabaseConnection {
	async executeQuery<O>(compiledQuery: CompiledQuery): Promise<QueryResult<O>> {
		const sqlText = compiledQuery.sql;
		const parameters = [...compiledQuery.parameters];
		const cursor = getDurableObjectSqliteStorage().exec(sqlText, ...parameters);
		const rows = cursor.toArray();
		const isRead = READ_PREFIXES.some((prefix) =>
			sqlText.trimStart().toUpperCase().startsWith(prefix),
		);

		return {
			// eslint-disable-next-line typescript/no-unsafe-type-assertion -- Kysely generic O is the caller's row type; DO SQLite returns record-shaped rows.
			rows: rows as O[],
			numAffectedRows: isRead ? undefined : BigInt(cursor.rowsWritten),
		};
	}

	// eslint-disable-next-line require-yield -- Kysely requires an async iterator method; DO SQL cursors must be consumed synchronously.
	async *streamQuery<O>(): AsyncIterableIterator<QueryResult<O>> {
		throw new Error("Durable Object SQLite dialect does not support streaming");
	}
}
