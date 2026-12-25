All the evidence I need is collected, so here are the answers. I found 20 of the 25 in the documents. Five are not documented here: sa-04, sa-08, sa-13, sa-17 and sa-22.

## sa-01
Answer: If the database accepts connections but can't answer a ping, pre_ping tries up to three times. It then gives up and raises the last database error it received. If the database is down entirely, the initial connect fails and that error is raised normally, with no retries.
Sources: core/pooling.rst:316-328

## sa-02
Answer: The external dialect for IBM Netezza Performance Server is `nzalchemy`. However, a footnote says it "Supports version 1.3.x only at the moment", so the documents do not list it as supporting SQLAlchemy 2.1.
Sources: dialects/index.rst:60-113, dialects/index.rst:158

## sa-03
Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`, then `data=null()`). The ORM puts NULL directly into the INSERT and skips both client-side and server-side defaults. Alternatively, mark the type with `.evaluates_none()` (for example `String(50).evaluates_none()`); then a plain Python `None` is also stored as NULL.
Sources: orm/persistence_techniques.rst:150-226

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer or transaction-mode poolers. They only cover general pool settings, such as turning pooling off with `poolclass=NullPool`.
Sources: core/pooling.rst:62-76, core/pooling.rst:189-235

## sa-05
Answer: Yes. rowcount is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available with RETURNING or executemany, and it is -1 when the DBAPI can't determine it.
Sources: tutorial/data_update.rst:325-335

## sa-06
Answer: The Engine checks the log level only when a new connection is taken from the pool. An already-active Connection, or a Session in a transaction, won't log under the new setting until it gets a new Connection. For a Session, that is after the current transaction ends and a new one begins.
Sources: core/engines.rst:544-557

## sa-07
Answer: PostgreSQL allows 63 characters. A generated name longer than that is shortened in the same way every time, ending in a 4-character suffix taken from the md5 hash of the long name (for example `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents say that `MutableDict.as_mutable()` makes in-place changes to the dictionary detectable, and that without it only replacing the whole value is detected. They do not say whether changes inside nested dictionaries are tracked; the mutable extension's own text is an unexpanded `automodule` directive.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:1-32

## sa-09
Answer: Use `mapped_column(insert_default=...)` instead. `default_factory` is dataclass-only and runs only when the object is constructed, so it doesn't apply to a plain `insert()`. It only helps with unit-of-work inserts (`Session.add` followed by flush/commit). `insert_default` applies to every INSERT however it is run.
Sources: faq/ormconfiguration.rst:431-474

## sa-10
Answer: selectinload puts up to 500 parent primary key values into one query. insertmanyvalues defaults to a batch size of 1000 rows for most backends. Each dialect's maximum parameter count (at most 32700, or 999 for SQLite before 3.32.0) can lower that batch size for a given statement. You can change it with `insertmanyvalues_page_size`, either on the engine or per statement/execution.
Sources: orm/queryguide/relationships.rst:830-834, core/connections.rst:2376-2416

## sa-11
Answer: By default (`cascade_scalar_deletes` not set), the association object (for example `a.ab`) stays in place. With `cascade_scalar_deletes=True`, setting the proxy to None also removes it (`a.ab is None`). Collection-based proxies always remove the association object; whether the row is deleted depends on the relationship cascade.
Sources: orm/extensions/associationproxy.rst:623-682

## sa-12
Answer: It can stay. In 2.0, `future` on `create_engine` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table in dialects/index.rst is a `dialect-table` directive that isn't expanded in the source. The other pages only say "all supported SQL Server versions" (for insertmanyvalues) without naming a minimum.
Sources: dialects/index.rst:25-55, core/connections.rst:1901-1914

## sa-14
Answer: The ORM bulk UPDATE by primary key: `update(Model)` passed to `Session.execute()` with a list of parameter dictionaries. It runs through DBAPI executemany, which normally returns no rows, so RETURNING isn't available. ORM bulk INSERT and UPDATE/DELETE with custom WHERE criteria do support RETURNING (bulk INSERT RETURNING needs a backend with executemany+RETURNING, so not MySQL).
Sources: orm/queryguide/dml.rst:41-42, orm/queryguide/dml.rst:808-811, orm/queryguide/dml.rst:114-121

## sa-15
Answer: An `Enum` with `native_enum=False`. No type name is generated and no `CREATE TYPE` is emitted, so the column is a `VARCHAR`. To get a PostgreSQL `CREATE TYPE`, give an explicit `sqlalchemy.Enum(..., name="...")`, either in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1534-1598

## sa-16
Answer: Bind the Session to the connection with `join_transaction_mode="create_savepoint"`, for example `Session(bind=self.connection, join_transaction_mode="create_savepoint")` after `self.trans = self.connection.begin()`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, leaving the outer transaction as it was. You roll that back yourself at teardown.
Sources: orm/session_transaction.rst:636-691

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrames are not mentioned anywhere in the documents.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL (for example `sqlite:///file:mydb?mode=ro&uri=true`). Without it, the database name is treated as an ordinary filename and the extra query arguments do nothing. Options meant for the sqlite3 driver itself can instead go in `connect_args`.
Sources: errors.rst:310-338

## sa-19
Answer: Not with the default pool: one AsyncEngine should not be shared across event loops. If an engine moves to another loop, call `AsyncEngine.dispose()` before reusing it; otherwise you can get a "Future attached to a different loop" RuntimeError. If it really must be shared, turn pooling off with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: No to both. Versioning works only in `Session.flush()`, because it compares the in-memory row. It does not apply to multi-row UPDATE/DELETE, which bypasses the unit of work. Mapper flush events such as `before_update` also apply only to the flush, not to ORM-enabled UPDATE/DELETE. To intercept those statements, use `SessionEvents.do_orm_execute`.
Sources: orm/versioning.rst:3-19, orm/session_events.rst:350-363, orm/queryguide/dml.rst:1013-1048

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine` (for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`). psycopg, asyncpg and pg8000 then return plain strings, like psycopg2 did.
Sources: dialects/postgresql.rst:355-393

## sa-22
Answer: NOT DOCUMENTED. The documents say the wait is set with `create_engine(pool_timeout=...)` and that the pool blocks for a fixed period before timing out, but they never give the default number of seconds.
Sources: errors.rst:81-93, core/pooling.rst:24-40

## sa-23
Answer: Only for children already loaded in the parent's collection: the ORM sends a DELETE for each of them at flush. If the collection isn't loaded, it emits no DELETE (and, because of passive_deletes, no SELECT either). It deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
Sources: orm/cascades.rst:436-455

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, but only on backends that support tuple IN (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server doesn't support it, and SQLite needs at least version 3.15. SQLAlchemy doesn't check this in advance; an unsupported database returns an error right away.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:836-845, orm/queryguide/relationships.rst:973-980
