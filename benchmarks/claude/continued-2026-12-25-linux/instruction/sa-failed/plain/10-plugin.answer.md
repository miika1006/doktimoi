## sa-01
Answer: If the database accepts connections but cannot answer the ping, pre_ping tries up to three times and then gives up, raising the last database error it received. If the database cannot be reached at all when pre ping runs, the initial connect fails and that connection error is raised normally, without the retries.
Sources: core/pooling.rst:313-327

## sa-02
Answer: The external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/) covers IBM Netezza Performance Server. A footnote on that entry says it "Supports version 1.3.x only at the moment", so the documents list no Netezza dialect that supports SQLAlchemy 2.1.
Sources: dialects/index.rst:111-113, dialects/index.rst:158, dialects/index.rst:163

## sa-03
Answer: Assign the `null()` SQL construct, e.g. `MyObject(id=1, data=null())` after `from sqlalchemy import null`. The INSERT then contains SQL NULL and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL instead, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer or transaction-mode poolers; they only describe disabling SQLAlchemy's pooling with `poolclass=NullPool`, in other contexts.
Sources: core/pooling.rst:62-76, core/pooling.rst:617-623, core/connections.rst:573-612

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Two caveats: with RETURNING or executemany it may not be available, depending on the DBAPI, and it is `-1` when the DBAPI cannot determine it.
Sources: tutorial/data_update.rst:327-341

## sa-06
Answer: The Engine checks the logging level only when it gets a new connection from the pool. An open Session therefore starts logging SQL after its current transaction ends and a new one begins.
Sources: core/engines.rst:544-556

## sa-07
Answer: PostgreSQL allows identifiers up to 63 characters. A generated name longer than that is shortened deterministically and given a 4-character suffix from the md5 hash of the long name (e.g. `..._a79e`). The suffix is the same every time.
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents only say that `MutableDict.as_mutable()` lets the ORM detect in-place changes to the dictionary (e.g. `obj.json_value["key"] = "value"`), which it otherwise misses. They say nothing about changes inside nested dictionaries.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:1-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it has no effect on a plain `insert()` statement. It only works for unit-of-work inserts (`Session.add()` and flush/commit). `insert_default` applies to INSERT statements however they are run. It cannot be combined with `default` on the same column.
Sources: faq/ormconfiguration.rst:414-445, faq/ormconfiguration.rst:447-474

## sa-10
Answer: selectinload puts up to 500 parent primary key values into one SELECT. The insertmanyvalues batch size defaults to 1000 rows for most backends. A per-dialect maximum on bound parameters (at most 32700, or 999 on SQLite before 3.32.0) can make a batch smaller. You can change the batch size with `insertmanyvalues_page_size` on the engine or per statement.
Sources: orm/queryguide/relationships.rst:828-835, core/connections.rst:2351-2416

## sa-11
Answer: By default the association object stays in place (`a.ab` remains). Only with `cascade_scalar_deletes=True` does setting the proxy to None also remove the association object (`a.ab` becomes None). Collection-based proxies differ: they always remove the association object.
Sources: orm/extensions/associationproxy.rst:639-682

## sa-12
Answer: It can stay. In 2.0 the `future` parameter on `create_engine` (and `Session`) is still available for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The table of supported database versions in dialects/index.rst was not converted into the indexed text. The other pages only say "all supported SQL Server versions" (for insertmanyvalues) and give no minimum version.
Sources: dialects/index.rst:27-33, core/connections.rst:1901-1914, dialects/mssql.rst:3-182

## sa-14
Answer: "Bulk UPDATE by primary key", meaning `update(Model)` passed to `Session.execute()` with a list of parameter dictionaries. It uses DBAPI executemany, which usually returns no rows.
Sources: orm/queryguide/dml.rst:808-811

## sa-15
Answer: `VARCHAR`. For a `typing.Literal`, the automatically created `Enum` has `native_enum=False`, so no type name is generated and PostgreSQL gets no `CREATE TYPE`. To get a native PostgreSQL ENUM, you must give an explicit `Enum(..., name="...")`, either in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1545-1580

## sa-16
Answer: Open a Connection, start the outer transaction (`connection.begin()`), then create `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session uses SAVEPOINTs for its commit and rollback, which leaves the outer transaction as it was. At teardown, roll back the outer transaction.
Sources: orm/session_transaction.rst:651-691

## sa-17
Answer: NOT DOCUMENTED. The indexed documents do not mention pandas or DataFrames.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI-filename options only when URI filenames are on, which for `sqlite3` means passing `uri=true` to `connect()`. Without it, SQLAlchemy does not append unrecognized query arguments to the SQLite URI filename.
Sources: errors.rst:310-331

## sa-19
Answer: Not with the default pool: do not share one AsyncEngine across event loops. If an engine moves to another loop, call `AsyncEngine.dispose()` before reusing it there; otherwise you may get a "Future attached to a different loop" RuntimeError. If the engine really must be shared between loops, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: No to both. Versioning applies only to the flush process, not to multi-row UPDATE/DELETE statements. ORM-enabled UPDATE/DELETE skip the unit of work, so flush-time mapper events like `before_update` do not run. To intercept these statements, use `SessionEvents.do_orm_execute`.
Sources: orm/versioning.rst:14-20, orm/queryguide/dml.rst:1013-1049

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine` (e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`). psycopg, asyncpg and pg8000 then return plain strings, as psycopg2 did. The parameter was added in 2.0.18.
Sources: dialects/postgresql.rst:369-393

## sa-22
Answer: NOT DOCUMENTED. The documents say the wait is set with `create_engine(pool_timeout=...)` and that the pool blocks "for a fixed period of time" before raising the error, but they give no default number of seconds.
Sources: errors.rst:81-93, core/pooling.rst:33-40

## sa-23
Answer: Only for children that are already loaded in the Session (the items currently in the loaded `children` collection). If the collection is not loaded, the ORM sends no DELETE and no SELECT for it. It then deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
Sources: orm/cascades.rst:436-455, orm/cascades.rst:521-527

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax, and all other Identity options are ignored.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, provided the database supports the tuple form of IN (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server does not support it, and SQLite needs at least version 3.15. SQLAlchemy does not check this in advance; on an unsupported database the query simply fails with an error.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:836-845, orm/queryguide/relationships.rst:973-980
