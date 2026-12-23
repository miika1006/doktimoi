## sa-01
Answer: If the database accepts connections but does not answer the ping, pre-ping tries up to three times. After that it gives up and raises the last database error it received. If the database cannot be reached at all when pre-ping runs, the first connect attempt fails and that connection error is raised as usual.
Sources: core/pooling.rst:323-327

## sa-02
Answer: The external dialects table lists IBM Netezza Performance Server with the package `nzalchemy`. A footnote on that row says it "Supports version 1.3.x only at the moment", so the documents name no Netezza dialect that supports SQLAlchemy 2.1.
Sources: dialects/index.rst:110-115, dialects/index.rst:158, dialects/index.rst:160-168

## sa-03
Answer: Assign the `null()` SQL construct, e.g. `MyObject(id=1, data=null())` after `from sqlalchemy import null`. This puts SQL NULL directly into the INSERT and skips both client-side and server-side defaults. The other option is to declare the type with `String(50).evaluates_none()`; then assigning None is always sent as NULL.
Sources: orm/persistence_techniques.rst:179-205, orm/persistence_techniques.rst:214-229

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer or transaction-mode poolers; they only cover disabling SQLAlchemy's own pooling with `poolclass=NullPool` in general terms.
Sources: core/pooling.rst:62-76, core/pooling.rst:192-198

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. It may not be available with RETURNING or executemany, depending on the DBAPI, and it is `-1` when the DBAPI cannot determine it.
Sources: tutorial/data_update.rst:325-334

## sa-06
Answer: The Engine checks the logging level only when it gets a new connection from the pool. A Session that is already in a transaction therefore starts logging only after that transaction ends and a new one begins with a new Connection.
Sources: core/engines.rst:546-558

## sa-07
Answer: PostgreSQL's limit is 63 characters. Generated names longer than 63 characters are truncated deterministically, using a 4-character suffix based on the md5 hash of the long name.
Sources: core/constraints.rst:558-584

## sa-08
Answer: NOT DOCUMENTED. The documents only show `MutableDict.as_mutable(...)` adding mutability to a dictionary-based JSON type and list the API classes; the autodoc content that might discuss nested changes is not included.
Sources: core/custom_types.rst:319-335, orm/extensions/mutable.rst:1-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It has no effect on a plain `insert()` and only helps with unit-of-work inserts (`Session.add()` plus flush/commit). `insert_default` applies to INSERT statements however they are run; the object itself shows None for the attribute until it is inserted.
Sources: faq/ormconfiguration.rst:420-446, faq/ormconfiguration.rst:447-473

## sa-10
Answer: selectinload sends up to 500 parent primary key values per SELECT, in an IN expression. insertmanyvalues defaults to 1000 rows per INSERT for most backends. That batch can be smaller because of each dialect's maximum number of bound parameters: at most 32700, or 999 on SQLite older than 3.32.0. You can change it with `insertmanyvalues_page_size` on the engine or per statement/execution.
Sources: orm/queryguide/relationships.rst:830-834, core/connections.rst:2375-2397

## sa-11
Answer: By default the association object (e.g. `a.ab`) stays in place. It is removed only if `cascade_scalar_deletes=True` is set on the proxy; then `a.b = None` also sets `a.ab` to None. Collection-based proxies behave differently: they always remove the association object, and whether the row is deleted depends on the relationship's cascade setting.
Sources: orm/extensions/associationproxy.rst:653-682

## sa-12
Answer: It can stay. In 2.0, the `future` parameter on `create_engine()` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. dialects/index.rst points to a table of supported database versions, but the table's contents are not in the extracted text, and the SQL Server pages give no minimum version.
Sources: dialects/index.rst:27-55, dialects/mssql.rst:3-13

## sa-14
Answer: ORM bulk UPDATE by primary key, where a list of parameter dictionaries is passed. It uses DBAPI executemany, which usually returns no result rows, so RETURNING is not available.
Sources: orm/queryguide/dml.rst:808-811

## sa-15
Answer: VARCHAR. A `typing.Literal` mapped through an implicitly generated Enum defaults to `native_enum=False`, so no name is generated and VARCHAR is used. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `Enum(..., name="...")`, either in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1540-1580

## sa-16
Answer: Begin the outer transaction on the connection (`connection.begin()`). Then bind the Session to that connection with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then works inside a SAVEPOINT, so its commit and rollback calls leave the outer transaction alone, and the test teardown can roll that transaction back.
Sources: orm/session_transaction.rst:651-691

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrames are not mentioned anywhere; the documents only describe running `select()` with `Session.execute()` or `Session.scalars()` to get `Result` objects.
Sources: orm/session_basics.rst:221-235

## sa-18
Answer: Add `uri=true` to the URL. SQLite reads URI options such as `mode=ro` only when URI filenames are enabled, which for the sqlite3 driver needs `uri=true`. Without it, the database name is treated as an ordinary filename and the leftover query arguments have no effect.
Sources: errors.rst:307-324

## sa-19
Answer: Not with the default pool. If one engine must be shared across event loops, configure it with `poolclass=NullPool` so no connection is used more than once. If an engine is moved from one loop to another, call `AsyncEngine.dispose()` before using it on the new loop; otherwise you can get a RuntimeError like "Future attached to a different loop".
Sources: orm/extensions/asyncio.rst:973-992

## sa-20
Answer: Partly documented. Your `before_update` listeners do not run: mapper-level flush events (before/after insert, update and delete) apply only to the Session flush, not to ORM-level UPDATE/DELETE statements. To intercept those, use `SessionEvents.do_orm_execute`. For `version_id_col`, the documents only say the version counter is updated and checked within the unit-of-work flush. They do not say outright whether an ORM `update()` statement checks it.
Sources: orm/session_events.rst:350-363, orm/declarative_config.rst:199-203

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine()`. psycopg and asyncpg return `ipaddress` objects by default; this setting makes them return strings.
Sources: dialects/postgresql.rst:369-391

## sa-22
Answer: NOT DOCUMENTED. The documents say this wait is set with `create_engine(pool_timeout=...)` and that the pool blocks for a fixed time before raising the QueuePool timeout error, but they never give the default number of seconds.
Sources: errors.rst:81-93, core/pooling.rst:24-36

## sa-23
Answer: The only matching passage is the many-to-many example. At flush, if `Parent.children` is not loaded, the ORM first runs a SELECT to load those Child objects. It then deletes the matching rows in the association table. Finally it sends its own DELETE for each Child object loaded from `Parent.children`. Because of `passive_deletes=True`, it skips the SELECTs of each child's `Child.parents` collection.
Sources: orm/cascades.rst:600-623

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, except on backends without "tuple IN" support. That currently means SQL Server and very old SQLite versions; all other included backends support it. For collections with composite primary keys on SQL Server, `subqueryload` may still be useful.
Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:973-980, orm/queryguide/relationships.rst:861-864