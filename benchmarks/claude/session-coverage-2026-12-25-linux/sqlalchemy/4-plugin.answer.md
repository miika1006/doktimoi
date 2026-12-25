## sa-01
Answer: If the database accepts connections but doesn't answer the ping, pre_ping tries up to three times. After that it gives up and raises the last database error it received. If the database can't be reached at all, the first connect fails and that connection error is raised normally.
Sources: core/pooling.rst:323-327

## sa-02
Answer: IBM Netezza Performance Server uses the external dialect `nzalchemy`. A footnote says it "Supports version 1.3.x only at the moment", so the docs list no Netezza dialect that works with 2.1.
Sources: dialects/index.rst:111-113, dialects/index.rst:158-162

## sa-03
Answer: Assign the SQL `null()` construct (`from sqlalchemy import null`; `obj.data = null()`). It always puts SQL NULL into the INSERT and skips both client-side and server-side defaults. To make a plain `None` store NULL instead, declare the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. PgBouncer does not appear anywhere in the documents. They only cover general pool options such as poolclass=NullPool and pool_reset_on_return.
Sources: core/pooling.rst:62-76, core/pooling.rst:171-183

## sa-05
Answer: Yes. rowcount is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Two caveats: it may not be available for UPDATEs that use RETURNING or executemany (this depends on the DBAPI), and it is -1 when the DBAPI can't determine it.
Sources: tutorial/data_update.rst:325-334

## sa-06
Answer: The Engine checks the logging level only when it gets a new connection from the pool. A Connection that is already active, or a Session that is in a transaction, won't log under the new setting until it gets a new connection. For a Session, that happens after the current transaction ends and a new one begins.
Sources: core/engines.rst:544-556

## sa-07
Answer: PostgreSQL's identifier limit is 63 characters. Longer generated names are shortened in a fixed, repeatable way, ending in a 4-character suffix taken from the md5 hash of the long name (for example `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents only say that MutableDict.as_mutable() makes in-place changes such as `obj.json_value["key"] = "value"` trackable. Without it, only replacing the whole value is detected. They don't say anything about changes inside nested dictionaries.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:3-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is for dataclasses only and runs only when the object is constructed, so it works with Session.add()/flush/commit but not with a plain `insert()`. insert_default applies to every INSERT, however it is run. With dataclasses, insert_default can be used only when no `default` is set.
Sources: faq/ormconfiguration.rst:431-474

## sa-10
Answer: selectinload puts up to 500 parent primary key values into one SELECT. insertmanyvalues defaults to 1000 rows per INSERT on most backends. Each dialect also has a maximum number of bound parameters (at most 32700; 999 on SQLite before 3.32.0), which can lower the batch size. You can change the batch size with `insertmanyvalues_page_size`, either on the engine or per statement.
Sources: orm/queryguide/relationships.rst:828-832, core/connections.rst:2378-2416

## sa-11
Answer: By default, the association object (`a.ab`) stays in place. It is removed only if the proxy has `cascade_scalar_deletes=True`. Collection-based proxies behave differently: they always remove the association object.
Sources: orm/extensions/associationproxy.rst:663-682

## sa-12
Answer: It can stay. In 2.x the `future` parameter of create_engine and Session is still accepted for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table in dialects/index.rst is built by a directive that isn't expanded in the source text. Other pages only say "all supported SQL Server versions" (for example for insertmanyvalues), without a minimum version.
Sources: dialects/index.rst:27-47, core/connections.rst:1901-1914

## sa-14
Answer: "Bulk UPDATE by primary key", meaning `update(Model)` passed to Session.execute() with a list of parameter dictionaries. It runs through DBAPI executemany, which usually can't return rows, so RETURNING isn't available.
Sources: orm/queryguide/dml.rst:808-811

## sa-15
Answer: You get a SQLAlchemy `Enum` with `native_enum=False`. No name is generated and the column is created as `VARCHAR`, not a PostgreSQL `CREATE TYPE` enum. To get a native PostgreSQL enum, give an explicit `Enum(..., name=...)`, either in the type_annotation_map or in mapped_column().
Sources: orm/declarative_tables.rst:1407-1421, orm/declarative_tables.rst:1534-1598

## sa-16
Answer: Open a Connection, begin a non-ORM transaction on it, and bind the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK and leaves the outer transaction as it found it. At teardown, close the Session, roll back the outer transaction and close the connection. Since 2.0, no event handlers are needed to reset the nested transaction.
Sources: orm/session_transaction.rst:636-691

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrame don't appear anywhere in the documents.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. Without it, the database name is treated as an ordinary filename and the extra query arguments have no effect. Options meant for the sqlite3 driver itself can be passed with `connect_args` instead.
Sources: errors.rst:307-338

## sa-19
Answer: Not with the default pool. To move an engine to another event loop, call `AsyncEngine.dispose()` before reusing it there; otherwise you may get a "Future attached to a different loop" RuntimeError. If one engine has to be shared between loops, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: Neither, as far as the documents show. ORM-enabled UPDATE/DELETE skips the unit of work and emits a single statement. To hook into these operations with events, the docs point to `SessionEvents.do_orm_execute`. They describe version_id_col as being updated and checked inside the unit of work flush process. That it isn't checked for `session.execute(update(...))`, and that before_update doesn't run, is my inference; the documents don't say it directly.
Sources: orm/queryguide/dml.rst:1013-1052, orm/declarative_config.rst:199-203

## sa-21
Answer: Pass `native_inet_types=False` to create_engine, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, like psycopg2 did. Added in 2.0.18.
Sources: dialects/postgresql.rst:369-393

## sa-22
Answer: NOT DOCUMENTED. The documents only say that the wait is set with `create_engine(pool_timeout=...)` and that the pool blocks "for a fixed period of time" before raising the QueuePool limit error. They give no default number of seconds.
Sources: errors.rst:81-93, core/pooling.rst:33-40

## sa-23
Answer: Only for children that are already loaded in `parent.children`. The ORM sends a DELETE for each loaded child. If the collection isn't loaded, it sends no DELETE and, because of passive_deletes=True, doesn't SELECT them either. It then deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
Sources: orm/cascades.rst:439-462

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, but only on backends that support the "tuple IN" form, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance; an unsupported database returns an error right away.
Sources: orm/queryguide/relationships.rst:834-846, orm/queryguide/relationships.rst:973-980