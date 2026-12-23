I've gathered the evidence for all 25 questions. Seven come out NOT DOCUMENTED (sa-04, 08, 13, 17, 20, 22), and sa-20 is only partly answered.

## sa-01
Answer: If the database accepts connections but can't answer the "ping", pre_ping tries up to three times. After that it gives up and raises the last database error it got. If the database can't be reached at all when pre ping runs, the first connect attempt fails and that error is raised normally.
Sources: core/pooling.rst:312-328

## sa-02
Answer: The external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/), listed for IBM Netezza Performance Server. A footnote says it only supports SQLAlchemy 1.3.x at the moment, so the documents don't list any dialect that supports 2.1.
Sources: dialects/index.rst:110-115, dialects/index.rst:158, dialects/index.rst:160-168

## sa-03
Answer: Assign the `null()` SQL construct, for example `MyObject(id=1, data=null())` after `from sqlalchemy import null`. The INSERT then contains SQL NULL directly and skips both client-side and server-side defaults. The other option is to declare the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`. Plain `None` is then also stored as NULL.
Sources: orm/persistence_techniques.rst:169-229

## sa-04
Answer: NOT DOCUMENTED. The documents don't mention PgBouncer or external poolers in transaction mode. The only related advice is to use NullPool when an engine must not reuse connections, which is given for async engines shared across event loops.
Sources: orm/extensions/asyncio.rst:973-999, core/pooling.rst:24-36

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. It may not be available for UPDATE with RETURNING or for executemany calls, and it is -1 when the DBAPI doesn't report it.
Sources: tutorial/data_update.rst:325-334

## sa-06
Answer: The Engine checks the log level only when it gets a new connection from the pool. A Connection that is already open, or a Session in an active transaction, keeps its old logging. For a Session the new setting applies after the current transaction ends and a new one begins.
Sources: core/engines.rst:546-556

## sa-07
Answer: PostgreSQL allows 63 characters. A generated name longer than that is shortened deterministically, ending in a 4-character suffix built from the md5 hash of the long name.
Sources: core/constraints.rst:558-584

## sa-08
Answer: NOT DOCUMENTED. The documents say that in-place changes on a plain JSON type aren't detected and that MutableDict.as_mutable() adds change tracking. The text about nested changes lives in the API docstrings, which aren't in the corpus.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:3-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only option that runs only when the object is constructed, so a plain `insert()` doesn't use it. `insert_default` applies to every INSERT, however it is run.
Sources: faq/ormconfiguration.rst:431-473

## sa-10
Answer: selectinload puts up to 500 parent primary key values into each SELECT. insertmanyvalues uses a batch size of 1000 for most backends. A per-dialect limit on bound parameters can lower that for a given statement: the largest limit is 32700, and SQLite older than 3.32.0 uses 999. You can change the batch size with `insertmanyvalues_page_size`.
Sources: orm/queryguide/relationships.rst:830-834, core/connections.rst:2353-2397

## sa-11
Answer: By default it stays in place, so `a.ab` remains. It is removed only if the proxy has `cascade_scalar_deletes=True`, in which case `a.b = None` also sets `a.ab` to None. Collection-based proxies behave differently: they always remove the association object in between.
Sources: orm/extensions/associationproxy.rst:660-678

## sa-12
Answer: It can stay. In 2.x the `future` parameter of create_engine and Session is still accepted for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The table of supported versions is produced by a `dialect-table` directive that isn't expanded in the corpus. The text only says things like "all supported SQL Server versions".
Sources: dialects/index.rst:20-33, core/connections.rst:1901-1914

## sa-14
Answer: The ORM "bulk UPDATE by primary key", meaning `update()` run with a list of parameter dictionaries. It uses DBAPI executemany, which usually doesn't return rows, so RETURNING isn't available.
Sources: orm/queryguide/dml.rst:808-811

## sa-15
Answer: A non-native `Enum`. For `Literal`, `native_enum` defaults to False, so no type name is generated and the column is VARCHAR; there is no CREATE TYPE. A Python `enum.Enum` would get a native PostgreSQL ENUM type instead.
Sources: orm/declarative_tables.rst:1534-1557

## sa-16
Answer: Open a Connection, call `connection.begin()`, and create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, and the outer transaction is left as it was, so you can roll it back at the end.
Sources: orm/session_transaction.rst:651-691

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrame don't appear anywhere in the documents.
Sources: none

## sa-18
Answer: SQLite reads options in the file name only when URI filenames are turned on. With the `sqlite3` driver that means passing `uri=true` to its `connect()` function. Otherwise the pysqlite driver warns that the query string arguments aren't accepted and are ignored.
Sources: errors.rst:307-338

## sa-19
Answer: Not with the default pool. If you move an AsyncEngine to another loop, call `AsyncEngine.dispose()` before using it there; otherwise you may get "got Future attached to a different loop" errors. If several loops must share one engine, create it with `poolclass=NullPool` so no connection is used more than once.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: Partly documented. Mapper flush events such as `before_update` do **not** run for ORM UPDATE/DELETE with WHERE criteria; they apply only to the Session flush. To intercept these statements, use `SessionEvents.do_orm_execute`. The documents only describe the version_id_col check during unit-of-work flushes and say nothing about it for update() with WHERE.
Sources: orm/session_events.rst:350-363, orm/declarative_config.rst:199-203

## sa-21
Answer: Pass `native_inet_types=False` to create_engine. This makes all the PostgreSQL DBAPIs return strings for these network types.
Sources: dialects/postgresql.rst:369-391

## sa-22
Answer: NOT DOCUMENTED. The documents say the wait for a free connection is set with `create_engine.pool_timeout`, but they give no default value.
Sources: errors.rst:88-93, core/pooling.rst:24-36

## sa-23
Answer: Only for children that are **already loaded** in the `parent.children` collection. The ORM sends a DELETE for each of them. Unloaded children aren't selected or deleted by the ORM; the database's ON DELETE CASCADE removes them. For the many-to-many version, the ORM loads `Parent.children` if needed and sends a DELETE for each of those children.
Sources: orm/cascades.rst:436-455, orm/cascades.rst:600-620

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, if the backend supports "tuple IN" syntax, for example `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs at least version 3.15. SQLAlchemy doesn't check this in advance, so an unsupported backend raises an error straight away. On SQL Server, subqueryload can still be used for this case.
Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:836-843, orm/queryguide/relationships.rst:861-864