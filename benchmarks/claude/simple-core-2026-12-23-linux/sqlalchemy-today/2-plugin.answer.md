I found answers to 20 of the 25 questions. Five aren't covered by the documents: sa-04 (PgBouncer), sa-08 (nested dicts), sa-13 (oldest SQL Server version), sa-17 (pandas) and sa-22 (default pool timeout). For sa-02, the only Netezza package listed is noted as supporting SQLAlchemy 1.3.x only.

## sa-01
Answer: If the database accepts connections but doesn't answer the ping, pre_ping tries up to three times before giving up. It then raises the last database error it received. If the database can't be reached at all, the first connect attempt fails and that error is raised normally.
Sources: core/pooling.rst:313-332

## sa-02
Answer: The external dialects list names `nzalchemy` (https://pypi.org/project/nzalchemy/) for IBM Netezza Performance Server. A footnote says it "Supports version 1.3.x only at the moment", so the documents don't name any Netezza dialect that works with 2.1.
Sources: dialects/index.rst:113-114, dialects/index.rst:158, dialects/index.rst:163

## sa-03
Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`; e.g. `MyObject(id=1, data=null())`). It always puts SQL NULL into the INSERT and skips both client-side and server-side defaults. To make plain `None` store NULL as well, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer or transaction-mode pooling. They only describe general pool settings, such as `poolclass=NullPool` to turn off SQLAlchemy's own pooling.
Sources: core/pooling.rst:62-76; core/pooling.rst:584-588; searched the whole index for "pgbouncer"/"pooler" with no results

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. It may not be available for UPDATE/DELETE with RETURNING or for executemany (this depends on the DBAPI). It is -1 when the DBAPI can't determine it.
Sources: tutorial/data_update.rst:323-334

## sa-06
Answer: The Engine checks the logging level only when it gets a new connection from the pool. A Session already in a transaction won't log SQL under the new settings until that transaction ends and a new one begins. An active Connection likewise waits until a new Connection is obtained.
Sources: core/engines.rst:544-556

## sa-07
Answer: PostgreSQL limits identifiers to 63 characters. Generated names longer than 63 characters are truncated in a repeatable way and end with a 4-character suffix taken from the md5 hash of the long name (e.g. `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents only say that `MutableDict.as_mutable(...)` adds mutability for a dictionary-shaped JSON structure, so in-place changes like `obj.json_value["key"] = "value"` are tracked. They say nothing about nested dictionaries; MutableDict's API reference is autodoc-only.
Sources: core/custom_types.rst:307-335; orm/extensions/mutable.rst:3-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it does nothing for a plain `insert()`. It only applies to unit-of-work inserts (Session.add plus flush/commit). `insert_default` applies to INSERT statements however they are run.
Sources: faq/ormconfiguration.rst:431-445

## sa-10
Answer: selectinload puts up to 500 parent primary key values into one SELECT (IN expression). insertmanyvalues defaults to a batch size of 1000 rows for most backends. A per-dialect limit on the number of bound parameters can lower that per statement (at most 32700; 999 on SQLite before 3.32.0). You can change the batch size with `insertmanyvalues_page_size` on the engine, a statement or a single execution.
Sources: orm/queryguide/relationships.rst:822-826; core/connections.rst:2351-2416

## sa-11
Answer: By default (`cascade_scalar_deletes` not set), the association object (e.g. `a.ab`) stays in place. With `AssociationProxy.cascade_scalar_deletes=True`, setting the proxy to None also removes it (`a.ab is None`). Collection-based proxies behave differently: they always remove the association object.
Sources: orm/extensions/associationproxy.rst:669-680

## sa-12
Answer: It can stay. In 2.x the `future` parameter of `create_engine()` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The documents give no minimum SQL Server version; they only say things like "all supported SQL Server versions" for insertmanyvalues.
Sources: core/connections.rst:1903-1913; dialects/mssql.rst:1-40

## sa-14
Answer: "Bulk UPDATE by primary key" (an ORM `update()` with a list of parameter dictionaries) doesn't support RETURNING. It uses DBAPI executemany, which usually returns no rows.
Sources: orm/queryguide/dml.rst:802-811

## sa-15
Answer: `Literal` is linked automatically to the SQLAlchemy `Enum` type. On PostgreSQL that means a native ENUM, created with `CREATE TYPE ... AS ENUM (...)`; the documents show this for an `enum.Enum` class and say a `Literal` of strings works the same way. This is implicitly `type_annotation_map = {typing.Literal: sqlalchemy.Enum(enum.Enum)}`. The Literal must consist entirely of strings.
Sources: orm/declarative_tables.rst:1415-1500

## sa-16
Answer: Open a connection and start the outer transaction (`trans = connection.begin()`). Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The tested code's `commit()` and `rollback()` then only work on a SAVEPOINT. At teardown, call `session.close()` and then `trans.rollback()`, which undoes everything, including the commits.
Sources: orm/session_transaction.rst:636-707

## sa-17
Answer: NOT DOCUMENTED. The documents never mention pandas or DataFrames.
Sources: searched the whole index for "pandas", "DataFrame" and "read_sql" with no results

## sa-18
Answer: URI filenames must be turned on with `uri=true`. SQLite only reads options like `mode=ro` when URI filenames are enabled, so add it to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. Without `uri=true`, query arguments the driver doesn't recognize aren't passed on as part of the SQLite URI filename.
Sources: errors.rst:310-331

## sa-19
Answer: Not with the default pool. Don't share one AsyncEngine across different event loops. Moving an engine to another loop requires calling `AsyncEngine.dispose()` first, or you may get "Future attached to a different loop" errors. If one engine really must be shared, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: No to both. Version checking only applies during `Session.flush()` of in-memory objects, not to multi-row UPDATE/DELETE statements. ORM-enabled UPDATE/DELETE skips the unit of work, so mapper-level persistence events like `before_update` don't run for it. To intercept these statements, use `SessionEvents.do_orm_execute`.
Sources: orm/versioning.rst:14-20; orm/queryguide/dml.rst:1013-1047

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine()`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return only strings, like psycopg2 did.
Sources: dialects/postgresql.rst:369-391

## sa-22
Answer: NOT DOCUMENTED. The documents say the wait for a free connection is set with `create_engine(pool_timeout=...)` and that the pool blocks "for a fixed period of time", but they don't give the default number of seconds.
Sources: errors.rst:81-93; core/pooling.rst:33-40

## sa-23
Answer: With `passive_deletes`, the ORM sends DELETE only for child rows already loaded in the Session. It doesn't SELECT unloaded collections and leaves those rows to the database's ON DELETE CASCADE. For a many-to-many setup, the ORM still loads `Parent.children` if it isn't loaded. It then deletes the association rows and sends a DELETE for each loaded Child.
Sources: orm/cascades.rst:519-527; orm/cascades.rst:544-621

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, but it uses the tuple form of IN: `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support that syntax, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so an unsupported database returns an error immediately.
Sources: orm/queryguide/relationships.rst:747-751; orm/queryguide/relationships.rst:828-838