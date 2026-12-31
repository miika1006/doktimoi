I answered all 25 questions from the docs. Six are not documented: sa-04, sa-08, sa-13, sa-17 and sa-22 have no answer in the corpus, and sa-02 names a package the docs say only supports SQLAlchemy 1.3.x.

## sa-01
Answer: It tries up to three times. This only applies when the database accepts connections but cannot respond to the ping. After the third failure you get the last database error it received. If the database is not reachable at all, the first connect fails and that error is raised normally.
Sources: core/pooling.rst:313-328

## sa-02
Answer: The docs list the external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/) for IBM Netezza Performance Server. Its footnote says it "supports version 1.3.x only at the moment", so the docs do not name any package that supports SQLAlchemy 2.1.
Sources: dialects/index.rst:111-113, dialects/index.rst:158, dialects/index.rst:163

## sa-03
Answer: Assign the `null()` SQL construct, for example `obj = MyObject(id=1, data=null())` after `from sqlalchemy import null`. The ORM puts NULL straight into the INSERT and bypasses both client-side and server-side defaults. If you want plain `None` to mean NULL as well, declare the column's type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. The docs never mention PgBouncer or transaction-mode poolers. They only cover general pool tuning (`pool_size`, `max_overflow`, `pool_recycle`, `pool_timeout`) and turning pooling off with `NullPool`, in other contexts.
Sources: core/pooling.rst:24-60, core/pooling.rst:617-623

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available for UPDATEs that use RETURNING or executemany (this depends on the DBAPI), and it is -1 when the DBAPI cannot determine it.
Sources: tutorial/data_update.rst:288-297, tutorial/data_update.rst:325-334

## sa-06
Answer: The Engine checks the logging level only when it gets a new connection from the pool. A Session that is already in a transaction keeps its connection, so it starts logging SQL only after that transaction ends and a new one begins.
Sources: core/engines.rst:540-557

## sa-07
Answer: 63 characters, which is PostgreSQL's identifier limit. Longer generated names are truncated deterministically and get a 4-character suffix taken from the md5 hash of the long name (e.g. `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The docs say only that `MutableDict.as_mutable()` adds mutation tracking for in-place changes to a dictionary-style JSON value. Without it, `obj.json_value["key"] = "value"` is not detected. Nothing says whether changes inside nested dictionaries are detected.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:3-32

## sa-09
Answer: Use `mapped_column(insert_default=...)` with a callable. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It does not apply to a plain `insert()`, only to unit-of-work inserts via `Session.add()` and flush/commit. `insert_default` applies to every INSERT however it is run, but the object will show `None` for the attribute until then. You cannot use `insert_default` together with `default`.
Sources: faq/ormconfiguration.rst:412-446

## sa-10
Answer: selectinload puts up to 500 parent primary key values into one SELECT. insertmanyvalues puts up to 1000 rows into one INSERT on most backends. That batch can shrink further because of each dialect's maximum number of bound parameters (at most 32700; 999 on SQLite before 3.32.0). You can change it with `insertmanyvalues_page_size` on the engine, the execution, or the statement.
Sources: orm/queryguide/relationships.rst:827-832, core/connections.rst:2378-2416

## sa-11
Answer: By default (`cascade_scalar_deletes` not set) the association object stays in place. With `cascade_scalar_deletes=True`, setting the proxy to None also removes it (`a.b = None` makes `a.ab is None`). Collection-based proxies behave differently: there the intermediary object is always removed.
Sources: orm/extensions/associationproxy.rst:660-678

## sa-12
Answer: It can stay. In 2.0 the `future` parameter of `create_engine()` and `Session` still exists for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The docs only say that "all supported SQL Server versions" have insertmanyvalues/RETURNING support. They never give a minimum SQL Server version.
Sources: core/connections.rst:1881-1914, dialects/mssql.rst:3-13

## sa-14
Answer: The ORM "bulk UPDATE by primary key": an `update()` passed to `Session.execute()` with a list of parameter dictionaries. It runs through DBAPI executemany, which normally does not return rows. Bulk INSERT, INSERT with values, upserts, and UPDATE/DELETE with custom WHERE criteria all support RETURNING.
Sources: orm/queryguide/dml.rst:34-43, orm/queryguide/dml.rst:808-811

## sa-15
Answer: A non-native `Enum`. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated, so PostgreSQL gets `VARCHAR` (no `CREATE TYPE`). To get a PostgreSQL `CREATE TYPE`, give an explicit `Enum(..., name=...)` in the `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1534-1580

## sa-16
Answer: Open a connection and call `connection.begin()`. Create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its own BEGIN, COMMIT and ROLLBACK and leaves the outer transaction as it was. At teardown, close the session, roll back the outer transaction and close the connection. Since 2.0 no event handlers are needed to reset the nested transaction.
Sources: orm/session_transaction.rst:636-713

## sa-17
Answer: NOT DOCUMENTED. The docs do not mention pandas or DataFrames.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI filename options only when URI filenames are enabled. Without `uri=true`, query arguments the driver does not recognize are ignored, with a warning. Options meant for the `sqlite3` driver itself can go in `connect_args` instead.
Sources: errors.rst:310-338

## sa-19
Answer: Not with the default pool. If an engine moves to another event loop, call `AsyncEngine.dispose()` before using it there, or you may get a "Future attached to a different loop" RuntimeError. If one engine really must be shared across loops, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: Neither. Version checking relies on the in-memory state of objects and only applies to the `Session.flush()` process. It does not apply to multi-row UPDATEs (the docs name `Query.update`). Mapper-level flush events such as `before_update` also run only during flush, not for ORM-level UPDATE/DELETE statements. To intercept those, use `SessionEvents.do_orm_execute`.
Sources: orm/versioning.rst:14-20, orm/session_events.rst:350-363

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine()`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return plain strings, the way psycopg2 does.
Sources: dialects/postgresql.rst:369-391

## sa-22
Answer: NOT DOCUMENTED. The docs say the wait time is set with `create_engine`'s `pool_timeout` parameter, and that the default QueuePool has size five, but they do not give the default number of seconds.
Sources: errors.rst:88-93, core/pooling.rst:24-51

## sa-23
Answer: Only for the children that are **currently loaded** in `parent.children`, with one DELETE per child. If the collection is not loaded, the ORM emits no DELETE (and with `passive_deletes` it does not SELECT them either). It deletes the parent row and lets the database's ON DELETE CASCADE remove the remaining children.
Sources: orm/cascades.rst:428-456, orm/cascades.rst:521-527

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, as long as the database supports tuple IN: it uses `WHERE (a, b) IN ((?, ?), ...)`. This does not work on SQL Server, and SQLite needs at least version 3.15. SQLAlchemy does not check this ahead of time, so an unsupported database returns an error immediately.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:834-844, orm/queryguide/relationships.rst:973-980
