## sa-01
Answer: If the database accepts connections but doesn't answer the ping, pre_ping tries up to three times. It then gives up and raises the last database error it received. If the database can't be reached at all, the first connect fails and that error is raised in the normal way.
Sources: core/pooling.rst:323-327

## sa-02
Answer: The external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/), listed for "IBM Netezza Performance Server". The table marks this entry with a footnote, and I did not read that footnote.
Sources: dialects/index.rst:111-113, dialects/index.rst:163

## sa-03
Answer: Assign `null()` (from `sqlalchemy import null`), e.g. `MyObject(id=1, data=null())`. The ORM puts SQL NULL straight into the INSERT and skips both client-side and server-side defaults. Plain `None` is treated as "never assigned". The other option is to declare the column type with `.evaluates_none()` (e.g. `String(50).evaluates_none()`); then `None` itself is stored as NULL.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer. The pooling docs only describe general options such as switching the pool with `poolclass` (e.g. `NullPool` to turn pooling off).
Sources: core/pooling.rst:62-76, core/connections.rst:564-614

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Some caveats apply: it may be missing for UPDATEs that use RETURNING or executemany (this depends on the DBAPI), and it is -1 when the DBAPI can't determine it.
Sources: tutorial/data_update.rst:327-341

## sa-06
Answer: The Engine checks the logging level only when it takes a new connection from the pool. An active Connection, or a Session in the middle of a transaction, won't log SQL under the new setting until it gets a new connection. For a Session, that happens after the current transaction ends and a new one begins.
Sources: core/engines.rst:544-556

## sa-07
Answer: Up to the database's identifier length limit, which is 63 characters on PostgreSQL. Longer generated names are truncated deterministically, ending in a 4-character suffix taken from the md5 hash of the long name (e.g. `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents only say that `MutableDict.as_mutable(...)` makes the ORM track in-place changes to a dictionary-style JSON value (`obj.json_value["key"] = "value"`). The mutable extension page is just an autodoc stub and says nothing about nested dictionaries.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:1-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It has no effect on a plain `insert()` and works only for objects saved through the unit of work (`Session.add()` plus flush or commit). `insert_default` applies to INSERT statements however they are run. Note that you can't combine `insert_default` with `default`.
Sources: faq/ormconfiguration.rst:431-474, faq/ormconfiguration.rst:414-428

## sa-10
Answer:
- **selectinload:** up to 500 parent primary key values per SELECT.
- **insertmanyvalues:** the batch size defaults to 1000 rows per INSERT on most backends. A per-dialect limit on the number of bound parameters can lower it further (maximum 32700; 999 on SQLite older than 3.32.0).

You can change the batch size with `insertmanyvalues_page_size`, either on the engine or per statement.
Sources: orm/queryguide/relationships.rst:830-835, core/connections.rst:2378-2416

## sa-11
Answer: By default it stays in place: `a.ab` remains. It is removed (`a.ab is None`) only if the proxy is set up with `cascade_scalar_deletes=True`. Collection-based proxies are different: there the association object is always removed.
Sources: orm/extensions/associationproxy.rst:639-682

## sa-12
Answer: It can stay. In 2.0 the `future` parameter of `create_engine` (and `Session`) is still accepted for backwards compatibility, but if you pass it, it must stay `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table in dialects/index.rst comes from a directive that isn't expanded in the source text. The only nearby statement is that insertmanyvalues supports "all supported SQL Server versions".
Sources: dialects/index.rst:27-33, core/connections.rst:1903, dialects/mssql.rst

## sa-14
Answer: The ORM "bulk UPDATE by primary key": an `update(Class)` passed to `Session.execute()` together with a list of parameter dictionaries. That list goes through DBAPI executemany, which usually can't return result rows.
Sources: orm/queryguide/dml.rst:769-774, orm/queryguide/dml.rst:808-811

## sa-15
Answer: An `Enum` with `native_enum=False`. No type name is generated and the column is `VARCHAR`, not a PostgreSQL `CREATE TYPE`. To get a native PostgreSQL enum, give an explicit `Enum(..., name=...)`, either in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1534-1580

## sa-16
Answer: Open a Connection and start the outer transaction with `connection.begin()`. Then create the Session as `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session will use SAVEPOINTs for its own BEGIN, COMMIT and ROLLBACK and leave the outer transaction as it found it. At teardown, roll back the outer transaction.
Sources: orm/session_transaction.rst:651-691

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrame don't appear anywhere in the documents.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads options such as `mode` only when URI filenames are enabled. Without `uri=true`, SQLAlchemy doesn't add arguments the driver doesn't recognize to the SQLite URI filename.
Sources: errors.rst:310-331

## sa-19
Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If an engine moves to another loop, call `AsyncEngine.dispose()` before using it there; otherwise you can get "attached to a different loop" errors. If the engine really must be shared, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: The version check doesn't apply. Versioning only works in the `Session.flush()` process and has no effect on a multirow UPDATE or DELETE. ORM-enabled UPDATE and DELETE skip the unit of work; to intercept them, use the `SessionEvents.do_orm_execute` event. The documents don't name `before_update` here. My inference is that it doesn't run, because it is a flush-time mapper event and the unit of work is bypassed.
Sources: orm/versioning.rst:14-20, orm/queryguide/dml.rst:1013-1049

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine` (e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`). psycopg, asyncpg and pg8000 will then return only strings, like psycopg2. This parameter was added in 2.0.18.
Sources: dialects/postgresql.rst:369-393

## sa-22
Answer: NOT DOCUMENTED. The documents say this wait is set with `create_engine(pool_timeout=...)` and that the pool blocks "for a fixed period of time" before raising the QueuePool timeout error, but they don't give the default number of seconds.
Sources: errors.rst:81-93, core/pooling.rst:33-36

## sa-23
Answer: Only for children that are already loaded in the Session (the currently loaded items in `parent.children`). If the collection isn't loaded, the ORM sends no DELETE or SELECT for it. It deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
Sources: orm/cascades.rst:436-455, orm/cascades.rst:521-527

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, but it uses the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support that syntax, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so on a backend without support the database returns an error.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:836-846, orm/queryguide/relationships.rst:973-980