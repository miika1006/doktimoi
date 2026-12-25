## sa-01
Answer: If the database accepts connections but doesn't answer the ping, pre_ping tries up to three times. After that it gives up and raises the last database error it received. If the database isn't reachable at all, the first connect fails and that connect error is raised normally, with no retries.
Sources: core/pooling.rst:309-327

## sa-02
Answer: The external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/), listed for "IBM Netezza Performance Server". A footnote on that entry says it currently supports SQLAlchemy 1.3.x only. So the documents name no Netezza dialect that works with 2.1.
Sources: dialects/index.rst:111-113, dialects/index.rst:158, dialects/index.rst:163

## sa-03
Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`, e.g. `obj.data = null()`). This puts SQL NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL for every object, declare the column type with `.evaluates_none()` instead, e.g. `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer or transaction-mode poolers. The nearest material describes turning off SQLAlchemy's pooling with `poolclass=NullPool`, for forking processes and for sharing an engine across event loops.
Sources: core/pooling.rst:62-76, core/pooling.rst:617-623, core/connections.rst:573-612

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. It may not be available for UPDATE/DELETE with RETURNING or for executemany; that depends on the DBAPI, and it is `-1` when the DBAPI can't tell.
Sources: tutorial/data_update.rst:322-351

## sa-06
Answer: The Engine checks the logging level only when it gets a new connection from the pool. An active Connection, or a Session in the middle of a transaction, won't log SQL under the new setting until it gets a new connection. For a Session, that happens after the current transaction ends and a new one begins.
Sources: core/engines.rst:544-556

## sa-07
Answer: Up to the database's identifier limit, which is 63 characters on PostgreSQL. Longer generated names are shortened in a fixed, repeatable way: the end is replaced by a 4-character suffix taken from the md5 hash of the long name (e.g. `..._a79e`), so the same name comes out every time.
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents only say that in-place changes aren't detected by default, and that `MutableDict.as_mutable(...)` from `sqlalchemy.ext.mutable` adds change tracking for dictionary-shaped JSON. The mutable extension's API page is generated from code comments that aren't in the corpus, so nothing covers nested dictionaries.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:1-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only option that runs only when the object is constructed. It has no effect on a plain `insert()` that doesn't construct the object, and works only for unit-of-work inserts (`Session.add()` plus flush or commit). `insert_default` applies to INSERT statements however they are run. With dataclasses, you can't use it together with `default` on the same column.
Sources: faq/ormconfiguration.rst:414-418, faq/ormconfiguration.rst:431-474

## sa-10
Answer: selectinload puts up to 500 parent primary-key values into one SELECT. insertmanyvalues defaults to a batch size of 1000 rows per INSERT for most backends. A per-dialect limit on bound parameters can lower that for a given statement; the largest is 32700, and SQLite before 3.32.0 uses 999. You can change the batch size for the whole engine with `create_engine(insertmanyvalues_page_size=...)`, or per statement with the execution option of the same name.
Sources: orm/queryguide/relationships.rst:828-835, core/connections.rst:2351-2416

## sa-11
Answer: By default the association object stays in place: `a.ab` remains. Only if the proxy is created with `cascade_scalar_deletes=True` does setting the proxy to `None` remove the association object as well (`a.ab is None`). Collection-based proxies behave differently: they always remove the association object.
Sources: orm/extensions/associationproxy.rst:623-682

## sa-12
Answer: It can stay. In 2.x the `future` parameter on `create_engine()` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The table of supported database versions is produced by a directive whose content isn't in the corpus. The only related statement is that insertmanyvalues works with "all supported SQL Server versions".
Sources: dialects/index.rst:27-34, core/connections.rst:1901-1914, dialects/mssql.rst

## sa-14
Answer: The "bulk UPDATE by primary key" form, i.e. `update(Model)` passed to `Session.execute()` with a list of parameter dictionaries. It can't use RETURNING because it runs through DBAPI executemany, which usually returns no rows.
Sources: orm/queryguide/dml.rst:798-822

## sa-15
Answer: `VARCHAR`. A `typing.Literal` maps to `Enum` with `native_enum=False`, so no type name is generated and no PostgreSQL `CREATE TYPE` is used. To get a native PostgreSQL enum type, give an explicit `sqlalchemy.Enum(..., name="...")`, either in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1534-1580

## sa-16
Answer: Bind the Session to the connection and pass `join_transaction_mode="create_savepoint"`, for example `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN, COMMIT and ROLLBACK and leaves the outer transaction as it found it. At teardown, roll back the outer transaction to undo the test's changes.
Sources: orm/session_transaction.rst:651-691

## sa-17
Answer: NOT DOCUMENTED. The documents never mention pandas or DataFrames.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI filename options only when URI filenames are enabled. Query-string arguments the `sqlite3` driver doesn't recognise are added to the SQLite URI filename only when `uri=true` is present.
Sources: errors.rst:310-331

## sa-19
Answer: Not with the default pool. Each event loop should have its own AsyncEngine. If you move an engine to another loop, call `AsyncEngine.dispose()` before using it there; otherwise you may get a RuntimeError about a Future attached to a different loop. If the engine really must be shared across loops, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: No to both. Versioning applies only to the flush process, so `version_id_col` isn't checked for multi-row ORM-enabled UPDATE or DELETE statements. Mapper flush events like `before_update` also run only during flush, not for ORM-enabled UPDATE/DELETE. To intercept those statements, use `SessionEvents.do_orm_execute`.
Sources: orm/versioning.rst:14-20, orm/session_events.rst:350-363, orm/queryguide/dml.rst:1048-1049

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine()`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return plain strings, as psycopg2 did. The parameter was added in 2.0.18.
Sources: dialects/postgresql.rst:369-393

## sa-22
Answer: NOT DOCUMENTED. The documents say the wait is set with `create_engine(pool_timeout=...)` and that the pool blocks "for a fixed period of time" before raising the QueuePool timeout error, but they give no default number of seconds.
Sources: errors.rst:81-93, core/pooling.rst:33-40

## sa-23
Answer: Only for children that are already loaded in the Session, i.e. the items currently loaded in the `parent.children` collection. If the collection isn't loaded, the ORM emits no DELETE or SELECT for the children. It deletes the parent row, and the database's ON DELETE CASCADE removes the child rows.
Sources: orm/cascades.rst:430-455, orm/cascades.rst:521-527

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, on most backends. With a composite primary key it uses the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support that syntax, and SQLite needs at least version 3.15. SQLAlchemy doesn't check this beforehand, so on an unsupported database the query fails with an error right away.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:836-845, orm/queryguide/relationships.rst:973-980
