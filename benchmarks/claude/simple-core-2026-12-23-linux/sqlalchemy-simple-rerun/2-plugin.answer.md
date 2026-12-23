I found answers for 20 of the 25 questions. Five are not in the documents: sa-04, sa-08, sa-13, sa-17 and sa-22. sa-08 and sa-13 come close: the docs that would cover them are only stubs or tables that never got extracted. Two answers rest partly on my own inference, and I've marked them: the version check in sa-20 and the 2.1 caveat in sa-02.

## sa-01
Answer: Up to three times. This only applies when the database accepts connections but can't answer the "ping". After the third try it gives up and raises the last database error it got. If the database can't be reached at all, the first connect attempt fails and that error is raised normally.
Sources: core/pooling.rst:323-327

## sa-02
Answer: `nzalchemy` (https://pypi.org/project/nzalchemy/), which is an external dialect. Its footnote says it "Supports version 1.3.x only at the moment." My inference: that means it may not work with SQLAlchemy 2.1.
Sources: dialects/index.rst:110-115, dialects/index.rst:136-160

## sa-03
Answer: Assign the `null()` SQL construct (`from sqlalchemy import null`; `obj.data = null()`). The ORM puts this in the INSERT as is, skipping client- and server-side defaults, so NULL is stored. Plain `None` counts as "never assigned", so the server default is used. The other approach applies to every row: declare the type with `.evaluates_none()` (e.g. `String(50).evaluates_none()`), and then `None` is always sent as NULL.
Sources: orm/persistence_techniques.rst:160-200, orm/persistence_techniques.rst:214-229

## sa-04
Answer: NOT DOCUMENTED. The docs never mention PgBouncer or transaction-mode poolers. They only cover general pool switching, e.g. `poolclass=NullPool` to turn pooling off.
Sources: core/pooling.rst:62-76, core/connections.rst:405-419

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. The docs add three caveats: rowcount may be missing for statements that use RETURNING or for executemany calls, it depends on the DBAPI, and it is -1 when the DBAPI doesn't report it.
Sources: tutorial/data_update.rst:288-297, tutorial/data_update.rst:325-334

## sa-06
Answer: The Engine only checks the log level when it gets a new connection from the pool. A Session already in a transaction won't log SQL until that transaction ends and a new one begins with a new connection.
Sources: core/engines.rst:546-558

## sa-07
Answer: Up to 63 characters, which is PostgreSQL's identifier limit. Longer generated names are shortened in a fixed, repeatable way, ending in a 4-character suffix taken from the md5 hash of the full name.
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The docs only show that `MutableDict.as_mutable(...)` adds change tracking for a dictionary-style JSON column. The Mutation Tracking page is just an API stub, and the nested-dictionary behaviour isn't extracted.
Sources: core/custom_types.rst:319-335, orm/extensions/mutable.rst:3-32

## sa-09
Answer: Use `mapped_column(insert_default=<callable>)`, or `default=` (one or the other, not both). `default_factory` is for dataclasses only and runs only when the object is constructed, so a plain `insert()` never uses it. `insert_default` and `default` are used in INSERT statements. With `insert_default`, the new object shows `None` until it is flushed.
Sources: faq/ormconfiguration.rst:420-440, faq/ormconfiguration.rst:447-473

## sa-10
Answer:
- **selectinload:** up to 500 parent primary key values per SELECT.
- **insertmanyvalues:** 1000 rows per INSERT for most backends. A dialect-specific maximum number of parameters can lower this per statement (at most 32700; 999 on SQLite older than 3.32.0).
- **Changing it:** set `insertmanyvalues_page_size` on the engine, as an execution option, or on the statement.
Sources: orm/queryguide/relationships.rst:830-834, core/connections.rst:2375-2397

## sa-11
Answer: By default (`cascade_scalar_deletes` not set), the association object, e.g. `a.ab`, stays in place. With `AssociationProxy.cascade_scalar_deletes=True`, setting the proxy to None also removes it (`a.ab is None`). Collection-based proxies behave differently: they always remove the association object.
Sources: orm/extensions/associationproxy.rst:653-682

## sa-12
Answer: It can stay. In 2.x the `future` parameter on `create_engine` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table in dialects/index.rst is a directive that wasn't extracted. Elsewhere the docs only say "all supported SQL Server versions" without naming a minimum.
Sources: dialects/index.rst:25-34, core/connections.rst:1901-1916, dialects/mssql.rst

## sa-14
Answer: The "bulk UPDATE by primary key", i.e. `update()` with a list of parameter dictionaries. It runs through DBAPI executemany, which usually can't return rows. Bulk INSERT and ORM UPDATE/DELETE with custom WHERE criteria do support RETURNING.
Sources: orm/queryguide/dml.rst:808-811, orm/queryguide/dml.rst:1179-1189

## sa-15
Answer: SQLAlchemy's `Enum` type with `native_enum=False`, so no type name is generated and the column is `VARCHAR`. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `sqlalchemy.Enum(..., name=...)`, either in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1407-1421, orm/declarative_tables.rst:1555-1585

## sa-16
Answer:
1. Open a connection and start the outer transaction: `trans = connection.begin()`.
2. Bind the Session to that connection: `Session(bind=connection, join_transaction_mode="create_savepoint")`.
3. The Session's BEGIN/COMMIT/ROLLBACK then use SAVEPOINTs, so the outer transaction is left as it was.
4. At teardown, roll back the outer transaction.

In 2.0 and later you don't need event handlers to reset the nested transaction.
Sources: orm/session_transaction.rst:640-660, orm/session_transaction.rst:678-691

## sa-17
Answer: NOT DOCUMENTED. The documents don't mention pandas or DataFrames.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. Without it the database name is treated as an ordinary filename and the extra arguments do nothing. Options meant for the `sqlite3` driver itself can instead go in `connect_args`.
Sources: errors.rst:307-338

## sa-19
Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If an engine moves from one loop to another, call `AsyncEngine.dispose()` before reusing it, or you may get a "Future attached to a different loop" RuntimeError. If it really must be shared, turn pooling off with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer:
- **Listeners:** No. `before_update` and the other mapper events only fire during a Session flush, not for ORM-enabled `update()`. To catch those statements, use `SessionEvents.do_orm_execute`.
- **Version check:** My inference is that `version_id_col` is not checked either. The version counter is updated and checked during the unit-of-work flush, and ORM-enabled UPDATE bypasses the unit of work.
Sources: orm/session_events.rst:350-363, orm/queryguide/dml.rst:1017-1049, orm/declarative_config.rst:199-212

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`. All the PostgreSQL DBAPIs then return network types as strings. psycopg and asyncpg return `ipaddress` objects by default.
Sources: dialects/postgresql.rst:369-391

## sa-22
Answer: NOT DOCUMENTED. The docs say the wait is set by `create_engine(pool_timeout=...)`, but the default number of seconds isn't in the extracted text.
Sources: errors.rst:88-93, core/pooling.rst:24-36

## sa-23
Answer: In the many-to-many example, the ORM still sends DELETEs for each `Child` loaded from `Parent.children`. If that collection isn't loaded, it first SELECTs it. It also deletes the parent's rows in the association table. Because of `passive_deletes=True`, it skips the SELECTs on each child's `Child.parents` collection.
Sources: orm/cascades.rst:600-623

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other `Identity()` parameters.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, with one exception: on backends without "tuple IN" support, currently SQL Server and very old SQLite versions, composite primary keys are its main limitation. All other included backends support it.
Sources: orm/queryguide/relationships.rst:973-980