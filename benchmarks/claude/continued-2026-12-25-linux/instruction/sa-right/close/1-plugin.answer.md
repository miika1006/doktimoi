I found answers for 20 of the 25 questions. Five are not covered by the documents: sa-04 (PgBouncer), sa-08 (nested MutableDict changes), sa-13 (minimum SQL Server version), sa-17 (pandas) and sa-22 (default `pool_timeout`).

## sa-01
Answer: If the database accepts connections but cannot answer the "ping", pre_ping tries up to three times. After that it gives up and raises the last database error it received. If the database can't be reached at all, the first connect fails and that connect error is raised normally, without retries.
Sources: core/pooling.rst:323-327

## sa-02
Answer: The external dialect listed for IBM Netezza Performance Server is `nzalchemy` (https://pypi.org/project/nzalchemy/). A footnote says it "Supports version 1.3.x only at the moment", so the documents name no Netezza dialect that works with SQLAlchemy 2.1.
Sources: dialects/index.rst:111-113, dialects/index.rst:144-166

## sa-03
Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`, e.g. `MyObject(id=1, data=null())`). The INSERT then contains SQL NULL directly and skips both client-side and server-side defaults. Alternatively, if you want plain `None` to be stored as NULL, declare the column type with `.evaluates_none()` (e.g. `String(50).evaluates_none()`).
Sources: orm/persistence_techniques.rst:150-224

## sa-04
Answer: NOT DOCUMENTED. PgBouncer is not mentioned anywhere; the documents only describe disabling pooling with `poolclass=NullPool` in general, such as for multiprocessing.
Sources: core/pooling.rst:62-76, core/pooling.rst:617-623, core/connections.rst:573-614

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually modified. Caveats: it may not be available for UPDATE with RETURNING or for executemany (this depends on the DBAPI), and it is `-1` when the DBAPI cannot determine it.
Sources: tutorial/data_update.rst:323-346

## sa-06
Answer: The Engine checks the log level only when a new connection is taken from the pool. A Session that is in a transaction will therefore not log SQL until its current transaction ends and a new one begins with a new connection.
Sources: core/engines.rst:544-556

## sa-07
Answer: PostgreSQL's identifier limit is 63 characters. Generated names longer than that are shortened deterministically to fit, ending in a 4-character suffix taken from the md5 hash of the long name (e.g. `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents only say that without mutation tracking in-place changes are not detected, and that `MutableDict.as_mutable(...)` adds tracking for a dictionary-shaped JSON structure; they don't say whether changes inside nested dictionaries are detected. The `mutable` extension page contains only autodoc directives.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:1-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it has no effect on a plain `insert()`. `insert_default` applies to INSERT statements however they are run. Note that `default` and `insert_default` cannot be used together.
Sources: faq/ormconfiguration.rst:412-442, faq/ormconfiguration.rst:447-474

## sa-10
Answer: selectinload puts up to 500 parent primary key values into one SELECT. The insertmanyvalues batch size defaults to 1000 rows per INSERT for most backends. That can be lowered further by a per-dialect limit on the number of parameters (at most 32700; 999 for SQLite before 3.32.0). You can change the batch size with `insertmanyvalues_page_size`, either engine-wide or per statement/execution.
Sources: orm/queryguide/relationships.rst:828-832, core/connections.rst:2376-2416

## sa-11
Answer: By default the association object stays in place. Only when the proxy has `cascade_scalar_deletes=True` does setting it to None remove the association object as well (`a.ab` becomes None). Collection-based proxies behave differently: there the intermediary object is always removed, and whether its row is deleted depends on the relationship cascade.
Sources: orm/extensions/associationproxy.rst:623-682

## sa-12
Answer: It can stay. In 2.0 the `future` parameter of `create_engine` and `Session` remains for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table comes from a `dialect-table` directive whose contents are not in the source. Elsewhere the documents only say "all supported SQL Server versions" for insertmanyvalues, without giving a minimum.
Sources: dialects/index.rst:27-60, core/connections.rst:1901-1914, dialects/mssql.rst:3-182

## sa-14
Answer: The "bulk UPDATE by primary key" (an `update()` with a list of parameter dictionaries). It cannot use RETURNING because it relies on DBAPI executemany, which usually does not return rows. Bulk INSERT and UPDATE/DELETE with WHERE criteria do support RETURNING.
Sources: orm/queryguide/dml.rst:808-811, orm/queryguide/dml.rst:41-42

## sa-15
Answer: An `Enum` linked to a `typing.Literal` defaults to `native_enum=False`, so no type name is generated and the column is `VARCHAR`. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `Enum(..., name=...)` in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1534-1580

## sa-16
Answer: Bind the Session to the connection with `join_transaction_mode="create_savepoint"`, e.g. `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK and leaves the outer transaction as it was. In teardown, close the session, roll back the outer transaction, then close the connection.
Sources: orm/session_transaction.rst:636-713

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrame are not mentioned; the documents only describe the general ways to read results, such as rows, `Result.mappings()` and `scalars()`.
Sources: tutorial/dbapi_transactions.rst:274-292, tutorial/data_select.rst:12-27

## sa-18
Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. Without it the database name is treated as an ordinary filename and options like `mode` have no effect. Options meant for the `sqlite3` driver itself can be passed with `connect_args` instead.
Sources: errors.rst:310-333

## sa-19
Answer: Not with the default pool. Don't share one AsyncEngine between different event loops. If an engine moves to another loop, call `AsyncEngine.dispose()` before reusing it, or you may get a "Future attached to a different loop" RuntimeError. If it must be shared, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: No to both. The version counter only works in the flush process, not for multi-row UPDATE/DELETE statements. The documents say this explicitly for `Query.update()`/`Query.delete()`; applying it to `update()` passed to `session.execute()` is my inference, since the ORM-enabled UPDATE skips the unit of work. `MapperEvents.before_update` also fires only during flush, not for ORM-level UPDATE statements. To intercept those, use `SessionEvents.do_orm_execute`.
Sources: orm/versioning.rst:14-20, orm/session_events.rst:350-363, orm/queryguide/dml.rst:1013-1052

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return only strings, as psycopg2 does. This was added in 2.0.18.
Sources: dialects/postgresql.rst:369-393

## sa-22
Answer: NOT DOCUMENTED. The documents only say that the wait time for a free connection is set with `create_engine(pool_timeout=...)` and that the pool blocks for a fixed period before raising the QueuePool timeout error; they don't give the default number of seconds.
Sources: errors.rst:81-93, core/pooling.rst:24-40

## sa-23
Answer: Only for the children that are currently loaded in the `parent.children` collection; the ORM sends a DELETE for each of them. If the collection isn't loaded, the ORM sends no child DELETEs and no SELECT. It deletes the parent row, and the database's ON DELETE CASCADE removes the remaining children.
Sources: orm/cascades.rst:414-455

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
Sources: core/defaults.rst:784-804

## sa-25
Answer: Yes, but only on databases that support the tuple form of IN (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server does not support it, and SQLite needs at least version 3.15. SQLAlchemy doesn't check ahead of time; an unsupported database returns an error immediately.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:834-846, orm/queryguide/relationships.rst:973-980
