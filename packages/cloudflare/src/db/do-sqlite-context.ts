import { AsyncLocalStorage } from "node:async_hooks";

interface DurableObjectSqliteContext {
	state: DurableObjectState;
}

const storage = new AsyncLocalStorage<DurableObjectSqliteContext>();

export function runWithDurableObjectSqliteContext<T>(state: DurableObjectState, fn: () => T): T {
	return storage.run({ state }, fn);
}

export function getDurableObjectSqliteStorage(): SqlStorage {
	const ctx = storage.getStore();
	if (!ctx) {
		throw new Error(
			"Durable Object SQLite database is only available while handling a Durable Object request. " +
				"Forward requests to a Durable Object before rendering the EmDash app.",
		);
	}
	return ctx.state.storage.sql;
}

export function createDurableObjectExecutionContext(state: DurableObjectState): ExecutionContext {
	return {
		waitUntil: state.waitUntil.bind(state),
		passThroughOnException() {},
		props: {},
	};
}
