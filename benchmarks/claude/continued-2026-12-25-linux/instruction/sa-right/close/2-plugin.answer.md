## sa-01
Answer: If the database accepts connections but cannot answer the "ping", pre-ping tries up to three times and then gives up, raising the last database error it received. If the database is not reachable at all, the first connect attempt fails and that connection error is raised normally.
Sources: core/pooling.rst:323-327

## sa-02
Answer: The external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/). A footnote says it "Supports version 1.3.x only at the moment."
Sources: dialects/index.rst:111-113, dialects/index.rst:158, dialects/index.rst:163

## sa-03
Answer: Assign the `null()` SQL construct, e.g. `MyObject(id=1, data=null())` after `from sqlalchemy import null`. It always puts SQL NULL into the INSERT and bypasses client- and server-side defaults. If you want plain `None` to be stored as NULL too, declare the type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. The documents do not mention PgBouncer or transaction-mode poolers. They only describe pooling in general, such as using `NullPool` to turn pooling off and resetting connections when they are returned to the pool.
Sources: core/pooling.rst:189-235, core/pooling.rst:617-623, core/connections.rst:573-614

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available for UPDATE with RETURNING or for executemany, and it is `-1` when the DBAPI cannot determine it.
Sources: tutorial/data_update.rst:291-297, tutorial/data_update.rst:325-334

## sa-06
Answer: The Engine checks the log level only when it gets a new connection from the pool. An already active Connection, or a Session that is in a transaction, will not log SQL until it gets a new connection. For a Session, that happens after the current transaction ends and a new one begins.
Sources: core/engines.rst:544-556

## sa-07
Answer: Up to 63 characters, which is PostgreSQL's identifier limit. A longer generated name is shortened deterministically, ending in a 4-character suffix taken from the md5 hash of the long name (e.g. `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents say that `MutableDict.as_mutable()` makes the ORM detect in-place changes to the dictionary (e.g. `obj.json_value["key"] = "value"`), but they say nothing about changes inside nested dictionaries. The `ext.mutable` API reference is an autodoc directive whose content is not in the corpus.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:3-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`, which applies to every INSERT however it is run. `default_factory` is dataclass-only and takes effect only when the object is constructed, so it works only through the unit of work (`Session.add()` with flush/commit), not with a plain `insert()`. `default` and `insert_default` cannot be used together.
Sources: faq/ormconfiguration.rst:431-445, faq/ormconfiguration.rst:447-474, faq/ormconfiguration.rst:412-418

## sa-10
Answer: `selectinload` puts up to 500 parent primary key values into each SELECT. insertmanyvalues defaults to a batch size of 1000 rows per INSERT for most backends. A per-dialect maximum number of parameters can lower that for a given statement: up to 32700, or 999 on SQLite before 3.32.0. You can change it with `insertmanyvalues_page_size` on the engine, per execution or per statement.
Sources: orm/queryguide/relationships.rst:830-834, core/connections.rst:2376-2416

## sa-11
Answer: By default (`cascade_scalar_deletes` not set), the association object stays in place. With `cascade_scalar_deletes=True`, setting the proxy to `None` also removes it (`a.b = None` gives `a.ab is None`). Collection-based proxies always remove the association object; whether its row is deleted depends on the relationship cascade.
Sources: orm/extensions/associationproxy.rst:623-682

## sa-12
Answer: It can stay. In 2.x the `future` parameter of `create_engine()` and `Session` remains available for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table is a directive that was not rendered into the corpus. The text only says that insertmanyvalues works with "all supported SQL Server versions" and that the SQL Server dialect is built in.
Sources: dialects/index.rst:27-33, core/connections.rst:1901-1914, dialects/mssql.rst:3-6

## sa-14
Answer: "Bulk UPDATE by primary key", meaning an `update()` passed to `Session.execute()` together with a list of parameter dictionaries. It runs through DBAPI executemany, which usually cannot return rows, so RETURNING is not available.
Sources: orm/queryguide/dml.rst:798-822

## sa-15
Answer: `VARCHAR`. For an Enum built from `typing.Literal`, `native_enum` defaults to `False` and no type name is generated. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `Enum(..., name=...)` in the `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1545-1580

## sa-16
Answer: Begin a transaction (and optionally a SAVEPOINT) on the connection, then create the Session with that connection as the bind and `join_transaction_mode="create_savepoint"`: `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK and leaves the outer transaction as it was, so you can roll it back afterwards. Since 2.0, no event handlers are needed to reset the nested transaction.
Sources: orm/session_transaction.rst:636-658, orm/session_transaction.rst:678-691

## sa-17
Answer: NOT DOCUMENTED. Neither pandas nor DataFrames appear anywhere in the documents.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. Without it, the database name is treated as an ordinary filename and options like `mode` have no effect. Options meant for the `sqlite3` driver itself can be passed with `connect_args` instead.
Sources: errors.rst:310-338

## sa-19
Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If an engine moves to another loop, call `AsyncEngine.dispose()` before reusing it; otherwise you can get a "Future attached to a different loop" RuntimeError. If it really must be shared, turn off pooling with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: No to both. Version checking works only in the flush process, which compares in-memory rows. It does not apply to multi-row UPDATE/DELETE statements, which do not see the affected rows' contents. Mapper `before_update` events also run only during flush, not for ORM-enabled UPDATE/DELETE statements. To intercept those, use `SessionEvents.do_orm_execute`.
Sources: orm/versioning.rst:3-20, orm/session_events.rst:350-363, orm/queryguide/dml.rst:1048-1049

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine()`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, as psycopg2 did. Setting it to `True` instead raises `NotImplementedError` on backends that don't fully support returning ipaddress objects.
Sources: dialects/postgresql.rst:355-393

## sa-22
Answer: NOT DOCUMENTED. The documents say the wait for a free connection is set with `create_engine(pool_timeout=...)`, and that the pool blocks "for a fixed period of time" before raising the QueuePool timeout error, but they never give the default number of seconds.
Sources: errors.rst:81-93, core/pooling.rst:24-40

## sa-23
Answer: Only for the children that are currently loaded in the parent's `children` collection; the ORM sends a DELETE for each of them. If the collection is not loaded, the ORM sends no DELETE for children and no SELECT for them (because of `passive_deletes=True`). It deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
Sources: orm/cascades.rst:436-469

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, but only on databases that support "tuple IN" (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server does not support it, and SQLite needs at least version 3.15. SQLAlchemy does not check beforehand, so on an unsupported database the query fails with an error right away.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:835-845, orm/queryguide/relationships.rst:973-980
