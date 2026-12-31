I've finished searching and verifying. Here are the answers.

## sa-01
Answer: If the database accepts connections but can't answer the "ping", pre-ping tries up to three times before it gives up. It then raises the last database error it got. If the database can't be reached at all, the first connect fails and that connect error is raised in the normal way.
Sources: core/pooling.rst:323-327

## sa-02
Answer: The docs list `nzalchemy` as the external dialect for IBM Netezza Performance Server. However, footnote [1] says it "Supports version 1.3.x only at the moment", so the docs don't show a dialect that supports SQLAlchemy 2.1.
Sources: dialects/index.rst:111-116, dialects/index.rst:158-163

## sa-03
Answer: Assign the SQL `null()` construct, e.g. `MyObject(id=1, data=null())` after `from sqlalchemy import null`. It always puts SQL NULL into the INSERT and skips client-side and server-side defaults. Plain `None` counts as "not assigned", so the default is used. If you want `None` itself to mean NULL, declare the type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:150-221

## sa-04
Answer: NOT DOCUMENTED. The docs never mention PgBouncer or external poolers in transaction mode. They only cover general pooling options such as pool_size, max_overflow, pool_recycle and pool_timeout.
Sources: core/pooling.rst:24-60, errors.rst:81-118

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not the row actually changed. Caveats: it may not be available when the statement uses RETURNING or runs as executemany, it is -1 when the DBAPI can't determine it, and some third-party drivers don't support it.
Sources: tutorial/data_update.rst:322-346

## sa-06
Answer: The Engine checks the log level only when it gets a new connection from the pool. An active Connection, or a Session in the middle of a transaction, won't log SQL until a new connection is procured. For a Session, that means after the current transaction ends and a new one begins.
Sources: core/engines.rst:544-556

## sa-07
Answer: Up to the database's identifier limit, which is 63 characters on PostgreSQL. Longer names are shortened in a repeatable way, with a 4-character suffix taken from the md5 hash of the full name (e.g. `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The docs only say that `MutableDict.as_mutable()` lets the ORM detect in-place changes to the dictionary (e.g. `obj.json_value["key"] = "value"`). They say nothing about changes inside nested dictionaries, and the mutable extension page only contains autodoc directives.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:3-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It does not apply to a plain `insert()`, only to unit-of-work inserts (`Session.add` plus flush/commit). `insert_default` applies to INSERT statements no matter how they are run.
Sources: faq/ormconfiguration.rst:431-445

## sa-10
Answer:
- **selectinload:** up to 500 parent primary key values per SELECT.
- **insertmanyvalues:** 1000 rows per INSERT for most backends. Each dialect also has a maximum number of bound parameters (at most 32700; 999 for SQLite older than 3.32.0) that can make a batch smaller. You can change it with `create_engine(insertmanyvalues_page_size=...)` or the `insertmanyvalues_page_size` execution option.

Sources: orm/queryguide/relationships.rst:827-832, core/connections.rst:2378-2416

## sa-11
Answer: By default the association object stays in place (e.g. `a.ab` remains). It is removed only if `AssociationProxy.cascade_scalar_deletes=True` is set. Collection-based proxies behave differently: they always remove the association object, and the relationship cascade decides whether the row is deleted.
Sources: orm/extensions/associationproxy.rst:669-680

## sa-12
Answer: It can stay. In 2.0 the `future` parameter on `create_engine` and `Session` is still accepted for backward compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table in dialects/index.rst comes from a directive that wasn't expanded in the source text. The only related statement is that insertmanyvalues works on "all supported SQL Server versions".
Sources: dialects/index.rst:25-55, core/connections.rst:1895-1914, dialects/mssql.rst:162-177

## sa-14
Answer: The "bulk UPDATE by primary key" mode, meaning `update(Model)` passed to `Session.execute()` with a list of parameter dictionaries. It runs as executemany, which usually can't return rows, so RETURNING isn't available.
Sources: orm/queryguide/dml.rst:776-811

## sa-15
Answer: A `typing.Literal` maps to `Enum` with `native_enum=False` by default. No type name is generated, so on PostgreSQL you get `VARCHAR`, not `CREATE TYPE`. To get a native PostgreSQL enum, give an explicit `sqlalchemy.Enum(..., name="...")`, either in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1534-1598, orm/declarative_tables.rst:1415-1425

## sa-16
Answer: Open a Connection and begin the outer transaction on it. Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so the outer transaction is left as it was. At teardown, call `session.close()` and then roll back the outer transaction, which undoes everything, including the commits.
Sources: orm/session_transaction.rst:636-707

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrame don't appear anywhere in the docs.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads these options only when URI filenames are enabled. Without `uri=true`, query arguments the driver doesn't recognise are not added to the SQLite URI filename.
Sources: errors.rst:310-331

## sa-19
Answer: Not with the default pool. Don't share one AsyncEngine across different event loops. If you move an engine to another loop, call `AsyncEngine.dispose()` before using it there; otherwise you may get a "Future attached to a different loop" RuntimeError. If it really must be shared, turn pooling off with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer:
- **Listeners:** No, `before_update` listeners don't run. Mapper-level persistence events apply only to the flush, not to ORM-enabled UPDATE/DELETE. To intercept those statements, use `SessionEvents.do_orm_execute`.
- **Version check:** The docs never say directly whether `version_id_col` is checked. They do say ORM-enabled UPDATE/DELETE bypass the unit of work, and the versioning feature relies on the unit of work's rowcount checks. So a check is probably not done, but that is my inference.

Sources: orm/session_events.rst:352-363, orm/queryguide/dml.rst:1013-1049, tutorial/data_update.rst:348-351

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, as psycopg2 did. Setting it to `True` instead raises NotImplementedError on backends that don't fully support conversion (psycopg2, pg8000).
Sources: dialects/postgresql.rst:369-391

## sa-22
Answer: NOT DOCUMENTED. The docs say the pool blocks "for a fixed period of time" and then raises the error, and that `create_engine.pool_timeout` sets that wait. They don't give the default number of seconds.
Sources: errors.rst:81-93, core/pooling.rst:33-40

## sa-23
Answer: Only for the children that are **currently loaded** in `parent.children`. The ORM sends a DELETE for each of those. If the collection isn't loaded, it sends no DELETE for children (and no SELECT, because of `passive_deletes`). It then deletes the parent row, and the database's ON DELETE CASCADE removes the rest.
Sources: orm/cascades.rst:439-460

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
Sources: core/defaults.rst:784-794

## sa-25
Answer: Yes, but only on databases that support tuple IN, because it uses `WHERE (a, b) IN ((?, ?), ...)`. That form doesn't work on SQL Server and needs SQLite 3.15 or later. SQLAlchemy doesn't check this beforehand; an unsupported database returns an error right away.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:834-846