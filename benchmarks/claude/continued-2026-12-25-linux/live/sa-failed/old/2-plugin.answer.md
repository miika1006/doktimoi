I found answers to 20 of the 25 questions in the documents. Five are not documented: sa-04, sa-08, sa-13, sa-17 and sa-22. One answer may surprise you: in sa-02, the Netezza dialect only supports SQLAlchemy 1.3.x.

## sa-01
Answer: Up to three times. This only applies when the database accepts connections but can't answer the ping. After the third try it gives up and raises the last database error it received. If the database is not reachable at all, the first connect fails and that error is raised normally. If the ping does fail, that connection is recycled at once, and all other pooled connections older than the current time are invalidated.
Sources: core/pooling.rst:313-327

## sa-02
Answer: `nzalchemy`, the external dialect listed for "IBM Netezza Performance Server". Its footnote says it "Supports version 1.3.x only at the moment". So the documents do not show it supporting SQLAlchemy 2.1.
Sources: dialects/index.rst:88-113, dialects/index.rst:158

## sa-03
Answer: Assign `null()` (`from sqlalchemy import null`), for example `MyObject(id=1, data=null())`. This puts SQL NULL directly into the INSERT and skips both client-side and server-side defaults. Another option is to declare the column type with `.evaluates_none()`, such as `String(50).evaluates_none()`. The ORM then sends the Python value `None` as NULL instead of leaving the column out.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer or transaction-mode poolers. They only describe turning off SQLAlchemy's own pooling in general with `poolclass=NullPool`.
Sources: core/pooling.rst:62-76; checked orm/session_transaction.rst:444-477 and errors.rst:215-235

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not the row was actually changed. It may not be available for UPDATEs that use RETURNING or executemany; that depends on the DBAPI. When the DBAPI can't determine it, the value is -1.
Sources: tutorial/data_update.rst:288-351

## sa-06
Answer: The Engine checks the log level only when a new connection is taken from the pool. An open Session in a transaction keeps its current connection, so it won't log SQL until that transaction ends and a new one begins with a new connection.
Sources: core/engines.rst:540-557

## sa-07
Answer: Up to 63 characters, which is PostgreSQL's identifier limit. Longer names are cut short in a deterministic way and end with a 4-character suffix taken from the md5 hash of the long name, for example `..._a79e`.
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents only say that in-place changes are not detected by default, and that `MutableDict.as_mutable(...)` from `sqlalchemy.ext.mutable` adds change tracking for a dictionary-shaped JSON structure. They don't say whether changes inside nested dictionaries are tracked; the API page is only an automodule directive with no text.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:1-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it works only with unit of work (`Session.add` plus flush/commit) and not with a plain `insert()`. `insert_default` applies to INSERT statements however they are run. It can't be combined with `default`.
Sources: faq/ormconfiguration.rst:431-474, faq/ormconfiguration.rst:412-418

## sa-10
Answer:
- **selectinload:** up to 500 parent primary key values per SELECT.
- **insertmanyvalues:** the batch size defaults to 1000 rows for most backends. A per-dialect "max number of parameters" limit can lower it for a given statement; the largest such limit is 32700, and SQLite before 3.32.0 uses 999.
- **Changing it:** set `insertmanyvalues_page_size` on `create_engine`, or as an execution option.
Sources: orm/queryguide/relationships.rst:828-833, core/connections.rst:2376-2416

## sa-11
Answer: By default it stays in place. With `cascade_scalar_deletes` turned on, setting the proxy to `None` also removes the association object, so `a.ab` becomes `None`. Collection-based proxies behave differently: the association object is always removed, and whether its row is deleted depends on the relationship's cascade setting.
Sources: orm/extensions/associationproxy.rst:653-682

## sa-12
Answer: It can stay. In 2.x, the `future` parameter of `create_engine` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table in dialects/index.rst is a directive that wasn't included in the indexed text. The insertmanyvalues section only says "all supported SQL Server versions".
Sources: dialects/index.rst:27-55, core/connections.rst:1901-1914

## sa-14
Answer: Bulk UPDATE by primary key, meaning `update(User)` passed with a list of parameter dictionaries. It runs through DBAPI executemany, which normally doesn't return rows, so RETURNING is not available. ORM UPDATE and DELETE with custom WHERE criteria do support `returning()`.
Sources: orm/queryguide/dml.rst:776-815, orm/queryguide/dml.rst:1158-1189

## sa-15
Answer: A string-only `typing.Literal` is linked to SQLAlchemy's `Enum` type automatically. A Literal with non-string values raises an error unless you map it to another type. To get a named PostgreSQL `CREATE TYPE` enum, use an explicit `sqlalchemy.Enum("new", "done", name=...)`, either in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1415-1421, orm/declarative_tables.rst:1483-1510, orm/declarative_tables.rst:1559-1598

## sa-16
Answer:
1. Open a connection and start the outer transaction with `conn.begin()`.
2. Create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN, COMMIT and ROLLBACK and leaves the outer transaction as it was.
3. In teardown, close the Session, roll back the outer transaction, and close the connection.
Sources: orm/session_transaction.rst:647-713

## sa-17
Answer: NOT DOCUMENTED. The documents don't mention pandas or DataFrames.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. Without it, the database name is treated as an ordinary filename and the extra query arguments have no effect. Arguments meant for the sqlite3 driver itself can also be passed through `connect_args`.
Sources: errors.rst:307-338

## sa-19
Answer: Not with the default pool: one `AsyncEngine` should not be shared across event loops. If an engine moves from one loop to another, call `AsyncEngine.dispose()` before using it on the new loop; otherwise you may get a "Future attached to a different loop" `RuntimeError`. If they must share one engine, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: No to both. The version counter only applies during `Session.flush`, not to multi-row UPDATE or DELETE statements. Mapper flush events such as `before_update` also apply only to flush, not to ORM-enabled UPDATE/DELETE. To intercept those statements, use `SessionEvents.do_orm_execute`.
Sources: orm/versioning.rst:3-20, orm/session_events.rst:350-363, orm/queryguide/dml.rst:1013-1049

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, as psycopg2 did. The parameter was added in 2.0.18.
Sources: dialects/postgresql.rst:355-393

## sa-22
Answer: NOT DOCUMENTED. The documents only say the wait is set with `create_engine(pool_timeout=...)` and that the pool "will block for a fixed period of time" before raising the QueuePool timeout error. No default number of seconds is given.
Sources: errors.rst:81-93, core/pooling.rst:33-40

## sa-23
Answer: Only for children that are already loaded in the `parent.children` collection; the ORM sends a DELETE for each of them. If the collection is not loaded, the ORM sends no DELETEs and no SELECT for those children. It then deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
Sources: orm/cascades.rst:436-455

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other `Identity()` options.
Sources: core/defaults.rst:784-804

## sa-25
Answer: Yes, but it uses the "tuple" form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support this syntax, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this ahead of time, so an unsupported database returns an error right away.
Sources: orm/queryguide/relationships.rst:835-846, orm/queryguide/relationships.rst:973-980
