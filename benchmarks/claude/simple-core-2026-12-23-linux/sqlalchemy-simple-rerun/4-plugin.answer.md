I've finished searching and am writing up the answers now. The supplied docs don't cover five of the questions: sa-04, sa-08, sa-13, sa-17 and sa-22.

## sa-01
Answer: If the database accepts connections but can't answer the ping, pre_ping tries up to three times. After that it gives up and raises the last database error it received. If the database can't be reached at all, the first connect attempt fails and that connection error is raised normally.
Sources: core/pooling.rst:323-327

## sa-02
Answer: An external dialect: `nzalchemy` (https://pypi.org/project/nzalchemy/), listed for "IBM Netezza Performance Server".
Sources: dialects/index.rst:110-115, dialects/index.rst:160-168

## sa-03
Answer: Assigning `None` doesn't help, because the ORM treats an explicit `None` the same as never setting the value. Assigning a different value isn't the fix either. Instead, declare the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`. The ORM then passes `None` straight into the INSERT, skipping client- and server-side defaults, and the database stores NULL.
Sources: orm/persistence_techniques.rst:164-188, orm/persistence_techniques.rst:214-229

## sa-04
Answer: NOT DOCUMENTED. The docs never mention PgBouncer or transaction-mode pooling. They only describe switching pools in general, such as turning pooling off with `poolclass=NullPool`.
Sources: core/pooling.rst:62-76, core/pooling.rst:192-198, errors.rst:251-303

## sa-05
Answer: Yes. rowcount is the number of rows **matched** by the WHERE clause, whether or not they actually changed. It may be unavailable with RETURNING or executemany, depending on the DBAPI. When the DBAPI can't determine it, the value is -1.
Sources: tutorial/data_update.rst:325-334

## sa-06
Answer: The Engine checks the logging level only when a new connection is taken from the pool. An active Session therefore picks up the new setting only after its current transaction ends and a new one begins with a new connection.
Sources: core/engines.rst:546-557

## sa-07
Answer: On PostgreSQL the limit is 63 characters. Longer names are truncated deterministically, with a 4-character suffix taken from the md5 hash of the long name.
Sources: core/constraints.rst:558-584

## sa-08
Answer: NOT DOCUMENTED. The docs only show that `MutableDict.as_mutable(JSONEncodedDict)` adds mutation tracking for a dictionary-shaped JSON structure. They say nothing about nested dictionaries; the mutable API reference is autodoc-only.
Sources: core/custom_types.rst:319-335, orm/extensions/mutable.rst:8-32

## sa-09
Answer: Use `mapped_column(insert_default=...)` instead. `default_factory` is dataclass-only and runs only when an object is constructed, so it has no effect on a plain `insert()`. `insert_default` applies to INSERT statements however they are run. `default` and `insert_default` can't be used together.
Sources: faq/ormconfiguration.rst:405-446

## sa-10
Answer: selectinload puts up to 500 parent primary key values into each SELECT. insertmanyvalues defaults to 1000 rows per INSERT for most backends. That batch can shrink further because of a per-dialect maximum number of parameters (at most 32700, or 999 on SQLite older than 3.32.0). You can change it with `insertmanyvalues_page_size`.
Sources: orm/queryguide/relationships.rst:830-834, core/connections.rst:2353-2397

## sa-11
Answer: By default (no `cascade_scalar_deletes`), the association object (`a.ab`) stays in place. Only with `cascade_scalar_deletes=True` does setting the proxy to None also remove the association object, so `a.ab` becomes None.
Sources: orm/extensions/associationproxy.rst:663-676

## sa-12
Answer: It can stay. The `future` parameter on `create_engine` and `Session` is still accepted in 2.x for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table in the dialects page is a directive that wasn't rendered, so no minimum SQL Server version appears. The docs only say insertmanyvalues works on "all supported SQL Server versions".
Sources: dialects/index.rst:27-48, core/connections.rst:1901-1914, dialects/mssql.rst:3-13

## sa-14
Answer: "Bulk UPDATE by primary key", meaning `update(Model)` passed with a list of parameter dictionaries. It runs through DBAPI executemany, which usually doesn't return result rows, so RETURNING isn't available.
Sources: orm/queryguide/dml.rst:780-811

## sa-15
Answer: An SQLAlchemy `Enum` with `native_enum=False` by default. No name is generated, so on PostgreSQL the column is `VARCHAR`, not a `CREATE TYPE` enum. To get a native PostgreSQL enum, give an explicit `Enum(..., name=...)`, either in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1460-1580

## sa-16
Answer:
1. Open a Connection and call `connection.begin()` to start the outer transaction.
2. Create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN, COMMIT and ROLLBACK, so the outer transaction stays as it was.
3. At teardown, roll back the outer transaction.

Since 2.0, no "reset" event handlers are needed.
Sources: orm/session_transaction.rst:640-700

## sa-17
Answer: NOT DOCUMENTED. The docs don't mention pandas or DataFrames.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. Without it, the database name is treated as an ordinary filename and the other query arguments have no effect. Options meant for the sqlite3 driver itself can go in `connect_args` instead.
Sources: errors.rst:307-334

## sa-19
Answer: Not with the default pool. To share one engine across event loops, create it with `poolclass=NullPool` so no connection is reused. If you move an engine from one loop to another, call `AsyncEngine.dispose()` before reusing it. Otherwise you may get a `RuntimeError` ("...attached to a different loop").
Sources: orm/extensions/asyncio.rst:973-995

## sa-20
Answer: The docs give no direct statement on either. They say ORM-enabled UPDATE/DELETE bypasses the unit of work automation, and that the version counter is checked inside the unit of work flush. My inference is that neither the version check nor `before_update` happens. To intercept these statements, the docs say to use `SessionEvents.do_orm_execute`.
Sources: orm/queryguide/dml.rst:1013-1052, orm/declarative_config.rst:199-203

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`. The psycopg, asyncpg and pg8000 dialects then return only strings, as psycopg2 did.
Sources: dialects/postgresql.rst:369-391

## sa-22
Answer: NOT DOCUMENTED. The docs say the wait is set with `create_engine(pool_timeout=...)` and that the default QueuePool has size five, but they give no default timeout.
Sources: errors.rst:88-93, core/pooling.rst:24-60

## sa-23
Answer: Only for the children already loaded in `parent.children`. If the collection isn't loaded, the ORM sends no DELETEs and no SELECT for the children. It then deletes the parent, and the database's ON DELETE CASCADE removes the remaining child rows.
Sources: orm/cascades.rst:436-461

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, but with a composite primary key selectinload uses the "tuple IN" form. That isn't supported on SQL Server and needs SQLite 3.15 or later. SQLAlchemy doesn't check this ahead of time, so on an unsupported database you get an error immediately.
Sources: orm/queryguide/relationships.rst:836-845, orm/queryguide/relationships.rst:973-980