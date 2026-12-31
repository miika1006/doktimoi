## sa-01
Answer: Up to three times. If the database accepts connections but won't answer the ping, pre-ping tries three times and then raises the last database error it got. If the database is down entirely, the first connect attempt fails and that connection error is raised as usual.
Sources: core/pooling.rst:323-327

## sa-02
Answer: The external dialect package `nzalchemy` (https://pypi.org/project/nzalchemy/). However, the dialect list footnotes it with "[1] Supports version 1.3.x only at the moment", so the docs do not list it as supporting SQLAlchemy 2.1.
Sources: dialects/index.rst:111-113, dialects/index.rst:158, dialects/index.rst:163

## sa-03
Answer: Assign the `null()` SQL construct (`from sqlalchemy import null`; `obj.data = null()`). It puts SQL NULL directly into the INSERT and bypasses client- and server-side defaults. To make plain `None` store NULL every time, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer or transaction-mode poolers. They only describe general options such as turning off pooling with `poolclass=NullPool`, and say that server resources like prepared statements can outlast the pool's reset-on-return.
Sources: core/pooling.rst:62-76, core/pooling.rst:192-207, core/connections.rst:573-612

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available with RETURNING or executemany (this depends on the DBAPI), it is `-1` when the DBAPI can't determine it, and some third-party drivers don't support it.
Sources: tutorial/data_update.rst:298-351

## sa-06
Answer: The Engine checks the log level only when it gets a new connection from the pool. A Session that is already in a transaction won't log SQL under the new settings until that transaction ends and a new one begins with a new connection.
Sources: core/engines.rst:544-556

## sa-07
Answer: Up to PostgreSQL's identifier limit of 63 characters. Longer generated names are truncated in a repeatable way and end with a 4-character suffix based on the md5 hash of the long name (e.g. `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents say that in-place changes to a JSON value aren't detected unless you use the `sqlalchemy.ext.mutable` extension (e.g. `MutableDict.as_mutable(...)`), but the text I could read never says whether changes inside nested dictionaries are tracked. The mutable API reference is only autodoc directives that weren't extracted.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:3-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it doesn't apply to a plain `insert()`; it only helps for objects added through the Session's unit of work. `insert_default` applies to INSERT statements however they are run. It can't be combined with `default`.
Sources: faq/ormconfiguration.rst:431-474, faq/ormconfiguration.rst:414-418

## sa-10
Answer: selectinload sends one SELECT for up to 500 parent primary key values at a time. insertmanyvalues uses a batch size of 1000 rows per INSERT on most backends. A per-dialect maximum number of bound parameters can lower that for a given statement (at most 32700; 999 on SQLite before 3.32.0). You can change the batch size with `create_engine(insertmanyvalues_page_size=...)` or the execution option of the same name.
Sources: orm/queryguide/relationships.rst:828-835, core/connections.rst:2351-2416

## sa-11
Answer: By default the association object stays in place: `a.b = None` leaves `a.ab` as it was. Only with `cascade_scalar_deletes=True` on the association proxy does setting it to None also remove the association object (`a.ab` becomes None). Collection-based proxies behave differently and always remove the association object.
Sources: orm/extensions/associationproxy.rst:660-682

## sa-12
Answer: It can stay. In 2.x the `future` parameter on `create_engine` and `Session` still exists for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table is a `dialect-table` directive that wasn't extracted. The text I could read only says things like "all supported SQL Server versions" for insertmanyvalues and RETURNING support, with no minimum version.
Sources: dialects/index.rst:27-33, core/connections.rst:1901-1914, dialects/mssql.rst

## sa-14
Answer: "Bulk UPDATE by primary key", meaning `update(Model)` passed to `Session.execute()` with a list of parameter dictionaries. That runs as a DBAPI executemany, which usually can't return rows, so RETURNING isn't available.
Sources: orm/queryguide/dml.rst:798-811

## sa-15
Answer: `VARCHAR`. An Enum linked to `typing.Literal` defaults to `native_enum=False`, so no name is generated and VARCHAR is used. To get a native PostgreSQL `CREATE TYPE` enum, give an explicit `Enum(..., name=...)`, either in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1534-1580

## sa-16
Answer: Open a connection, start the outer transaction with `connection.begin()`, and create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, leaving the outer transaction as it was. When the test tears down, roll back the outer transaction.
Sources: orm/session_transaction.rst:651-691

## sa-17
Answer: NOT DOCUMENTED. The documents never mention pandas or DataFrames. They only cover ordinary result fetching and streaming.
Sources: orm/queryguide/select.rst:354-360, core/connections.rst:2684-2699

## sa-18
Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI filename options only when URI filenames are enabled. Without `uri=true`, arguments the driver doesn't recognise aren't appended to the SQLite URI filename.
Sources: errors.rst:310-331

## sa-19
Answer: Not with the default pool. If an AsyncEngine moves from one event loop to another, call `AsyncEngine.dispose()` before using it on the new loop. If one engine has to be shared across loops, turn off pooling with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: No to both. Versioning works only in the flush process, which compares in-memory rows, so it doesn't apply to multi-row UPDATE/DELETE statements. Mapper events like `before_update` apply only to the flush, not to ORM-enabled UPDATE/DELETE. To intercept those statements, use `SessionEvents.do_orm_execute`.
Sources: orm/versioning.rst:14-20, orm/session_events.rst:350-363, orm/queryguide/dml.rst:1013-1049

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine` (e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`). The psycopg, asyncpg and pg8000 dialects then return plain strings, like psycopg2 does. Added in 2.0.18.
Sources: dialects/postgresql.rst:369-393

## sa-22
Answer: NOT DOCUMENTED. The documents say the wait time is set with `create_engine(pool_timeout=...)` and that the pool blocks "for a fixed period of time" before raising the QueuePool timeout error, but they don't give the default number of seconds.
Sources: errors.rst:81-93, core/pooling.rst:33-40

## sa-23
Answer: Only for children already loaded in the Session (the items currently loaded in `parent.children`). If the collection isn't loaded, the ORM sends no DELETE for the children and no SELECT to load them. It deletes the parent row, and the database's ON DELETE CASCADE removes the child rows.
Sources: orm/cascades.rst:436-455, orm/cascades.rst:521-527

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, wherever the database supports tuple IN, e.g. `WHERE (a, b) IN ((?, ?), ...)`. That syntax doesn't work on SQL Server and needs SQLite 3.15 or later. SQLAlchemy doesn't check support in advance, so an unsupported database returns an error right away.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:836-845, orm/queryguide/relationships.rst:973-980
