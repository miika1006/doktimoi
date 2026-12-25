## sa-01
Answer: Up to three times. This only applies in the uncommon case where the database accepts connections but cannot answer the "ping". After the third failure, pre_ping gives up and raises the last database error it received. If the database is not available at all, the initial connect fails and that error is raised normally, without retries.
Sources: core/pooling.rst:323-327

## sa-02
Answer: The external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/), listed for "IBM Netezza Performance Server". Its footnote says it "Supports version 1.3.x only at the moment", so the documents do not list it as working with SQLAlchemy 2.1.
Sources: dialects/index.rst:111-113, dialects/index.rst:158, dialects/index.rst:163

## sa-03
Answer: Assign the `null()` SQL construct (`from sqlalchemy import null`; `obj.data = null()`). The ORM puts NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain Python `None` to store NULL, declare the type with `.evaluates_none()` instead, for example `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer or transaction-mode poolers. They do describe turning off SQLAlchemy's own pooling with `poolclass=NullPool`, but only in general and for multiprocessing, not in connection with PgBouncer.
Sources: core/pooling.rst:62-76, core/pooling.rst:617-623, errors.rst:214-235

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Some caveats: it may not be available for UPDATE with RETURNING or for executemany, depending on the DBAPI. It is `-1` when the DBAPI cannot determine it. Some third-party dialects do not support it at all, which `supports_sane_rowcount` shows.
Sources: tutorial/data_update.rst:288-351

## sa-06
Answer: The Engine checks the logging level only when it gets a new connection from the pool. A Connection that is already active, or a Session in the middle of a transaction, won't log SQL under the new setting until a new Connection is procured. For a Session, that happens after the current transaction ends and a new one begins.
Sources: core/engines.rst:544-556

## sa-07
Answer: 63 characters, which is PostgreSQL's identifier length limit. Longer generated names are shortened deterministically and end with a 4-character suffix taken from the md5 hash of the long name (for example `..._a79e`), so the same schema always gets the same name.
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents only say that `MutableDict.as_mutable(...)` adds change tracking for a dictionary-oriented JSON structure, and that without it in-place changes are not detected. They do not say whether changes inside nested dictionaries are tracked; the mutable extension page is just an autodoc stub.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:3-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`, which accepts a callable. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It therefore works only for unit-of-work inserts (`Session.add()` followed by flush/commit), not for a plain `insert()`. With `insert_default`, the attribute reads as `None` on the constructed object until the INSERT, and you cannot combine it with `default`.
Sources: faq/ormconfiguration.rst:414-474

## sa-10
Answer: selectinload puts up to 500 parent primary key values into one SELECT. insertmanyvalues defaults to a batch size of 1000 rows per INSERT for most backends. A per-dialect maximum number of parameters can shrink that batch: at most 32700, and 999 on SQLite older than 3.32.0. You can change the batch size with `create_engine(insertmanyvalues_page_size=...)` or per statement or execution with the `insertmanyvalues_page_size` execution option.
Sources: orm/queryguide/relationships.rst:828-833, core/connections.rst:2351-2416

## sa-11
Answer: By default, the association object stays in place (`a.ab` remains). It is removed (`a.ab` becomes None) only if the proxy is created with `cascade_scalar_deletes=True`. Collection-based proxies behave differently: they always remove the intermediary object, and whether its row is deleted depends on the relationship cascade setting.
Sources: orm/extensions/associationproxy.rst:623-682

## sa-12
Answer: It can stay. In 2.x the `future` parameter on `create_engine()` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The documents only refer to "all supported SQL Server versions" (for example for insertmanyvalues) and never state a minimum version.
Sources: core/connections.rst:1898-1914, dialects/mssql.rst:3-182

## sa-14
Answer: The "bulk UPDATE by primary key" form, meaning `update(Model)` passed to `Session.execute()` with a list of parameter dictionaries that each contain the primary key. It runs through DBAPI executemany, which normally does not return rows, so RETURNING is not available. Bulk INSERT does support RETURNING.
Sources: orm/queryguide/dml.rst:776-811, orm/queryguide/dml.rst:386-392

## sa-15
Answer: `VARCHAR`. An Enum linked to `typing.Literal` defaults to `native_enum=False`, so no type name is generated and no `CREATE TYPE` is emitted. To get a native PostgreSQL ENUM, use an explicit `sqlalchemy.Enum(..., name="...")`, either in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1534-1580

## sa-16
Answer: Open a Connection and begin the outer transaction on it. Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK and leaves the outer transaction as it was, so the test can roll it back at teardown. Since 2.0, no event handlers are needed to "reset" the nested transaction.
Sources: orm/session_transaction.rst:636-691

## sa-17
Answer: NOT DOCUMENTED. The documents never mention pandas or DataFrames.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI filename options only when URI filenames are enabled, which for `sqlite3` means passing `uri=true`. Without it, unrecognized query arguments are not added to the SQLite URI filename.
Sources: errors.rst:310-331

## sa-19
Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If you move an engine to another loop, call `AsyncEngine.dispose()` before reusing it, or you may get a "Future attached to a different loop" RuntimeError. If the engine really must be shared between loops, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: Neither. The version counter applies only to the flush process. It does not take effect for multi-row UPDATE or DELETE statements, because those don't have the affected rows' in-memory state. Mapper persistence events such as `before_update` apply only to the session flush, not to ORM-enabled UPDATE or DELETE statements. To intercept those, use `SessionEvents.do_orm_execute`.
Sources: orm/versioning.rst:14-20, orm/session_events.rst:350-363, orm/queryguide/dml.rst:1013-1049

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine()`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return plain strings, matching the old psycopg2 behaviour.
Sources: dialects/postgresql.rst:355-391

## sa-22
Answer: NOT DOCUMENTED. The documents only say that the wait time for a free connection is set with `create_engine(pool_timeout=...)`, and that the default QueuePool has size five. They never give the default timeout value.
Sources: errors.rst:88-93, core/pooling.rst:33-51

## sa-23
Answer: Only for the children that are already loaded in `parent.children` at flush time; the ORM sends a DELETE for each of them. If the collection is not loaded, the ORM sends no DELETE and no SELECT for the children. It then deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
Sources: orm/cascades.rst:414-455

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax that supports just these two parameters and ignores all the others.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, with a backend condition. For composite primary keys it uses the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server does not support this, and SQLite needs version 3.15 or later. SQLAlchemy does not check this in advance, so an unsupported database raises an error right away.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:835-846, orm/queryguide/relationships.rst:973-980
