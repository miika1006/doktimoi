## sa-01
Answer: Up to three times. This applies when the database accepts connections but cannot answer the "ping". After the third try, the last database error it received is raised. If the database cannot be reached at all, the first connect fails and that connect error is raised in the normal way.
Sources: core/pooling.rst:323-327

## sa-02
Answer: The external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/), listed for "IBM Netezza Performance Server". A footnote says it "supports version 1.3.x only at the moment", so the documents do not list it as supporting SQLAlchemy 2.1.
Sources: dialects/index.rst:111-116, dialects/index.rst:158, dialects/index.rst:163-166

## sa-03
Answer: Assign the `null()` SQL construct, for example `obj = MyObject(id=1, data=null())` with `from sqlalchemy import null`. The ORM puts NULL straight into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to mean NULL for every object, declare the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:134-230

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer. They describe general pool options such as NullPool, pre-ping and the QueuePool parameters, but give no settings for transaction-mode poolers.
Sources: core/pooling.rst:33-40, core/pooling.rst:714-744, orm/session_transaction.rst:660-713

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available when RETURNING or executemany is used (this depends on the DBAPI). It is -1 when the DBAPI cannot determine it.
Sources: tutorial/data_update.rst:288-336

## sa-06
Answer: The Engine checks the log level only when it gets a new connection from the pool. A Connection that is already active, or a Session in a transaction, will not log SQL under the new setting until it gets a new Connection. For a Session, that happens when the current transaction ends and a new one begins.
Sources: core/engines.rst:540-555

## sa-07
Answer: The limit is 63 characters, which is PostgreSQL's identifier limit. Names longer than 63 characters are shortened in a repeatable way: they end with a 4-character suffix taken from the md5 hash of the long name, for example `..._a79e`.
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents only say that `MutableDict.as_mutable()` makes in-place changes to the dictionary trackable. Without it, changes like `obj.json_value["key"] = "value"` are not detected. Nothing is said about changes inside nested dictionaries.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:8-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only option that runs only when the object is constructed, so a plain `insert()` never uses it; it only helps with unit-of-work inserts (`Session.add` plus flush or commit). `insert_default` applies to every INSERT however it is run. With `insert_default`, the attribute reads `None` on a newly built object.
Sources: faq/ormconfiguration.rst:420-445

## sa-10
Answer: selectinload sends up to 500 parent primary key values per SELECT. insertmanyvalues uses a default batch size of 1000 rows per INSERT on most backends. Each dialect also has a limit on bound parameters (at most 32700; 999 on SQLite before 3.32.0), which can make a batch smaller. You can change the batch size with `insertmanyvalues_page_size`.
Sources: orm/queryguide/relationships.rst:828-832, core/connections.rst:2378-2390

## sa-11
Answer: By default, the association object stays in place (`a.ab` remains). It is removed only if the proxy has `cascade_scalar_deletes=True`; then `a.b = None` also sets `a.ab` to None. Collection-based proxies behave differently: they always remove the association object.
Sources: orm/extensions/associationproxy.rst:623-678

## sa-12
Answer: It can stay. In 2.0 the `future` parameter on `create_engine()` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The documents only say "all supported SQL Server versions" (for insertmanyvalues) and never give a minimum version.
Sources: core/connections.rst:1898-1913, dialects/mssql.rst:3-177

## sa-14
Answer: The "bulk UPDATE by primary key" form, where you pass a list of parameter dictionaries to `Session.execute()` with `update()`. It uses DBAPI executemany, which usually cannot return rows. All the other forms in the table support RETURNING: bulk INSERT, INSERT with values, upsert, and UPDATE or DELETE with WHERE criteria.
Sources: orm/queryguide/dml.rst:28-44, orm/queryguide/dml.rst:808-811

## sa-15
Answer: An `Enum` whose `native_enum` defaults to False for a `Literal`. No type name is generated, so you get VARCHAR, not a PostgreSQL `CREATE TYPE`. To get a native PostgreSQL enum, use an explicit `Enum(..., name="...")`, for example in `type_annotation_map`.
Sources: orm/declarative_tables.rst:1407-1416, orm/declarative_tables.rst:1534-1575

## sa-16
Answer: Open a connection, start the outer transaction with `connection.begin()`, then create the session as `Session(bind=connection, join_transaction_mode="create_savepoint")`. The tested code's `commit()` and `rollback()` then work on savepoints. At teardown, close the session, call `trans.rollback()` and close the connection. Everything is undone, including the commits.
Sources: orm/session_transaction.rst:636-713

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrame do not appear anywhere in the documents.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. Without it, the database name is treated as a plain filename and the extra arguments do nothing. Arguments meant for the sqlite3 driver itself can go in `connect_args` instead.
Sources: errors.rst:307-338

## sa-19
Answer: Not with the default pool. Do not share one AsyncEngine across event loops. If you move it to another loop, call `AsyncEngine.dispose()` before using it there; otherwise you may get a "Future attached to a different loop" `RuntimeError`. If the engine really must be shared, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: ORM-enabled UPDATE and DELETE skip the unit-of-work automation and send one statement that matches many rows. To catch them with event handlers, the documents point to `SessionEvents.do_orm_execute`, which implies that mapper-level events such as `before_update` do not run. The documents do not say directly whether `version_id_col` is checked. They describe the version check only for UPDATEs the ORM itself sends during flush.
Sources: orm/queryguide/dml.rst:1013-1049, orm/versioning.rst:3-12

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine()`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return only strings, the way psycopg2 does.
Sources: dialects/postgresql.rst:358-391

## sa-22
Answer: NOT DOCUMENTED. The documents say the wait time is set with `create_engine(pool_timeout=...)`: the pool blocks "for a fixed period of time" and then raises the QueuePool timeout error. The default number of seconds is not given.
Sources: errors.rst:60-100, core/pooling.rst:33-40

## sa-23
Answer: Only for children already loaded in the `parent.children` collection. Each of those gets its own DELETE. If the collection is not loaded, the ORM sends no DELETE and no SELECT for the children. The database's ON DELETE CASCADE removes the remaining rows after the parent row is deleted.
Sources: orm/cascades.rst:442-458

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other option.
Sources: core/defaults.rst:784-795

## sa-25
Answer: Yes, but only where the database supports the "tuple" form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server does not support it, and SQLite needs version 3.15 or later. SQLAlchemy does not check this ahead of time; on a backend without support, the database returns an error.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:834-844