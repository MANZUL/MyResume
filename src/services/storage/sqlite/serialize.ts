import type { SqlDatabase } from './sql';

/**
 * Runs writes and transactions one at a time, in the order they were asked for.
 *
 * On a device a transaction uses its own connection. While it writes, SQLite refuses any other
 * write at once ("database is locked"), so an autosave that happened to land in the middle of a
 * transaction would be reported to the user as a failed save. Reads are not queued: with WAL they
 * see the last committed state.
 *
 * Inside a transaction use only the `tx` it is given: a write on the database itself would wait for
 * the transaction it is part of.
 */
export function serialized(db: SqlDatabase): SqlDatabase {
  let last: Promise<unknown> = Promise.resolve();
  const queued = <T>(operation: () => Promise<T>): Promise<T> => {
    const result = last.then(operation);
    last = result.catch(() => undefined); // a failure is the caller's; the next operation still runs
    return result;
  };
  return {
    get: (sql, params) => db.get(sql, params),
    all: (sql, params) => db.all(sql, params),
    exec: (sql) => queued(() => db.exec(sql)),
    run: (sql, params) => queued(() => db.run(sql, params)),
    transaction: (fn) => queued(() => db.transaction(fn)),
    close: () => queued(() => db.close()),
  };
}
