## sa-01
Answer: If the database accepts connections but cannot answer the ping, pre_ping tries up to three times. After that it gives up and raises the last database error it received. If the database cannot be reached at all, the initial connect fails and that error is raised in the normal way.
Sources: core/pooling.rst:322-327

## sa-02
Answer: The external dialect listed for IBM Netezza Performance Server is `nzalchemy`. However, its footnote says it "Supports version 1.3.x only at the moment", so the documents list no Netezza dialect that works with SQLAlchemy 2.1.
Sources: dialects/index.rst:113, dialects/index.rst:158, dialects/index.rst:163

## sa-03
Answer: Assign `null()` (`from sqlalchemy import null`), for example `obj.data = null()`. The ORM then puts SQL NULL straight into the INSERT and skips both client-side and server-side defaults. If you want a plain `None` to be stored as NULL instead, declare the column's type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:150-221

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer or transaction-mode poolers; they only describe in general how to turn off pooling with `poolclass=NullPool` and how to change reset-on-return.
Sources: core/pooling.rst:62-76, core/pooling.rst:125-183

## sa-05
Answer: Yes. `rowcount` is the number of rows matched by the WHERE clause, whether or not the row was actually changed. The caveats: it may not be available for UPDATE with RETURNING or for executemany, depending on the DBAPI. It is `-1` when the DBAPI does not report a count.
Sources: tutorial/data_update.rst:323-334

## sa-06
Answer: The Engine checks the log level only when a new connection is taken from the pool. A Session that is already in a transaction keeps its current connection. It will log SQL under the new setting only after that transaction ends and a new one begins.
Sources: core/engines.rst:544-556

## sa-07
Answer: Up to 63 characters, which is PostgreSQL's identifier limit. Longer generated names are shortened in a repeatable way and given a 4-character suffix taken from the md5 hash of the long name, for example `..._a79e`.
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents only say that `MutableDict.as_mutable()` adds in-place change tracking for a dictionary-style JSON structure. Without it, `obj.json_value["key"] = "value"` is not detected. Nothing is said about nested dictionaries, and the Mutable API page is an autodoc stub with no text.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:1-32

## sa-09
Answer: Use `mapped_column.insert_default` instead. `default_factory` is a dataclass-only parameter and runs only when the object is constructed, so it works only for unit-of-work inserts (Session.add plus flush/commit) and not for a plain `insert()`. `insert_default` applies to INSERT statements however they are run. With dataclasses, you can use it only if no `default` is set.
Sources: faq/ormconfiguration.rst:431-473

## sa-10
Answer:
- **selectinload:** puts up to 500 parent primary key values into each SELECT.
- **insertmanyvalues:** the batch size defaults to 1000 rows for most backends. A per-dialect maximum number of parameters can lower it further for a given statement; the largest is 32700, and SQLite before 3.32.0 uses 999.
- **Changing it:** set `insertmanyvalues_page_size` on the engine or as an execution option.
Sources: orm/queryguide/relationships.rst:830-834, core/connections.rst:2351-2416

## sa-11
Answer: Without `cascade_scalar_deletes`, the association object (for example `a.ab`) stays in place. With `cascade_scalar_deletes=True`, setting `a.b = None` also removes it, so `a.ab is None`. Collection-based proxies behave differently: they always remove the association object, and whether its row is deleted depends on the relationship cascade.
Sources: orm/extensions/associationproxy.rst:623-682

## sa-12
Answer: It can stay. In 2.0, the `future` parameter of `create_engine` and `Session` is still accepted for backwards compatibility. If you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table for included dialects is built by a `dialect-table` directive that the documents do not show. The only related statement is that insertmanyvalues supports "all supported SQL Server versions".
Sources: dialects/index.rst:27-55, dialects/mssql.rst:3-182, core/connections.rst:1903

## sa-14
Answer: The "bulk UPDATE by primary key" feature, where you pass a list of parameter dictionaries. It goes through DBAPI executemany, which usually cannot return result rows. ORM bulk INSERT and ORM UPDATE/DELETE with WHERE criteria do support `returning()`.
Sources: orm/queryguide/dml.rst:808-811, orm/queryguide/dml.rst:1158-1189

## sa-15
Answer: An `Enum` that is not native: `native_enum` defaults to `False` for a `Literal`, no type name is generated, and the column is `VARCHAR`. The Literal must contain only strings, otherwise you get an error. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `Enum("new", "done", name="...")`, either in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1534-1598, orm/declarative_tables.rst:1483-1510

## sa-16
Answer:
1. Open a Connection and begin the outer transaction on it.
2. Create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`.

The Session then uses SAVEPOINTs for its BEGIN, COMMIT and ROLLBACK, so the outer transaction stays as it was passed in and can be rolled back at the end. Since 2.0, no event handlers are needed to reset the nested transaction.
Sources: orm/session_transaction.rst:636-691

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrames are not mentioned anywhere in the documents.
Sources: none

## sa-18
Answer: You need to add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads options like `mode=ro` only when URI filenames are turned on. SQLAlchemy adds unrecognised query arguments to the SQLite URI filename only when `uri=true` is present.
Sources: errors.rst:310-331

## sa-19
Answer: Not with the default pool. An AsyncEngine should not be shared across event loops. If you move an engine to a new loop, call `AsyncEngine.dispose()` before using it there, or you may get a `RuntimeError` ("...attached to a different loop"). If one engine really must be shared between loops, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-997

## sa-20
Answer: No to both.
- **Version check:** versioning only applies during `Session.flush()`. It does not apply to multi-row UPDATE/DELETE statements, which have no access to the in-memory row contents.
- **Listeners:** mapper events such as `before_update` also run only during the flush, not for ORM-level UPDATE/DELETE. To intercept those statements, use `SessionEvents.do_orm_execute`.
Sources: orm/versioning.rst:12-20, orm/session_events.rst:350-363

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, as psycopg2 did. The parameter was added in 2.0.18.
Sources: dialects/postgresql.rst:369-393

## sa-22
Answer: NOT DOCUMENTED. The documents only say that the wait is set with `create_engine(pool_timeout=...)` and that the pool blocks "for a fixed period of time" before raising the QueuePool timeout error; no default number of seconds is given.
Sources: errors.rst:81-93, core/pooling.rst:33-40

## sa-23
Answer: The ORM sends its own DELETE only for children that are currently loaded in the `parent.children` collection. If the collection is not loaded, the ORM sends no DELETE and no SELECT for those children, because `passive_deletes=True` is set. It deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
Sources: orm/cascades.rst:439-462

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax, and all other Identity options are ignored.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, but it uses the "tuple IN" form, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server does not support this, and SQLite needs version 3.15 or later. SQLAlchemy does not check this in advance, so an unsupported database returns an error immediately. All other included backends support it.
Sources: orm/queryguide/relationships.rst:836-846, orm/queryguide/relationships.rst:973-980