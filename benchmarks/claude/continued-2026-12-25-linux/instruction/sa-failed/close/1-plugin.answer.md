I found answers for 19 of the 25 questions. Six are not covered: sa-02 (for 2.1), sa-04, sa-08, sa-13, sa-17 and sa-22. Two answers rest partly on inference, and I've marked where: sa-03 and the event part of sa-20.

## sa-01
Answer: Up to three times. If the database accepts connections but can't answer a "ping", pre_ping tries up to three times and then gives up, raising the last database error it got. This only applies in that case. If the database is down altogether when the ping runs, the first connect fails and its error is raised normally.
Sources: core/pooling.rst:293-327

## sa-02
Answer: NOT DOCUMENTED. The external dialects table lists IBM Netezza Performance Server with the `nzalchemy` package, but a footnote says it "Supports version 1.3.x only at the moment". So the documents name no package that works with SQLAlchemy 2.1.
Sources: dialects/index.rst:111-113, dialects/index.rst:150-163

## sa-03
Answer: Assign the SQL construct `null()` (`sqlalchemy.null()`) instead of `None`. It always puts an explicit SQL NULL into the INSERT. If you want plain `None` to be stored as NULL anyway, declare the type with `.evaluates_none()`, for example `String(50).evaluates_none()`. The ORM then sends `None` through and skips both client-side and server-side defaults. The documents say this NULL-forcing setup is configured "for the ORM"; that it applies to one object is my inference.
Sources: orm/persistence_techniques.rst:151-231

## sa-04
Answer: NOT DOCUMENTED. PgBouncer and transaction-mode poolers are not mentioned anywhere. The docs only cover general pool options such as NullPool, `pool_pre_ping` and `pool_recycle`.
Sources: core/pooling.rst:24-40, core/pooling.rst:617-623

## sa-05
Answer: Yes. rowcount is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Some caveats apply:
- It may not be available for an UPDATE that uses RETURNING or for an executemany run; this depends on the DBAPI.
- When the DBAPI can't determine it, the value is -1.
- Some third-party drivers don't support it at all.
Sources: tutorial/data_update.rst:288-351

## sa-06
Answer: The Engine checks the log level only when it gets a new connection from the pool. An active Session in a transaction therefore won't log SQL until the current transaction ends and a new one starts with a new connection.
Sources: core/engines.rst:540-556

## sa-07
Answer: 63 characters is PostgreSQL's identifier limit. Generated names longer than 63 are shortened in a repeatable way and end with a 4-character suffix taken from the md5 hash of the full name (for example `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The docs only say that `MutableDict.as_mutable()` makes in-place changes to the dictionary trackable. Without it, `obj.json_value["key"] = "value"` is not detected. Nested dictionaries are not addressed; the MutableDict API reference is only an autodoc directive with no text.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:3-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is for dataclasses only and runs only when the object is constructed, so a plain `insert()` statement never uses it. `insert_default` works for INSERT statements however they are run. It can't be combined with `default` on dataclasses.
Sources: faq/ormconfiguration.rst:412-474

## sa-10
Answer: 
- **selectinload:** up to 500 parent primary key values per SELECT.
- **insertmanyvalues:** 1000 rows per INSERT for most backends. A per-dialect maximum on bound parameters (up to 32700; 999 on SQLite before 3.32.0) can lower this per statement. You can change it with `create_engine(insertmanyvalues_page_size=...)` or the `insertmanyvalues_page_size` execution option.
Sources: orm/queryguide/relationships.rst:828-833, core/connections.rst:2352-2416

## sa-11
Answer: By default, the association object stays in place (`a.ab` remains). It is removed only when the proxy is created with `cascade_scalar_deletes=True`, in which case `a.b = None` also leaves `a.ab` as None. Collection-based proxies behave differently: they always remove the association object.
Sources: orm/extensions/associationproxy.rst:623-682

## sa-12
Answer: It can stay. In 2.x the `future` parameter on `create_engine` (and `Session`) is still accepted for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The table of supported versions for included dialects comes from a directive that isn't in the indexed text. The text only says insertmanyvalues works on "all supported SQL Server versions".
Sources: dialects/index.rst:20-60, core/connections.rst:1901-1914

## sa-14
Answer: "Bulk UPDATE by primary key" (an `update()` passed to `Session.execute()` with a list of parameter dictionaries). It runs through DBAPI executemany, which normally can't return rows, so RETURNING isn't available. ORM UPDATE/DELETE with custom WHERE criteria, and bulk INSERT, do support `returning()`.
Sources: orm/queryguide/dml.rst:798-822, orm/queryguide/dml.rst:1179-1189

## sa-15
Answer: A non-native Enum, which means VARCHAR. For `typing.Literal`, `native_enum` defaults to False and no type name is generated. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `Enum(..., name=...)`, either in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1534-1580

## sa-16
Answer: Bind the Session to the connection that has the outer transaction open, and set `join_transaction_mode="create_savepoint"`: `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The Session's BEGIN, COMMIT and ROLLBACK then use SAVEPOINTs and leave the outer transaction as it was. At teardown, close the session, roll back the outer transaction, then close the connection.
Sources: orm/session_transaction.rst:636-713

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrames are not mentioned anywhere in the documents.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI filename options only when URI filenames are on, and query arguments the driver doesn't recognise are added to the URI filename only when `uri=true` is set. Options meant for the sqlite3 driver itself can go in `connect_args` instead.
Sources: errors.rst:310-338

## sa-19
Answer: Not with the default pool. If an engine moves to another event loop, call `AsyncEngine.dispose()` before using it there, or you may get "Task ... got Future attached to a different loop". If it must be shared across loops, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: The version check does not happen. Versioning works only during `Session.flush()`, which compares rows held in memory, and the docs say it doesn't apply to multirow UPDATE or DELETE. ORM-enabled UPDATE also skips unit-of-work automation. To intercept these statements with events, the docs point to `SessionEvents.do_orm_execute`. The docs never say outright that `before_update` mapper listeners are skipped; I inferred it from this.
Sources: orm/versioning.rst:12-21, orm/queryguide/dml.rst:1013-1050

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return plain strings, as psycopg2 did. This parameter was added in 2.0.18.
Sources: dialects/postgresql.rst:369-393

## sa-22
Answer: NOT DOCUMENTED. The docs say the wait is set with `create_engine(pool_timeout=...)` and that the pool blocks "for a fixed period of time" before raising the QueuePool error. They give no default number of seconds.
Sources: errors.rst:42-99, core/pooling.rst:33-40

## sa-23
Answer: Only for children in `parent.children` that are **already loaded** in the Session. Each of those gets its own DELETE. If the collection isn't loaded, no SELECT and no child DELETEs are sent, and the database's ON DELETE CASCADE removes those rows. For many-to-many relationships, the ORM still loads the collection and deletes each child from it.
Sources: orm/cascades.rst:428-470, orm/cascades.rst:604-620

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
Sources: core/defaults.rst:784-797

## sa-25
Answer: Yes, on most backends. It uses the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`, which SQL Server doesn't support and SQLite supports from version 3.15. SQLAlchemy doesn't check this in advance, so an unsupported database returns an error right away.
Sources: orm/queryguide/relationships.rst:747-760, orm/queryguide/relationships.rst:836-843
