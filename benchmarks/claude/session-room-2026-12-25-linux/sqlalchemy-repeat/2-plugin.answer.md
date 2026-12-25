## sa-01
Answer: If the database accepts connections but does not answer the ping, pre_ping tries up to three times before it gives up and raises the last database error it got. If the database is completely unavailable, the first connect fails and that error is raised normally, with no retries.
Sources: core/pooling.rst:324-328

## sa-02
Answer: The external dialect `nzalchemy` ("IBM Netezza Performance Server"). Its footnote says it "Supports version 1.3.x only at the moment", so the docs list no Netezza dialect that works with 2.1.
Sources: dialects/index.rst:113, dialects/index.rst:158, dialects/index.rst:163

## sa-03
Answer: Assign the `null()` SQL construct, for example `MyObject(id=1, data=null())` with `from sqlalchemy import null`. It puts NULL directly into the INSERT and skips both client-side and server-side defaults. To make a plain `None` store NULL for every object, declare the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer or transaction-mode poolers; they only describe general pool settings such as reset-on-return and NullPool.
Sources: core/pooling.rst:130-205; search for "pgbouncer" found no match

## sa-05
Answer: Yes. rowcount is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available for statements that use RETURNING or executemany (this depends on the DBAPI), and it is -1 when the DBAPI cannot determine it.
Sources: tutorial/data_update.rst:323-334

## sa-06
Answer: The Engine checks the logging level only when it gets a new connection from the pool. A Session that is already in a transaction therefore logs nothing new until that transaction ends and a new one begins with a new connection.
Sources: core/engines.rst:544-556

## sa-07
Answer: Up to 63 characters, which is PostgreSQL's identifier limit. A longer name is truncated deterministically and ends with a 4-character suffix taken from the md5 hash of the long name (for example `..._a79e`), so the same name comes out every time.
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents only say that `MutableDict.as_mutable()` makes in-place changes to a dictionary-style JSON value detectable (`obj.json_value["key"] = ...`); they say nothing about changes inside nested dictionaries.
Sources: core/custom_types.rst:307-335; orm/extensions/mutable.rst:8-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it has no effect on a plain `insert()`. `insert_default` applies to INSERT statements however they are run. With dataclasses you may use `default` or `insert_default`, but not both.
Sources: faq/ormconfiguration.rst:420-445, faq/ormconfiguration.rst:447-474

## sa-10
Answer: selectinload puts up to 500 parent primary key values into one SELECT. insertmanyvalues defaults to 1000 rows per INSERT on most backends. That batch can shrink further because of a per-dialect limit on bound parameters, which is at most 32700 (999 on SQLite older than 3.32.0). You can change the INSERT batch size with `insertmanyvalues_page_size` on the engine or as an execution option.
Sources: orm/queryguide/relationships.rst:830-834; core/connections.rst:2376-2393

## sa-11
Answer: By default the association object stays in place. It is removed (`a.ab` becomes None) only if the proxy is created with `cascade_scalar_deletes=True`. This differs from collection-based proxies, where the association object is always removed.
Sources: orm/extensions/associationproxy.rst:623-682

## sa-12
Answer: It can stay. In 2.x the `future` parameter of `create_engine` and `Session` remains for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table in dialects/index.rst is a directive whose contents were not extracted; elsewhere the documents only say "all supported SQL Server versions" without naming a minimum.
Sources: dialects/index.rst:27-55; core/connections.rst:1902-1903

## sa-14
Answer: "Bulk UPDATE by primary key", meaning `update(Model)` passed to `Session.execute()` together with a list of parameter dictionaries. It uses DBAPI executemany, which normally does not return rows.
Sources: orm/queryguide/dml.rst:776-812

## sa-15
Answer: A non-native `Enum`, which is created as `VARCHAR`. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated, so no `CREATE TYPE` is emitted. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `sqlalchemy.Enum(..., name=...)` in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1534-1598

## sa-16
Answer:
1. Open a Connection and begin a transaction on it (`self.trans = self.connection.begin()`).
2. Create the Session with `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its own BEGIN, COMMIT and ROLLBACK and leaves the outer transaction as it was.
3. In teardown, close the session and roll back the outer transaction.

Since 2.0 you no longer need event handlers to reset the nested transaction.
Sources: orm/session_transaction.rst:636-713

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrames do not appear anywhere in the documents.
Sources: none

## sa-18
Answer: You also need `uri=true` in the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads such options only when URI filenames are enabled. Without `uri=true`, arguments that the driver does not recognize are not added to the SQLite filename.
Sources: errors.rst:310-331

## sa-19
Answer: Not with the default pool: do not share one AsyncEngine between event loops. If you hand an engine from one loop to another, call `AsyncEngine.dispose()` before using it on the new loop; otherwise you can get "Task … got Future attached to a different loop". If one engine really must be shared across loops, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: Neither happens. The version counter works only in the flush process and does not apply to multi-row UPDATE or DELETE statements. Mapper events such as before_update also fire only during flush, not for ORM-enabled UPDATE or DELETE. To intercept those statements, use `SessionEvents.do_orm_execute`.
Sources: orm/versioning.rst:14-20; orm/session_events.rst:350-363; orm/queryguide/dml.rst:1013-1049

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, as psycopg2 does.
Sources: dialects/postgresql.rst:369-391

## sa-22
Answer: NOT DOCUMENTED. The documents say the wait time is set with `pool_timeout` and that the pool blocks "for a fixed period of time" before raising the QueuePool limit error, but they give no default number of seconds.
Sources: errors.rst:81-93; core/pooling.rst:33-40

## sa-23
Answer: Only for children that are already loaded in `parent.children`. At flush time the ORM sends a DELETE for each of them. If the collection is not loaded, the ORM sends no DELETE for children and does not SELECT them either, because of passive_deletes; the database's ON DELETE CASCADE removes those rows.
Sources: orm/cascades.rst:437-455

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, but only on backends that support tuple IN, such as `WHERE (a, b) IN ((?, ?), ...)`. SQL Server does not support it, and SQLite needs version 3.15 or later. SQLAlchemy does not check this in advance; on a backend without support the database returns an error right away.
Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:836-846, orm/queryguide/relationships.rst:973-980