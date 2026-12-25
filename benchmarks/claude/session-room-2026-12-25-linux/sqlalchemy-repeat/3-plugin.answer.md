I answered 20 of the 25 questions from the documents. Five are not covered: sa-04 (PgBouncer), sa-08 (nested MutableDict changes), sa-13 (oldest SQL Server version), sa-17 (pandas) and sa-22 (default `pool_timeout`). For sa-13, the version table in the docs is not filled in in the source files.

## sa-01
Answer: If the database accepts connections but can't answer the "ping", pre-ping tries up to three times. Then it gives up and raises the last database error it received. If the database is not available at all when pre-ping runs, the first connect fails and that error is raised normally.
Sources: core/pooling.rst:323-327

## sa-02
Answer: The external dialect package `nzalchemy`, listed for "IBM Netezza Performance Server". The table's footnote [1] says it currently supports SQLAlchemy version 1.3.x only, so the docs list no package that supports 2.1.
Sources: dialects/index.rst:111-113, dialects/index.rst:152-158

## sa-03
Answer: Assign the `null()` SQL construct: `from sqlalchemy import null; obj = MyObject(id=1, data=null())`. It always puts SQL NULL directly into the INSERT and skips client- and server-side defaults. To make plain `None` store NULL instead, declare the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:150-240

## sa-04
Answer: NOT DOCUMENTED. PgBouncer is not mentioned anywhere; the docs only show turning off SQLAlchemy's own pooling with `poolclass=NullPool` in general contexts.
Sources: core/pooling.rst:62-76, core/pooling.rst:617-623

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. It may be unavailable with RETURNING or executemany, depending on the DBAPI, and is `-1` when the DBAPI can't determine it.
Sources: tutorial/data_update.rst:325-334

## sa-06
Answer: The Engine checks the log level only when a new connection is taken from the pool. A Session that is in a transaction starts logging under the new setting only after its current transaction ends and a new one begins. The default level is WARNING for the whole `sqlalchemy` namespace.
Sources: core/engines.rst:540-556

## sa-07
Answer: PostgreSQL's limit is 63 characters. Longer generated names are shortened in a fixed, repeatable way, with a 4-character suffix taken from the md5 hash of the long name (e.g. `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The docs only say that the ORM does not detect in-place changes without the `sqlalchemy.ext.mutable` extension, and show `MutableDict.as_mutable(JSONEncodedDict)` for a dictionary JSON structure. The Mutation Tracking page is only API autodoc stubs and says nothing about nested dictionaries.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:1-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is dataclass-only and runs only when the object is constructed, so it works only through the unit of work (`Session.add()` plus flush/commit). It does nothing for a plain `insert()`. `insert_default` applies to INSERT statements however they are run.
Sources: faq/ormconfiguration.rst:431-474

## sa-10
Answer: selectinload: up to 500 parent primary key values per SELECT. insertmanyvalues: 1000 rows per INSERT for most backends. A per-dialect maximum number of parameters can lower that batch further (at most 32700; 999 for SQLite before 3.32.0). You can change it with `insertmanyvalues_page_size` on `create_engine`, per execution, or on the statement.
Sources: orm/queryguide/relationships.rst:828-832, core/connections.rst:2351-2416

## sa-11
Answer: By default the association object (e.g. `a.ab`) stays in place. It is removed (`a.ab is None`) only when the proxy has `cascade_scalar_deletes=True`. Collection-based proxies behave differently: the association object is always removed, and whether its row is deleted depends on the relationship's cascade setting.
Sources: orm/extensions/associationproxy.rst:623-682

## sa-12
Answer: It can stay. In 2.0 the `future` parameter on `create_engine` and `Session` is still accepted for backwards compatibility. If you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table for included dialects is a directive that wasn't rendered, so no minimum SQL Server version appears. The text only says insertmanyvalues supports "all supported SQL Server versions".
Sources: dialects/index.rst:27-55, core/connections.rst:1901-1914

## sa-14
Answer: "Bulk UPDATE by primary key", meaning `update()` passed to `Session.execute()` with a list of parameter dictionaries. It uses DBAPI executemany, which usually can't return rows. ORM UPDATE/DELETE with custom WHERE criteria do support `returning()`, and so does ORM bulk INSERT.
Sources: orm/queryguide/dml.rst:802-811, orm/queryguide/dml.rst:1158-1189

## sa-15
Answer: `VARCHAR`. A `typing.Literal` becomes `Enum` with `native_enum=False`, so no name is generated and no `CREATE TYPE` is used. For a native PostgreSQL enum, give an explicit `sqlalchemy.Enum(..., name=...)`, either in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1545-1580

## sa-16
Answer: Open a connection and begin the outer transaction (`connection.begin()`). Then create the Session as `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK and leaves the outer transaction as it was. Roll back that outer transaction when the test tears down.
Sources: orm/session_transaction.rst:651-688

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrames are not mentioned in the documents.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI-filename options only when URI filenames are enabled. Without `uri=true`, arguments the driver doesn't recognize are not added to the SQLite URI filename.
Sources: errors.rst:310-331

## sa-19
Answer: Not with the default pool. Call `AsyncEngine.dispose()` before reusing an engine on another loop, or you may get "attached to a different loop" errors. If the engine really must be shared across loops, configure it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: No to both. The version counter only works during `Session.flush()` and is not applied to multi-row UPDATE/DELETE statements. Mapper flush events such as `before_update` also apply only to the flush, not to ORM-level UPDATE/DELETE. To intercept those, use `SessionEvents.do_orm_execute`.
Sources: orm/versioning.rst:14-20, orm/session_events.rst:350-363, orm/queryguide/dml.rst:1013-1052

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine` (e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`). psycopg, asyncpg and pg8000 then return plain strings, as psycopg2 did. Setting it to `True` instead raises `NotImplementedError` on backends without full ipaddress support (psycopg2, pg8000).
Sources: dialects/postgresql.rst:355-391

## sa-22
Answer: NOT DOCUMENTED. The docs say only that the wait is set with `create_engine`'s `pool_timeout` parameter and that the pool blocks for a fixed time before raising the QueuePool timeout error. No default value in seconds is given.
Sources: errors.rst:81-93, core/pooling.rst:33-40

## sa-23
Answer: Only for children already loaded in the Session. With one-to-many, if `parent.children` is loaded, a DELETE is sent for each loaded child. If it is unloaded, no child DELETE and no SELECT is sent; the database's ON DELETE CASCADE removes those rows. In the many-to-many setup (`passive_deletes=True` on the other side), the ORM first SELECTs an unloaded `Parent.children` collection. It then deletes the association rows and sends a DELETE for each child it loaded.
Sources: orm/cascades.rst:436-455, orm/cascades.rst:521-529, orm/cascades.rst:604-620

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
Sources: core/defaults.rst:784-797

## sa-25
Answer: Yes, but it uses the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support that, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this beforehand; on a backend that can't do it, the database returns an error immediately.
Sources: orm/queryguide/relationships.rst:747-760, orm/queryguide/relationships.rst:836-843, orm/queryguide/relationships.rst:973-980