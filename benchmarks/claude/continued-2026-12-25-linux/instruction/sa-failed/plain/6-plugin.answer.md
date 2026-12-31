## sa-01
Answer: If the database accepts connections but does not answer the ping, pre_ping tries up to three times, then gives up and raises the last database error it received. If the database cannot be reached at all, the first connect attempt fails and that connection error is raised as usual.
Sources: core/pooling.rst:293-327

## sa-02
Answer: Use the external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/) for IBM Netezza Performance Server. A footnote says it currently supports only SQLAlchemy 1.3.x, so the documents do not show it working with 2.1.
Sources: dialects/index.rst:111-113, dialects/index.rst:155-166

## sa-03
Answer: Assign the SQL construct `null()` instead of `None`. `null()` always puts SQL NULL directly into the INSERT. Plain `None` is left out of the INSERT, so the server default is stored. If you want `None` itself to be stored as NULL, mark the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:179-231

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer or transaction-mode poolers. They only describe turning off SQLAlchemy's own pooling with `poolclass=NullPool` in general terms.
Sources: core/pooling.rst:24-76, core/connections.rst:564-614

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Some exceptions apply: it may be unavailable with RETURNING or executemany (this depends on the driver), it is -1 when the driver cannot work it out, and some third-party drivers do not support it at all (see `supports_sane_rowcount`).
Sources: tutorial/data_update.rst:325-351

## sa-06
Answer: The Engine checks the log level only when a new connection is taken from the pool. A Session that is in a transaction therefore starts logging SQL only after its current transaction ends and a new one begins.
Sources: core/engines.rst:540-556

## sa-07
Answer: Up to 63 characters, which is PostgreSQL's identifier limit. A longer generated name is shortened deterministically and ends with a 4-character suffix taken from the md5 hash of the full name, for example `..._a79e`.
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents only say that `MutableDict.as_mutable()` lets the ORM detect in-place changes such as `obj.json_value["key"] = "value"`. The MutableDict API reference is an autodoc directive whose text is not included, so nothing is said about changes inside nested dictionaries.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:3-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it works only with unit-of-work inserts (`Session.add()` plus flush/commit) and not with a plain `insert()`. `insert_default` applies to INSERT statements however they are run. It cannot be combined with `default`.
Sources: faq/ormconfiguration.rst:412-474

## sa-10
Answer: selectinload sends up to 500 parent primary key values per SELECT. insertmanyvalues defaults to 1000 rows per INSERT on most backends. A per-dialect limit on bound parameters can lower that: at most 32700, or 999 on SQLite older than 3.32.0. You can change the batch size engine-wide with `create_engine(insertmanyvalues_page_size=...)` or per statement with the execution option of the same name.
Sources: orm/queryguide/relationships.rst:826-831, core/connections.rst:2352-2416

## sa-11
Answer: By default the association object stays in place: `a.ab` is still there. It is removed (`a.ab` becomes None) only if the proxy was created with `cascade_scalar_deletes=True`. Collection-based proxies are different: they always remove the association object.
Sources: orm/extensions/associationproxy.rst:623-682

## sa-12
Answer: It can stay. In 2.0 the `future` parameter on `create_engine` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The table of supported database versions comes from a `dialect-table` directive whose contents are not in the source text. The documents only say "all supported SQL Server versions" in the insertmanyvalues section.
Sources: dialects/index.rst:27-55, core/connections.rst:1898-1914, dialects/mssql.rst:3-20

## sa-14
Answer: The "bulk UPDATE by primary key" form, where an `update()` is passed to `Session.execute()` with a list of parameter dictionaries. It uses DBAPI executemany, which normally does not return rows, so RETURNING is not available.
Sources: orm/queryguide/dml.rst:798-822

## sa-15
Answer: A non-native `Enum`, which means `VARCHAR`. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated. To get a PostgreSQL `CREATE TYPE`, give an explicit `Enum(..., name=...)` in the `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1534-1580

## sa-16
Answer: Bind the Session to the connection and pass `join_transaction_mode="create_savepoint"`: `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session's begin, commit and rollback then use SAVEPOINTs, so the outer transaction is left as it was. In teardown, close the session, roll back the outer transaction, then close the connection. Since 2.0, no extra event handlers are needed.
Sources: orm/session_transaction.rst:636-713

## sa-17
Answer: NOT DOCUMENTED. The documents never mention pandas or DataFrames.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads such options only when URI filenames are enabled. Without `uri=true`, arguments the `sqlite3` driver does not recognise are not added to the URI filename and are ignored, with a warning. Arguments meant for the driver itself can be passed with `connect_args` instead.
Sources: errors.rst:310-338

## sa-19
Answer: Not with the default pool. An AsyncEngine should not be shared between event loops. If you move one to a new loop, call `AsyncEngine.dispose()` first, or you may get "attached to a different loop" errors. If several loops must share one engine, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: No to both. The version counter is checked only during `Session.flush()` of in-memory objects, not for multi-row UPDATE or DELETE statements. ORM-enabled UPDATE and DELETE bypass the unit of work. To intercept them, use `SessionEvents.do_orm_execute`. That per-object listeners such as `before_update` do not run is my inference from this; the documents do not say it in so many words.
Sources: orm/versioning.rst:12-21, orm/queryguide/dml.rst:1013-1049

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, as psycopg2 did. The parameter was added in 2.0.18.
Sources: dialects/postgresql.rst:369-393

## sa-22
Answer: NOT DOCUMENTED. The documents only say that the wait time is set with `create_engine(pool_timeout=...)`, and that the default QueuePool has size 5 and blocks for a fixed time before raising the "QueuePool limit ... timed out" error. No default number of seconds is given.
Sources: core/pooling.rst:24-51, errors.rst:42-93

## sa-23
Answer: Only for children that are already loaded in the parent's collection. The ORM sends a DELETE for each of those. If the collection is not loaded, it sends no DELETE and no SELECT, and the database's ON DELETE CASCADE removes the child rows. The many-to-many case is different: the ORM still loads `Parent.children` and sends a DELETE for each child.
Sources: orm/cascades.rst:428-458, orm/cascades.rst:604-620

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, on most backends. With a composite primary key, selectinload uses the tuple form of IN: `WHERE (a, b) IN ((?, ?), ...)`. That syntax is not supported on SQL Server or very old SQLite versions, so selectinload is not usable there with composite keys.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:835-839, orm/queryguide/relationships.rst:973-980
