I couldn't find answers to six of the 25 questions in the docs: sa-04, sa-08, sa-13, sa-17, sa-22 and sa-23. sa-23 is only partly answered, since the docs cover children loaded in the Session but never mention the Session's identity map. All other answers come from passages I read in full.

## sa-01
Answer: Pre-ping tries up to three times, then gives up and raises the last database error it received. That only applies when the database accepts connections but can't answer a ping. If the database can't be reached at all, the first connect fails and that error is raised normally.
Sources: core/pooling.rst:293-327

## sa-02
Answer: Use the external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/) for IBM Netezza Performance Server. A footnote says it currently supports SQLAlchemy 1.3.x only.
Sources: dialects/index.rst:113-116, dialects/index.rst:158, dialects/index.rst:163-166

## sa-03
Answer: Assign `sqlalchemy.null()`, e.g. `MyObject(id=1, data=null())`. This puts SQL NULL directly into the INSERT and skips both client-side and server-side defaults. The other option is to declare the column type with `.evaluates_none()` (e.g. `String(50).evaluates_none()`); then a plain `None` is sent as NULL too.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. PgBouncer isn't mentioned anywhere; the pooling docs only say you can turn off SQLAlchemy's own pooling with `poolclass=NullPool`, without tying that to an external pooler.
Sources: core/pooling.rst:60-110, core/connections.rst:564-614, faq/connections.rst:15-23

## sa-05
Answer: Yes. `rowcount` is the number of rows matched by the WHERE clause, whether or not they were actually changed. It may be missing when RETURNING or executemany is used (that depends on the driver), and it is -1 when the driver can't determine it.
Sources: tutorial/data_update.rst:288-334

## sa-06
Answer: The Engine only checks the logging level when a new connection is taken from the pool. A Connection that is already active, or a Session in a transaction, won't log under the new setting until it gets a new connection. For a Session, that happens when the current transaction ends and a new one begins.
Sources: core/engines.rst:544-556

## sa-07
Answer: Up to 63 characters, PostgreSQL's identifier limit. Longer names are truncated deterministically, ending with a 4-character suffix taken from the md5 hash of the full name (e.g. `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The docs only say that `MutableDict.as_mutable()` makes in-place changes to a dict-style JSON structure detectable; nothing covers nested dictionaries.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:8-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it works with `Session.add()` plus flush/commit but not with a plain `insert()`. `insert_default` applies to every INSERT, however it is issued.
Sources: faq/ormconfiguration.rst:431-442

## sa-10
Answer: selectinload puts up to 500 parent primary key values into each SELECT. insertmanyvalues defaults to a batch size of 1000 rows per INSERT on most backends. Each dialect's maximum number of bound parameters (at most 32700; 999 on SQLite before 3.32.0) can lower that per statement. You can change it with `insertmanyvalues_page_size` on the engine or per statement.
Sources: orm/queryguide/relationships.rst:800-839, core/connections.rst:2351-2416

## sa-11
Answer: By default the association object stays in place (e.g. `a.ab` remains). It is removed only if `AssociationProxy.cascade_scalar_deletes` is set; then `a.b = None` also leaves `a.ab` as None. Collection-based proxies behave differently: they always remove the association object, and the relationship cascade decides whether the row is deleted.
Sources: orm/extensions/associationproxy.rst:645-678

## sa-12
Answer: It can stay. In 2.x the `future` parameter on `create_engine` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table comes from a `dialect-table` directive that isn't in the source text; the docs only say insertmanyvalues works on "all supported SQL Server versions".
Sources: dialects/index.rst:27-55, core/connections.rst:1895-1914, dialects/mssql.rst

## sa-14
Answer: The "bulk UPDATE by primary key" mode, where you pass a list of parameter dictionaries. It uses DBAPI executemany, which usually can't return rows. Bulk ORM INSERT does support RETURNING.
Sources: orm/queryguide/dml.rst:802-811, orm/queryguide/dml.rst:386-392

## sa-15
Answer: `VARCHAR`. A `Literal` maps to a non-native Enum (`native_enum` defaults to False), so no type name is generated. To get a PostgreSQL `CREATE TYPE` enum, you must use an explicit `Enum`, for example in the type map.
Sources: orm/declarative_tables.rst:1534-1573

## sa-16
Answer: Open a connection and start a transaction with `connection.begin()`. Create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so the outer transaction is left as it was. At teardown, call `session.close()`, then `trans.rollback()`, then `connection.close()`. Since 2.0 you no longer need event handlers to reset the nested transaction.
Sources: orm/session_transaction.rst:636-713

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrames aren't mentioned anywhere in the documentation.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI filename options only when URI filenames are turned on. Without `uri=true`, query arguments the driver doesn't recognise are not added to the filename.
Sources: errors.rst:310-331

## sa-19
Answer: Not with the default pool. To move an AsyncEngine to another loop, call `AsyncEngine.dispose()` before reusing it there; otherwise you may get a "Future attached to a different loop" RuntimeError. If one engine must be shared across loops, set `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: No to both. Versioning only applies to the `Session.flush()` process, not to multi-row UPDATE/DELETE statements. ORM-enabled UPDATE/DELETE bypass the unit of work. To intercept them, use `SessionEvents.do_orm_execute`. That `before_update` doesn't fire is my inference from these passages; the docs don't say it explicitly.
Sources: orm/versioning.rst:14-20, orm/queryguide/dml.rst:1013-1050

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine` (e.g. `"postgresql+psycopg://..."`). psycopg, asyncpg and pg8000 then return strings, like psycopg2 did. The parameter was added in 2.0.18.
Sources: dialects/postgresql.rst:369-393

## sa-22
Answer: NOT DOCUMENTED. The docs say the wait time is set with `create_engine(pool_timeout=...)` and the pool blocks "for a fixed period of time", but they never give the default number of seconds.
Sources: errors.rst:81-93, core/pooling.rst:33-51

## sa-23
Answer: Only for children that are already loaded in `parent.children`. The ORM sends a DELETE for each of them. If the collection isn't loaded, it sends no DELETE and no SELECT, and the database's ON DELETE CASCADE removes those rows. The ORM then deletes the parent row.
Sources: orm/cascades.rst:436-456, orm/cascades.rst:521-529

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
Sources: core/defaults.rst:784-794

## sa-25
Answer: Yes, but it has to use the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support that, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this beforehand; an unsupported database simply returns an error.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:835-846