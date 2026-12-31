## sa-01
Answer: If the database accepts connections but doesn't answer the ping, pre-ping tries up to three times, then raises the last database error it got. If the database can't be reached at all when pre-ping runs, the first connect attempt fails and that connection error is raised as usual.
Sources: core/pooling.rst:323-327

## sa-02
Answer: Use the external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/), listed for "IBM Netezza Performance Server". Its footnote says it "Supports version 1.3.x only at the moment", so the documents do not show support for SQLAlchemy 2.1.
Sources: dialects/index.rst:111-113, dialects/index.rst:158, dialects/index.rst:163

## sa-03
Answer: For that one object, assign the `null()` SQL construct (`from sqlalchemy import null`; `obj.data = null()`). The ORM puts it into the INSERT as SQL NULL, skipping both client-side and server-side defaults. If you want plain `None` to always mean NULL for that column, declare the type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. PgBouncer is not mentioned anywhere in the documents; the pooling docs only show in general terms how to turn off SQLAlchemy's own pooling with `poolclass=NullPool`.
Sources: core/pooling.rst:62-76, core/connections.rst:564-571

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Two caveats: with RETURNING or executemany it may not be available (this depends on the DBAPI), and it is `-1` when the DBAPI can't determine it.
Sources: tutorial/data_update.rst:323-334

## sa-06
Answer: The Engine checks the log level only when it takes a new connection from the pool. A Session that is in a transaction keeps logging under the old setting until that transaction ends and a new one begins with a new connection. Log level `logging.INFO` on `sqlalchemy.engine` turns on SQL output.
Sources: core/engines.rst:514-517, core/engines.rst:546-562

## sa-07
Answer: PostgreSQL's identifier limit is 63 characters. Generated names longer than that are cut down in a repeatable way and given a 4-character suffix taken from the md5 hash of the long name (e.g. `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents say only that `MutableDict.as_mutable(...)` makes in-place changes such as `obj.json_value["key"] = "value"` detectable; they say nothing about changes inside nested dictionaries (the mutable extension page is just autodoc directives).
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:1-32

## sa-09
Answer: Use `mapped_column(insert_default=...)` with a callable. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it has no effect on a plain `insert()`; it only works for objects saved through the unit of work (`Session.add()` with flush/commit). `insert_default` applies to INSERTs however they are run. `default` and `insert_default` can't be used together.
Sources: faq/ormconfiguration.rst:431-445, faq/ormconfiguration.rst:414-418

## sa-10
Answer: selectinload puts up to 500 parent primary-key values into each SELECT. The insertmanyvalues batch size defaults to 1000 rows per INSERT for most backends. A per-dialect maximum number of bound parameters can lower that per statement (at most 32700; 999 on SQLite older than 3.32.0). You can change the batch size with `create_engine(insertmanyvalues_page_size=...)` or the `insertmanyvalues_page_size` execution option.
Sources: orm/queryguide/relationships.rst:830-834, core/connections.rst:2378-2416

## sa-11
Answer: By default the association object (e.g. `a.ab`) stays in place. It is removed (`a.ab` becomes None) only if the proxy is set up with `cascade_scalar_deletes=True`. This differs from collection proxies, which always remove the association object; whether its row is deleted depends on the relationship's cascade setting.
Sources: orm/extensions/associationproxy.rst:660-678

## sa-12
Answer: It can stay. In 2.0, `future` on `create_engine()` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The page on supported database versions uses a `dialect-table` directive that the index does not expand, so no SQL Server minimum appears; other pages say only "all supported SQL Server versions".
Sources: dialects/index.rst:20-33, core/connections.rst:1903

## sa-14
Answer: The "bulk UPDATE by primary key" form: `update(Model)` passed to `Session.execute()` together with a list of parameter dictionaries. It can't use RETURNING because it runs through DBAPI executemany, which normally returns no rows. Bulk INSERT, INSERT with values, upsert, and UPDATE/DELETE with WHERE criteria all support RETURNING.
Sources: orm/queryguide/dml.rst:30-43, orm/queryguide/dml.rst:808-811

## sa-15
Answer: A non-native `Enum`, created as `VARCHAR`. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated. To get a PostgreSQL `CREATE TYPE` enum instead, give an explicit `sqlalchemy.Enum(..., name="...")`, either in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1550-1580

## sa-16
Answer: Open a Connection and start the outer transaction with `conn.begin()`. Then create the Session as `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session uses SAVEPOINTs for its own BEGIN/COMMIT/ROLLBACK, so the outer transaction is left as it was, and you roll it back at teardown. From 2.0, no event handlers are needed to reset the nested transaction.
Sources: orm/session_transaction.rst:636-691

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrames are not mentioned anywhere in the documents.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. Without it the database name is treated as an ordinary file name and the extra query arguments have no effect. Options meant for the `sqlite3` driver itself can instead go in `connect_args`.
Sources: errors.rst:310-331

## sa-19
Answer: Not with the default pool. Each event loop should have its own engine, or you should call `AsyncEngine.dispose()` before reusing the engine in another loop; otherwise you can get "Task … got Future attached to a different loop". If one engine really must be shared across loops, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: `before_update` and the other mapper-level persistence events apply only to the Session flush, not to ORM-enabled UPDATE/DELETE; to intercept those, use `SessionEvents.do_orm_execute`. ORM-enabled UPDATE/DELETE skips unit-of-work automation, and the version counter is described as updated and checked within the flush. My inference from this is that `version_id_col` is not checked, but no document says so directly.
Sources: orm/session_events.rst:350-363, orm/queryguide/dml.rst:1017-1050, orm/declarative_config.rst:199-203

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine()`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, as psycopg2 does.
Sources: dialects/postgresql.rst:369-391

## sa-22
Answer: NOT DOCUMENTED. The documents say the wait is set with `create_engine(pool_timeout=...)` and that the pool blocks "for a fixed period of time" before raising the QueuePool timeout error, but they give no default number of seconds.
Sources: errors.rst:81-93, core/pooling.rst:33-40

## sa-23
Answer: For a one-to-many relationship, the ORM sends a DELETE only for children **currently loaded** in `parent.children`. If the collection is unloaded, it emits no SELECT and no DELETE for children, deletes the parent row, and lets ON DELETE CASCADE remove the children. In the many-to-many setup, the ORM loads `Parent.children` if needed, deletes the association rows, and then sends a DELETE for each child it loaded.
Sources: orm/cascades.rst:428-455, orm/cascades.rst:604-620

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other `Identity()` option.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, but with composite primary keys it uses the tuple form of IN (`WHERE (a, b) IN ((?, ?), …)`). SQL Server doesn't support that, and SQLite needs at least version 3.15. SQLAlchemy doesn't check this in advance; on an unsupported backend the database returns an error.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:836-843
