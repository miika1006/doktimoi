Nineteen of the 25 questions are answered from the docs. Five are not documented: sa-04, sa-08, sa-13, sa-17 and sa-22. sa-02 names a package, but the docs limit it to SQLAlchemy 1.3.x.

## sa-01
Answer: Up to three times. If the database accepts connections but can't answer the "ping", pre_ping tries up to three times and then gives up, raising the last database error it received. If the database can't be reached at all, the first connect simply fails and that error is raised as usual.
Sources: core/pooling.rst:323-327

## sa-02
Answer: The external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/). However, a footnote on that entry says it "Supports version 1.3.x only at the moment", so the docs list no package that supports SQLAlchemy 2.1.
Sources: dialects/index.rst:111-113, dialects/index.rst:158, dialects/index.rst:162-163

## sa-03
Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`; `obj.data = null()`). The ORM then puts NULL straight into the INSERT, bypassing client-side and server-side defaults. Alternatively, mark the column type with `.evaluates_none()` (e.g. `String(50).evaluates_none()`); then plain `None` is also stored as NULL.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. The docs never mention PgBouncer or transaction-mode poolers; they only cover general pooling options such as NullPool and reset-on-return.
Sources: core/pooling.rst:189-235, core/pooling.rst:617-623, core/connections.rst:564-614

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available for statements with RETURNING or for executemany (this depends on the DBAPI), and it is -1 when the DBAPI can't determine it.
Sources: tutorial/data_update.rst:325-334

## sa-06
Answer: The Engine only checks the logging level when a new connection is taken from the pool. An already open Connection, or a Session in the middle of a transaction, won't log SQL under the new setting until a new connection is obtained. For a Session, that is after the current transaction ends and a new one begins.
Sources: core/engines.rst:544-556

## sa-07
Answer: PostgreSQL's identifier limit is 63 characters. Generated names longer than 63 characters are truncated in a repeatable way and end with a 4-character suffix taken from the md5 hash of the long name (e.g. `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The docs only say that `MutableDict.as_mutable()` makes in-place changes to the dictionary detectable (e.g. `obj.json_value["key"] = "value"`); they say nothing about nested dictionaries.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:3-32

## sa-09
Answer: Use `mapped_column.insert_default`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it has no effect for a plain `insert()`. `insert_default` applies to INSERT statements however they are run. Note that `insert_default` and `default` can't be used together.
Sources: faq/ormconfiguration.rst:431-474, faq/ormconfiguration.rst:412-418

## sa-10
Answer:
- **selectinload:** up to 500 parent primary key values per SELECT.
- **insertmanyvalues:** a batch size of 1000 rows per INSERT for most backends. A per-dialect maximum number of parameters may lower it (largest is 32700; 999 on SQLite before 3.32.0). You can change it with `insertmanyvalues_page_size`, either on the engine or as an execution option.

Sources: orm/queryguide/relationships.rst:830-834, core/connections.rst:2376-2416

## sa-11
Answer: By default the association object (e.g. `a.ab`) stays in place. It is only removed, so that `a.ab is None`, if the proxy has `cascade_scalar_deletes=True`. Collection-based proxies behave differently: they always remove the association object.
Sources: orm/extensions/associationproxy.rst:623-682

## sa-12
Answer: It can stay. In 2.x the `future` parameter on `create_engine` and `Session` remains for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The version table in dialects/index.rst is a directive that wasn't extracted, so no minimum appears; the docs only say "all supported SQL Server versions" (for insertmanyvalues).
Sources: dialects/index.rst:27-55, core/connections.rst:1901-1914

## sa-14
Answer: The "bulk UPDATE by primary key", meaning an `update()` passed to `Session.execute()` with a list of parameter dictionaries. It runs through DBAPI executemany, which usually can't return result rows, so RETURNING is not available.
Sources: orm/queryguide/dml.rst:798-822

## sa-15
Answer: A non-native Enum, i.e. `VARCHAR`. For `typing.Literal`, `native_enum` defaults to False and no name is generated. To get a PostgreSQL `CREATE TYPE` enum, use an explicit `Enum(..., name=...)`, either in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1534-1580

## sa-16
Answer: Bind the Session to the connection that has the outer transaction, with `join_transaction_mode="create_savepoint"`: `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, and the outer transaction is left as it was.
Sources: orm/session_transaction.rst:636-691

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrames are not mentioned anywhere in the docs.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. Without it, the database name is treated as an ordinary filename and the other arguments have no effect. Options meant for the sqlite3 driver itself can also be passed through `connect_args`.
Sources: errors.rst:310-338

## sa-19
Answer: Not with the default pool. If an engine moves to another event loop, call `AsyncEngine.dispose()` before reusing it; otherwise you may get a "Future attached to a different loop" RuntimeError. If one engine really must be shared across loops, configure it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: Neither.
- **Versioning:** the version counter applies only to the flush process; a multi-row UPDATE/DELETE doesn't use it.
- **Events:** mapper flush events such as `before_update` don't fire for ORM-enabled UPDATE/DELETE. Use `SessionEvents.do_orm_execute` to intercept those.

Sources: orm/versioning.rst:3-20, orm/session_events.rst:350-363, orm/queryguide/dml.rst:1048-1049

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine` (e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`). The psycopg, asyncpg and pg8000 dialects then return plain strings, as psycopg2 does.
Sources: dialects/postgresql.rst:369-391

## sa-22
Answer: NOT DOCUMENTED. The docs say the wait is set by `create_engine.pool_timeout`, and that the pool blocks "for a fixed period of time" before raising the QueuePool error, but they give no default number of seconds.
Sources: errors.rst:81-93, core/pooling.rst:33-40

## sa-23
Answer: Only for children already loaded in the `parent.children` collection. Each loaded child gets a DELETE from the ORM. If the collection isn't loaded, the ORM sends no DELETE and doesn't SELECT the children either (because of `passive_deletes`). It then deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
Sources: orm/cascades.rst:436-457

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity parameters.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, but only on backends that support tuple IN, i.e. `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check ahead of time; on a backend without support the database returns an error right away.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:835-846, orm/queryguide/relationships.rst:973-980