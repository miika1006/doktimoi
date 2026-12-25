The documents answer 18 of the 25 questions. sa-04, sa-08, sa-12 (on "is it a problem"), sa-13, sa-17 and sa-22 are not covered. On sa-20 the docs only partly answer it, and part of my answer is inference, labelled as such.

## sa-01
Answer: If the database accepts connections but can't answer the ping, pre_ping tries up to three times. After that it gives up and raises the last database error it got. If the database can't be reached at all, the first connect fails and that error is raised normally, with no retries.
Sources: core/pooling.rst:316-328

## sa-02
Answer: Use the external dialect `nzalchemy`. It is listed for "IBM Netezza Performance Server" under External Dialects.
Sources: dialects/index.rst:111-116

## sa-03
Answer: Assign the `null()` SQL construct, e.g. `obj = MyObject(id=1, data=null())` after `from sqlalchemy import null`. The INSERT then contains SQL NULL directly and skips both client-side and server-side defaults. If you want plain `None` to mean NULL, declare the column's type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. PgBouncer and transaction-mode poolers are not mentioned anywhere. The docs only describe pooling options in general, such as `poolclass=NullPool` to turn pooling off.
Sources: core/pooling.rst:62-76, core/pooling.rst:189-235, core/connections.rst:564-614

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually modified. If the DBAPI can't determine the rowcount for that kind of statement, the value is -1.
Sources: tutorial/data_update.rst:323-334

## sa-06
Answer: Only when a new connection is taken from the pool. The Engine checks the log level only at that point. A Session that is inside a transaction starts logging under the new settings after that transaction ends and a new one begins. (By default the whole `sqlalchemy` namespace is at WARNING.)
Sources: core/engines.rst:540-556

## sa-07
Answer: Up to 63 characters, which is PostgreSQL's identifier limit. Longer generated names are shortened the same way every time, ending in a 4-character suffix taken from the md5 hash of the long name (e.g. `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The docs say in-place changes aren't detected unless you use the `sqlalchemy.ext.mutable` extension, and show `MutableDict.as_mutable(...)` for dict-style JSON. They don't say whether changes inside nested dictionaries are tracked.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:8-32

## sa-09
Answer: Use `mapped_column(insert_default=...)` instead. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It therefore only helps for unit-of-work inserts (`Session.add` plus flush/commit) and does nothing for a plain `insert()`. `insert_default` applies to every INSERT, however it is run.
Sources: faq/ormconfiguration.rst:431-445

## sa-10
Answer: selectinload puts up to 500 parent primary key values into one IN query. insertmanyvalues defaults to a batch size of 1000 rows per INSERT for most backends. A per-dialect limit on the number of bound parameters (at most 32700; 999 on SQLite before 3.32.0) can make batches smaller. You can change the batch size with `create_engine(insertmanyvalues_page_size=...)` or with the execution option of the same name.
Sources: orm/queryguide/relationships.rst:829-833, core/connections.rst:2352-2416

## sa-11
Answer: By default the association object stays in place (`a.ab` remains). It is removed only if the proxy is set up with `cascade_scalar_deletes=True`; then `a.b = None` also leaves `a.ab` as None. Collection-based proxies behave differently: the association object is always removed, and whether its row is deleted depends on the relationship's cascade.
Sources: orm/extensions/associationproxy.rst:660-678

## sa-12
Answer: It can stay. In 2.0, `create_engine` (and `Session`) still accept the `future` parameter for backwards compatibility, but if you pass it, it must be `True`. The docs give no deprecation warning or removal date.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table in the corpus is a directive that wasn't expanded, so no version numbers are shown. The only related text says "all supported SQL Server versions" support insertmanyvalues.
Sources: dialects/index.rst:27-60, core/connections.rst:1899-1914, dialects/mssql.rst:162-177

## sa-14
Answer: "Bulk UPDATE by primary key", meaning an ORM UPDATE run with a list of parameter dictionaries. RETURNING isn't available because it uses DBAPI executemany, which usually doesn't return result rows.
Sources: orm/queryguide/dml.rst:808-811

## sa-15
Answer: It maps to SQLAlchemy `Enum`, but for `typing.Literal` the default is `native_enum=False`. No type name is generated and you get `VARCHAR`, not a PostgreSQL `CREATE TYPE`. To get a native PostgreSQL enum you must give an explicit `Enum` type, either in `type_annotation_map` or on the column.
Sources: orm/declarative_tables.rst:1415-1425, orm/declarative_tables.rst:1534-1563

## sa-16
Answer: Begin the outer transaction on the connection yourself (`trans = connection.begin()`). Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The tested code can call `commit()`/`rollback()`, which act on savepoints. At teardown, call `session.close()` and then `trans.rollback()`, which undoes everything, including the commits.
Sources: orm/session_transaction.rst:636-707

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrames are not mentioned anywhere in the documents.
Sources: none (searched the whole index for "pandas"/"DataFrame", no matches)

## sa-18
Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads these options only when URI filenames are enabled. Without `uri=true`, SQLAlchemy doesn't append the parameters the driver doesn't recognise to the SQLite URI filename.
Sources: errors.rst:310-331

## sa-19
Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If you move an engine to another loop, call `AsyncEngine.dispose()` before reusing it there; otherwise you may get "got Future attached to a different loop". If one engine really must be shared between loops, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: The before_update listeners do not run. Mapper-level flush events such as `before_update` apply only to the Session flush, not to ORM-level UPDATE/DELETE statements. To catch those, use `SessionEvents.do_orm_execute`. The version counter only works during `Session.flush()`, because it compares in-memory rows. The docs say it doesn't apply to multi-row `Query.update()`/`Query.delete()`. By inference (the docs don't name it), the same applies to `session.execute(update(...))`.
Sources: orm/versioning.rst:12-20, orm/session_events.rst:350-363

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return plain strings, as psycopg2 did. The parameter was added in 2.0.18.
Sources: dialects/postgresql.rst:369-393

## sa-22
Answer: NOT DOCUMENTED. The docs only say the pool waits a fixed period before raising the "QueuePool limit ... connection timed out" error, and that `pool_timeout` sets that wait. No default number of seconds is given.
Sources: errors.rst:42-93, core/pooling.rst:24-60

## sa-23
Answer: Only for child objects that are already loaded in the Session, i.e. the currently loaded items in the parent's collection. If the collection isn't loaded, the ORM sends no DELETE and no SELECT for those children; the database's ON DELETE CASCADE removes them. For many-to-many with `passive_deletes`, the ORM still loads `Parent.children` and sends a DELETE for each child it loaded.
Sources: orm/cascades.rst:440-455, orm/cascades.rst:520-526, orm/cascades.rst:604-623

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
Sources: core/defaults.rst:784-797

## sa-25
Answer: Yes, as long as the database supports tuple IN. With a composite primary key, selectinload uses `WHERE (a, b) IN ((?, ?), ...)`. That doesn't work on SQL Server, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so an unsupported database returns an error straight away.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:835-846