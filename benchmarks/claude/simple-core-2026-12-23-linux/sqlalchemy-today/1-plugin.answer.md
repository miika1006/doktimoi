The documents answer 18 of the 25 questions fully and 2 more in part. They don't answer sa-04, sa-08, sa-13, sa-17 or sa-22. sa-08 is only partly covered, and sa-20 is inferred from a general rule rather than stated.

## sa-01
Answer: If the database accepts connections but can't respond to a ping, pre_ping tries up to three times before giving up. It then raises the last database error it got. If the database is unavailable altogether, the first connect fails and that error is raised normally, with no retries.
Sources: core/pooling.rst:310-327

## sa-02
Answer: The external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/), listed for "IBM Netezza Performance Server". Its footnote says it "Supports version 1.3.x only at the moment", so the documents don't confirm it works with SQLAlchemy 2.1.
Sources: dialects/index.rst:113-116, dialects/index.rst:158, dialects/index.rst:163

## sa-03
Answer: Assign the SQL `null()` construct (`from sqlalchemy import null`; `obj.data = null()`). The ORM puts NULL straight into the INSERT and skips client- and server-side defaults. If you want plain `None` to be stored as NULL, declare the type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer. They only explain in general that you can disable pooling with `poolclass=NullPool`.
Sources: core/pooling.rst:62-76; core/connections.rst:564-571 (checked)

## sa-05
Answer: Yes. rowcount is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Some caveats apply: it is -1 when the DBAPI doesn't report it, availability with executemany depends on the DBAPI, and some third-party drivers don't support it.
Sources: tutorial/data_update.rst:323-346

## sa-06
Answer: The Engine checks the log level only when it gets a new connection from the pool. A Session that is in a transaction won't log SQL under the new setting until that transaction ends and a new one begins with a new connection.
Sources: core/engines.rst:544-556

## sa-07
Answer: PostgreSQL's identifier limit is 63 characters. Longer generated names are cut down in a repeatable way and end with a 4-character suffix taken from the md5 hash of the long name (e.g. `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents only say that `MutableDict.as_mutable()` from `sqlalchemy.ext.mutable` is the way to get in-place changes to a JSON dictionary detected. Without it, `obj.json_value["key"] = "value"` is not detected. Nothing covers nested dictionaries; the mutable API page is an autodoc stub.
Sources: core/custom_types.rst:307-335; orm/extensions/mutable.rst:8-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`, which accepts a callable. `default_factory` is a dataclass-only setting that runs only when the object is constructed, so it has no effect on a plain `insert()`. It only applies to unit-of-work inserts (Session.add plus flush/commit). `insert_default` applies to every INSERT however it is run. It can't be combined with `default` on the same column.
Sources: faq/ormconfiguration.rst:412-445

## sa-10
Answer: selectinload puts up to 500 parent primary-key values into each SELECT. insertmanyvalues defaults to a batch size of 1000 rows per INSERT for most backends. A per-dialect maximum parameter count can lower that: at most 32700, and 999 for SQLite before 3.32.0. You can change it with `create_engine(insertmanyvalues_page_size=...)` or the execution option of the same name.
Sources: orm/queryguide/relationships.rst:828-833; core/connections.rst:2360-2416

## sa-11
Answer: By default the association object (e.g. `a.ab`) stays in place. It is removed only when `cascade_scalar_deletes=True` is set on the association proxy, so that `a.b = None` makes `a.ab` None as well. Collection-based proxies behave differently: their association object is always removed, and whether the row is deleted depends on the relationship cascade.
Sources: orm/extensions/associationproxy.rst:660-678

## sa-12
Answer: It can stay. In 2.x the `future` parameter on `create_engine` and `Session` still exists for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table in dialects/index.rst comes from a `dialect-table` directive that isn't in the indexed text. Other pages only say "all supported SQL Server versions" for insertmanyvalues.
Sources: dialects/index.rst:27-40; core/connections.rst:1901-1914

## sa-14
Answer: "Bulk UPDATE by primary key", meaning `update(...)` run with a list of parameter dictionaries. It uses DBAPI executemany, which usually doesn't return rows. RETURNING does work with ORM bulk INSERT, upserts, and UPDATE/DELETE with custom WHERE criteria.
Sources: orm/queryguide/dml.rst:808-811, orm/queryguide/dml.rst:1158-1189, orm/queryguide/dml.rst:691-716

## sa-15
Answer: A non-native `Enum`, which is `VARCHAR`. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated. To get a PostgreSQL `CREATE TYPE` enum, you must use an explicit `Enum` (in the type map or on the column).
Sources: orm/declarative_tables.rst:1534-1573

## sa-16
Answer: Open a Connection and begin a transaction (optionally a SAVEPOINT too). Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK and leaves the outer transaction as it found it. At teardown, roll back the outer transaction.
Sources: orm/session_transaction.rst:651-696

## sa-17
Answer: NOT DOCUMENTED. The documents don't mention pandas or DataFrames.
Sources: orm/queryguide/select.rst:354-360 (checked); core/connections.rst (checked)

## sa-18
Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI options only when URI filenames are enabled. Without `uri=true`, the extra query arguments aren't added to the SQLite filename.
Sources: errors.rst:310-331

## sa-19
Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If you pass an engine to another loop, call `AsyncEngine.dispose()` before using it there, or you may get a "Future attached to a different loop" RuntimeError. If the engine really must be shared, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: The documents don't say this directly. They say ORM-enabled UPDATE/DELETE with WHERE criteria skips the unit of work, and that you intercept these operations with `SessionEvents.do_orm_execute`. My inference: the version check and `before_update` mapper events are part of the unit-of-work flush, so neither applies.
Sources: orm/queryguide/dml.rst:1013-1048; orm/session_events.rst:352

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return plain strings, like psycopg2. This parameter was added in 2.0.18.
Sources: dialects/postgresql.rst:369-393

## sa-22
Answer: NOT DOCUMENTED. The documents only say that the wait time is set with `create_engine(pool_timeout=...)`. They don't give its default.
Sources: errors.rst:88-93; core/pooling.rst:33-40

## sa-23
Answer: In the documented many-to-many setup (ON DELETE CASCADE on the association table, `passive_deletes=True` on the Child side), the ORM still loads `Parent.children` with a SELECT if it isn't loaded. It then sends DELETEs for the association rows and a DELETE for each Child loaded from `Parent.children`. It skips the SELECTs on each `Child.parents` collection.
Sources: orm/cascades.rst:544-623

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
Sources: core/defaults.rst:784-797

## sa-25
Answer: Yes, but it uses the tuple form of IN (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server doesn't support that, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so an unsupported database raises an error right away.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:835-845