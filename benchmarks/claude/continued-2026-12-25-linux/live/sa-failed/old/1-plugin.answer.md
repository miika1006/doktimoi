## sa-01
Answer: If the database accepts connections but does not answer the ping, `pool_pre_ping` tries up to three times. After that it gives up and raises the last database error it received. If the database is not available at all, the first connect fails and that connection error is raised normally, with no retries.
Sources: core/pooling.rst:323-327

## sa-02
Answer: You need the external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/), which supports IBM Netezza Performance Server. A footnote says it "Supports version 1.3.x only at the moment", so the documents do not show support for SQLAlchemy 2.1.
Sources: dialects/index.rst:111-113, dialects/index.rst:158, dialects/index.rst:163

## sa-03
Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`; e.g. `MyObject(data=null())`). It always puts SQL NULL directly into the INSERT and skips both client-side and server-side defaults. The other option is to declare the column type with `.evaluates_none()` (e.g. `String(50).evaluates_none()`). The ORM then passes `None` through as NULL instead of leaving the column out.
Sources: orm/persistence_techniques.rst:166-229

## sa-04
Answer: NOT DOCUMENTED. PgBouncer is not mentioned anywhere in the documents. They only describe general pool options (pool_size, max_overflow, pool_recycle, pool_timeout) and that pooling can be switched off.
Sources: core/pooling.rst:24-40, core/connections.rst:573-614, errors.rst:193-212

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available for UPDATEs that use RETURNING or executemany, depending on the DBAPI. It is `-1` when the DBAPI cannot determine it.
Sources: tutorial/data_update.rst:322-341

## sa-06
Answer: The Engine checks the log level only when a new connection is taken from the pool. An open Session that is in a transaction will therefore not log SQL until that transaction ends and a new one begins with a new connection.
Sources: core/engines.rst:544-556

## sa-07
Answer: Up to 63 characters, which is PostgreSQL's identifier limit. Longer generated names are shortened in a repeatable way, ending in a 4-character suffix taken from the md5 hash of the long name (e.g. `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents only say that in-place changes to a plain JSON type are not detected, and that `MutableDict.as_mutable()` adds change tracking for a dictionary JSON structure. They say nothing about changes inside nested dictionaries.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:8-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is dataclass-only and runs only when the object is constructed, so it only applies to unit-of-work inserts (`Session.add` plus flush/commit). `insert_default` applies to INSERT statements however they are run. With dataclasses, `insert_default` can be used only if `default` is not also set.
Sources: faq/ormconfiguration.rst:431-442, faq/ormconfiguration.rst:447-474

## sa-10
Answer:
- **selectinload:** up to 500 parent primary key values per SELECT.
- **insertmanyvalues:** 1000 rows per INSERT for most backends. A per-dialect maximum on bound parameters can lower this per statement (at most 32700; 999 on SQLite before 3.32.0).
- **Changing it:** use `insertmanyvalues_page_size` on `create_engine`, as an execution option, or on the statement.
Sources: orm/queryguide/relationships.rst:830-834, core/connections.rst:2376-2416

## sa-11
Answer: By default the association object stays in place (e.g. `a.ab` remains). It is removed only when the proxy has `cascade_scalar_deletes=True`, in which case setting it to None also sets `a.ab` to None. Collection-based proxies always remove the association object.
Sources: orm/extensions/associationproxy.rst:660-682

## sa-12
Answer: It can stay. In 2.0 the `future` parameter on `create_engine` (and `Session`) is still accepted for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table in the dialect index is a directive whose content was not extracted. The text that is readable only says insertmanyvalues works with "all supported SQL Server versions", without giving a minimum.
Sources: dialects/index.rst:27-60, core/connections.rst:1901-1914

## sa-14
Answer: The "bulk UPDATE by primary key" form, where you pass `update()` to `Session.execute()` together with a list of parameter dictionaries. It uses DBAPI executemany, which normally does not return rows. ORM UPDATE/DELETE with WHERE criteria and bulk INSERT do support `returning()`.
Sources: orm/queryguide/dml.rst:808-811, orm/queryguide/dml.rst:1158-1166

## sa-15
Answer: A non-native `Enum`, which is created as `VARCHAR`. For `typing.Literal`, `native_enum` defaults to False and no type name is generated. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `Enum(..., name=...)` in `type_annotation_map` or in `mapped_column`.
Sources: orm/declarative_tables.rst:1534-1580

## sa-16
Answer: Steps:
1. Open a connection and begin the outer transaction.
2. Create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. Its BEGIN/COMMIT/ROLLBACK then run as SAVEPOINTs and leave the outer transaction as it was.
3. At teardown, close the session, roll back the outer transaction and close the connection.
Sources: orm/session_transaction.rst:636-713

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrames do not appear in the documents.
Sources: orm/queryguide/select.rst:350-362, core/connections.rst:2684-2699

## sa-18
Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI filename options only when URI filenames are enabled, and SQLAlchemy adds unrecognized query arguments to the SQLite URI filename only when `uri=true` is present.
Sources: errors.rst:310-331

## sa-19
Answer: Not with the default pool: don't share one AsyncEngine across event loops. If an engine moves to another loop, call `AsyncEngine.dispose()` before reusing it, or you may get "attached to a different loop" errors. If it has to be shared, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: The documents say ORM-enabled UPDATE/DELETE bypasses the unit of work. To intercept these statements with event handlers you use `SessionEvents.do_orm_execute`. The version counter is described as being "updated and checked within the unit of work flush process". My inference, not stated outright: neither the version_id_col check nor `before_update` listeners apply to `session.execute(update(...))`.
Sources: orm/queryguide/dml.rst:1013-1050, orm/declarative_config.rst:199-212

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, as psycopg2 does. This was added in 2.0.18.
Sources: dialects/postgresql.rst:369-393

## sa-22
Answer: NOT DOCUMENTED. The documents say the wait time is set with `create_engine(pool_timeout=...)` and that the pool blocks "for a fixed period of time" before raising the QueuePool limit error, but they do not give the default number of seconds.
Sources: errors.rst:81-93, core/pooling.rst:33-40

## sa-23
Answer: Only for children that are already loaded in the `parent.children` collection. Unloaded children get no DELETE and no SELECT; the database's ON DELETE CASCADE removes them. The parent row then gets its own DELETE.
Sources: orm/cascades.rst:439-460

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, but it has to use the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server does not support this, and SQLite needs version 3.15 or later. SQLAlchemy does not check this beforehand; an unsupported database returns an error immediately.
Sources: orm/queryguide/relationships.rst:835-846, orm/queryguide/relationships.rst:747-751
