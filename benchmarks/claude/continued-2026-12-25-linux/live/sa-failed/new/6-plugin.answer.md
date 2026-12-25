## sa-01
Answer: If the database accepts connections but doesn't answer the "ping", pre-ping tries up to three times. After that it gives up and raises the last database error it got. If the database can't be reached at all when pre-ping runs, the first connect attempt fails and that error is raised in the normal way.
Sources: core/pooling.rst:323-327

## sa-02
Answer: Use the external dialect `nzalchemy` ("IBM Netezza Performance Server"). A footnote says it supports only SQLAlchemy 1.3.x at the moment, so it is not listed as working with 2.1.
Sources: dialects/index.rst:112-113, dialects/index.rst:158

## sa-03
Answer: For that one object, assign the SQL construct `null()` (`from sqlalchemy import null`; `obj = MyObject(data=null())`). The ORM puts NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to always store NULL, declare the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:140-230

## sa-04
Answer: NOT DOCUMENTED. The documents don't mention PgBouncer or transaction-mode poolers. They only cover general pool settings, such as turning pooling off with `poolclass=NullPool`.
Sources: core/pooling.rst:62-76; orm/session_transaction.rst:444-477 (searched, no match for "pgbouncer")

## sa-05
Answer: Yes. `rowcount` is the number of rows matched by the WHERE clause, whether or not the row was actually changed. Caveats: it may not be available for UPDATE/DELETE with RETURNING or for executemany (this depends on the DBAPI), and it is `-1` when the DBAPI can't determine it.
Sources: tutorial/data_update.rst:325-335

## sa-06
Answer: The engine checks the log level only when a new connection is taken from the pool. An active Session's transaction therefore won't log SQL until that transaction ends and a new one begins with a new connection.
Sources: core/engines.rst:544-556

## sa-07
Answer: PostgreSQL's identifier limit is 63 characters. Generated names longer than 63 are shortened deterministically, with a 4-character suffix taken from the md5 hash of the long name (for example `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents say the ORM doesn't detect in-place changes unless you use the `sqlalchemy.ext.mutable` extension, for example `MutableDict.as_mutable(JSONEncodedDict)`. The mutable page here contains only API autodoc directives, so nothing is said about nested dictionaries.
Sources: core/custom_types.rst:307-335; orm/extensions/mutable.rst:1-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is dataclass-only and runs only when the object is constructed, so it applies only to unit-of-work inserts (`Session.add` plus flush/commit). `insert_default` applies to every INSERT, however it is run. With dataclasses, you can't use `insert_default` together with `default`, and with `insert_default` the attribute reads `None` on the new object until it is inserted.
Sources: faq/ormconfiguration.rst:420-474

## sa-10
Answer: selectinload puts up to 500 parent primary key values into one SELECT. insertmanyvalues uses a batch size of 1000 for most backends. That batch can be reduced further by each dialect's maximum number of bound parameters (at most 32700; 999 for SQLite older than 3.32.0). You can change it with `create_engine(insertmanyvalues_page_size=...)` or the `insertmanyvalues_page_size` execution option.
Sources: orm/queryguide/relationships.rst:828-832; core/connections.rst:2351-2416

## sa-11
Answer: By default (`cascade_scalar_deletes` not set), the association object, such as `a.ab`, stays in place. With `AssociationProxy.cascade_scalar_deletes` turned on, setting the proxy to `None` removes the association object too. Collection-based proxies behave differently: they always remove the intermediary object.
Sources: orm/extensions/associationproxy.rst:653-682

## sa-12
Answer: It can stay. In 2.x the `future` parameter on `create_engine` (and on `Session`) is kept for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table in `dialects/index.rst` is produced by a `dialect-table` directive that isn't in the indexed text, so no minimum SQL Server version appears. Other pages only say things like "all supported SQL Server versions".
Sources: dialects/index.rst:26-55; core/connections.rst:1903

## sa-14
Answer: "Bulk UPDATE by primary key": an `update(Model)` passed to `Session.execute()` together with a list of parameter dictionaries. It uses DBAPI executemany, which usually can't return result rows, so RETURNING isn't available. Separately, bulk INSERT RETURNING needs a backend that supports RETURNING with executemany, which is every included backend except MySQL.
Sources: orm/queryguide/dml.rst:776-812; orm/queryguide/dml.rst:114-121

## sa-15
Answer: A `typing.Literal` of strings maps automatically to SQLAlchemy's `Enum` type. For a Literal, `native_enum` defaults to `False`, so no name is generated and `VARCHAR` is used, not a PostgreSQL `CREATE TYPE`. To get a native PostgreSQL enum, give an explicit `Enum(..., name=...)` in `type_annotation_map` or in `mapped_column()`. A Literal that doesn't contain only strings raises an error.
Sources: orm/declarative_tables.rst:1483-1510; orm/declarative_tables.rst:1548-1598

## sa-16
Answer: Open a Connection and begin the outer transaction on it. Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session creates SAVEPOINTs to carry out its BEGIN/COMMIT/ROLLBACK, so the outer transaction is left in the state it was handed over in. Roll that transaction back at teardown.
Sources: orm/session_transaction.rst:636-713

## sa-17
Answer: NOT DOCUMENTED. The documents don't mention pandas or DataFrames at all.
Sources: none (searched "pandas", "pandas DataFrame" with no matches)

## sa-18
Answer: You also need `uri=true` in the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. Without it the database name is treated as an ordinary filename and the other arguments have no effect. SQLAlchemy shows a warning about ignored query-string arguments in that case. Arguments meant for the `sqlite3` driver itself can be passed with `connect_args` instead.
Sources: errors.rst:307-338

## sa-19
Answer: With the default pool, no: don't share one AsyncEngine across event loops. If you pass an engine to another loop, call `AsyncEngine.dispose()` before using it there. Otherwise you may get `RuntimeError ... got Future attached to a different loop`. If it really must be shared, turn pooling off with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: No to both. Version checking compares the in-memory row, so it works only in the flush process, not for multi-row UPDATE/DELETE statements. Mapper flush events such as `before_update` apply only to the flush, not to ORM-enabled UPDATE/DELETE. To intercept those statements, use `SessionEvents.do_orm_execute`.
Sources: orm/versioning.rst:14-20; orm/session_events.rst:350-363; orm/queryguide/dml.rst:1013-1052

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return plain strings, as psycopg2 did. This parameter was added in 2.0.18.
Sources: dialects/postgresql.rst:355-393

## sa-22
Answer: NOT DOCUMENTED. The documents say the wait is set with `create_engine(pool_timeout=...)` and that QueuePool blocks "for a fixed period of time" before raising the timeout error, but no default number of seconds is given.
Sources: errors.rst:42-93; core/pooling.rst:24-51

## sa-23
Answer: Only for the children currently loaded in the parent's collection: the ORM sends a DELETE for each of them. If the collection isn't loaded, the ORM doesn't SELECT those children and sends no DELETEs for them. It then deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
Sources: orm/cascades.rst:414-478

## sa-24
Answer: Only `start` and `increment`. SQL Server uses a custom syntax and ignores every other `Identity` option.
Sources: core/defaults.rst:784-804

## sa-25
Answer: Yes, but it needs the "tuple" form of IN, `WHERE (a, b) IN ((?, ?), ...)`. That doesn't work on SQL Server, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance: on a backend without support, the database returns an error straight away.
Sources: orm/queryguide/relationships.rst:744-750; orm/queryguide/relationships.rst:834-844; orm/queryguide/relationships.rst:973-980
