## sa-01
Answer: If the database accepts connections but does not answer the ping, pre_ping tries up to three times. After that it gives up and raises the last database error it received. If the database cannot be reached at all when pre ping runs, the initial connect fails and that connection error is raised in the normal way, without these retries.
Sources: core/pooling.rst:323-327

## sa-02
Answer: Use the external dialect `nzalchemy` ("IBM Netezza Performance Server"). A footnote says it currently supports SQLAlchemy 1.3.x only, so the documents list no Netezza dialect that works with 2.1.
Sources: dialects/index.rst:112-113, dialects/index.rst:157 (footnote [1])

## sa-03
Answer: Assign the `null()` SQL construct, for example `MyObject(id=1, data=null())` after `from sqlalchemy import null`. The ORM puts it straight into the INSERT and skips all client-side and server-side defaults, so NULL is stored. To make plain `None` store NULL every time, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:162-221

## sa-04
Answer: NOT DOCUMENTED. PgBouncer and transaction-mode poolers are not mentioned anywhere; the documents only cover general pool settings, such as using `poolclass=NullPool` to turn pooling off.
Sources: core/pooling.rst:62-76, core/pooling.rst:617-623 (search for pgbouncer: no hits)

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. The value may not be available for UPDATE with RETURNING or for executemany; it is -1 when the DBAPI does not determine it; and some third-party drivers do not support it at all (check `supports_sane_rowcount`).
Sources: tutorial/data_update.rst:323-346

## sa-06
Answer: The Engine checks the log level only when it gets a new connection from the pool. A Session that is in a transaction therefore won't log SQL until that transaction ends and a new one begins with a new connection.
Sources: core/engines.rst:544-556

## sa-07
Answer: PostgreSQL's identifier limit is 63 characters. Longer generated names are cut down with a deterministic 4-character suffix taken from the md5 hash of the long name (e.g. `..._a79e`), so the same schema always gets the same name.
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents say `MutableDict.as_mutable()` makes in-place changes to the dictionary detectable (without it, `obj.json_value["key"] = "value"` goes unnoticed). They don't say whether changes inside nested dictionaries are tracked; the Mutation Tracking page is only an automodule stub.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:1-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it applies to unit-of-work inserts (Session.add plus flush/commit) and not to a plain `insert()`. `insert_default` applies to every INSERT however it is run. (`insert_default` works with dataclasses only if no `default` is set.)
Sources: faq/ormconfiguration.rst:431-474

## sa-10
Answer: selectinload puts up to 500 parent primary key values in each SELECT. insertmanyvalues uses a batch size of 1000 rows per INSERT for most backends. A per-dialect maximum number of bound parameters can lower that further (up to 32700; 999 on SQLite before 3.32.0). You can change the batch size with `insertmanyvalues_page_size` on the engine or per statement.
Sources: orm/queryguide/relationships.rst:828-832, core/connections.rst:2378-2416

## sa-11
Answer: By default (`cascade_scalar_deletes` not set), the association object, e.g. `a.ab`, stays in place. With `cascade_scalar_deletes=True`, setting the proxy to None removes the association object too, and `a.ab` becomes None. Collection-based proxies are different: they always remove the in-between object.
Sources: orm/extensions/associationproxy.rst:623-682

## sa-12
Answer: It can stay. In 2.0 the `future` parameter on `create_engine` (and `Session`) is kept for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table is a `dialect-table` directive whose content is not in the source text; the documents only say, for example, that insertmanyvalues works on "all supported SQL Server versions".
Sources: dialects/index.rst:27-33, core/connections.rst:1903, dialects/mssql.rst:3-6

## sa-14
Answer: "Bulk UPDATE by primary key", meaning `update(Model)` passed with a list of parameter dictionaries. It runs through DBAPI executemany, which usually cannot return rows, so RETURNING is not available. Bulk INSERT and UPDATE/DELETE with custom WHERE criteria do support `returning()`.
Sources: orm/queryguide/dml.rst:776-811, orm/queryguide/dml.rst:1158-1189

## sa-15
Answer: An SQLAlchemy `Enum` type. A `typing.Literal` made of strings links to `Enum` automatically. However, using a Literal with a PostgreSQL `CREATE TYPE` requires an explicit `sqlalchemy.Enum("new", "done", name=...)`, either in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1415-1421, orm/declarative_tables.rst:1464-1490, orm/declarative_tables.rst:1559-1598

## sa-16
Answer: Open a Connection, start the outer transaction with `connection.begin()`, and create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK and leaves the outer transaction as it was, so you can roll it back at the end. Since 2.0 no event handlers are needed to reset the nested transaction.
Sources: orm/session_transaction.rst:636-691

## sa-17
Answer: NOT DOCUMENTED. Neither pandas nor DataFrame appears in the documents.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. Without it the database name is treated as an ordinary filename and the other query arguments have no effect. Options meant for the `sqlite3` driver itself can instead go in `connect_args`.
Sources: errors.rst:307-336

## sa-19
Answer: Not with the default pool. Call `AsyncEngine.dispose()` before reusing an engine on a different loop; otherwise you may get a "Future attached to a different loop" RuntimeError. If one engine really must be shared across loops, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: No to both. The version counter works only in the `Session.flush` process because it compares the in-memory row; the documents say it does not apply to a multirow UPDATE/DELETE. Mapper-level events such as `before_update` apply only to flush and not to ORM-level INSERT/UPDATE/DELETE statements. To intercept those, use `SessionEvents.do_orm_execute`. (The versioning page names `Query.update()`; applying it to `session.execute(update(...))` is my inference from the events note, which covers ORM-level DML in general.)
Sources: orm/versioning.rst:12-20, orm/session_events.rst:350-363

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, like psycopg2 did. The parameter was added in 2.0.18.
Sources: dialects/postgresql.rst:355-393

## sa-22
Answer: NOT DOCUMENTED. The documents say the wait time is set with `create_engine(pool_timeout=...)` and that the pool blocks "for a fixed period of time" before raising the QueuePool timeout error, but they never give the default number of seconds.
Sources: errors.rst:81-93, core/pooling.rst:33-40

## sa-23
Answer: Only for children that are **currently loaded** in `parent.children`; the ORM sends a DELETE for each of them. If the collection is not loaded, the ORM sends no DELETE and no SELECT for the children. It deletes the parent row, and the database's ON DELETE CASCADE removes the child rows.
Sources: orm/cascades.rst:439-455

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
Sources: core/defaults.rst:784-795

## sa-25
Answer: Yes, but with composite primary keys it uses the tuple form of IN: `WHERE (a, b) IN ((?, ?), ...)`. SQL Server does not currently support this, and SQLite needs version 3.15 or later. SQLAlchemy does not check this ahead of time, so on a platform without support the database returns an error.
Sources: orm/queryguide/relationships.rst:834-846, orm/queryguide/relationships.rst:973-980