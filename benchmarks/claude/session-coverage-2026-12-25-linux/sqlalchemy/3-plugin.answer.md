Searching is done, and all 25 answers come from the docs. Five questions aren't answered by the documentation: sa-04, sa-08, sa-13, sa-17 and sa-22.

## sa-01
Answer: If the database accepts connections but can't answer the "ping", pre-ping tries up to three times. Then it gives up and raises the last database error it got. If the database isn't reachable at all, the first connect simply fails and that connect error is raised in the normal way.
Sources: core/pooling.rst:323-327

## sa-02
Answer: The external dialect package is `nzalchemy` (https://pypi.org/project/nzalchemy/). A footnote says it "Supports version 1.3.x only at the moment", so the docs don't list a Netezza dialect that works with 2.1.
Sources: dialects/index.rst:111-113, dialects/index.rst:150-152, dialects/index.rst:163

## sa-03
Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`; `obj.data = null()`). The ORM then puts NULL directly in the INSERT and skips both client-side and server-side defaults. Another option is to declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`. The ORM then sends a Python `None` as NULL instead of leaving the column out.
Sources: orm/persistence_techniques.rst:150-228

## sa-04
Answer: NOT DOCUMENTED. PgBouncer isn't mentioned anywhere. The docs only describe general pool options, such as turning pooling off with `poolclass=NullPool`.
Sources: core/pooling.rst:62-76, core/pooling.rst:185-198, core/connections.rst:573-614

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Some exceptions apply: with RETURNING or executemany it may not be available (this depends on the DBAPI), it is `-1` when the DBAPI can't tell, and some third-party drivers don't support it at all (see `supports_sane_rowcount`).
Sources: tutorial/data_update.rst:322-346

## sa-06
Answer: The Engine only checks the log level when it gets a new connection from the pool. An open Session keeps using its current connection until the current transaction ends. Its SQL is logged once a new transaction begins with a new connection.
Sources: core/engines.rst:544-556

## sa-07
Answer: Up to 63 characters, which is PostgreSQL's identifier limit. Longer generated names are shortened in the same way every time, ending in a 4-character suffix taken from the md5 hash of the long name (e.g. `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The docs only say that `MutableDict.as_mutable()` adds change tracking for in-place changes to the dictionary, and that without it changes like `obj.json_value["key"] = "value"` go unnoticed. The mutable extension page is just autodoc directives, so nothing is said about nested dictionaries.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:1-32

## sa-09
Answer: Use `mapped_column.insert_default` instead. `default_factory` only applies when the dataclass object is constructed, so it works only with unit-of-work inserts (`Session.add` plus flush/commit). It has no effect on a plain `insert()` statement. `insert_default` applies to INSERT statements however they are run.
Sources: faq/ormconfiguration.rst:431-442, faq/ormconfiguration.rst:447-474

## sa-10
Answer: selectinload puts up to 500 parent primary key values in one SELECT. insertmanyvalues uses a batch size of 1000 rows per INSERT for most backends. Each dialect also has a maximum number of parameters (at most 32700, or 999 for SQLite before 3.32.0) that can make a batch smaller. You can change the batch size with `insertmanyvalues_page_size` on the engine, per execution, or on the statement.
Sources: orm/queryguide/relationships.rst:828-832, core/connections.rst:2376-2416

## sa-11
Answer: By default the association object (e.g. `a.ab`) stays where it is. It is removed only if the proxy was created with `cascade_scalar_deletes=True`. Collection-based proxies behave differently: they always remove the association object, and whether the row is deleted depends on the relationship's cascade setting.
Sources: orm/extensions/associationproxy.rst:639-682

## sa-12
Answer: It can stay. In 2.x the `future` parameter of `create_engine()` and `Session` is still accepted for backwards compatibility. If you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The table of supported versions is a `dialect-table` directive that isn't rendered in this text. The docs only say that insertmanyvalues works with "all supported SQL Server versions", without naming a minimum.
Sources: dialects/index.rst:27-34, core/connections.rst:1901-1914, dialects/mssql.rst:3-6

## sa-14
Answer: The "bulk UPDATE by primary key", i.e. an `update()` passed to `Session.execute()` with a list of parameter dictionaries. It runs through DBAPI executemany, which normally can't return result rows.
Sources: orm/queryguide/dml.rst:808-811

## sa-15
Answer: A `VARCHAR`, which is a non-native Enum. When the Enum comes from a `typing.Literal`, `native_enum` defaults to `False`, so no name is generated and no `CREATE TYPE` is used. To get a PostgreSQL `CREATE TYPE` enum you have to give an explicit `Enum(..., name="...")`, either in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1534-1580

## sa-16
Answer: Open a connection and call `connection.begin()` to start the outer transaction. Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its own BEGIN/COMMIT/ROLLBACK and leaves the outer transaction as it was. At teardown, close the Session and roll back the outer transaction, which also undoes anything the test committed.
Sources: orm/session_transaction.rst:636-707

## sa-17
Answer: NOT DOCUMENTED. The documentation doesn't mention pandas or DataFrames.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. Without it, the database name is treated as an ordinary filename and the extra arguments do nothing. Arguments meant for the `sqlite3` driver itself can also go in `connect_args`.
Sources: errors.rst:310-331

## sa-19
Answer: Not with the default pool. If an AsyncEngine moves from one loop to another, call `AsyncEngine.dispose()` before using it on the new loop; otherwise you may get a "Future attached to a different loop" `RuntimeError`. If several loops really must share one engine, turn pooling off with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: Neither. The version counter only works in the `Session.flush()` process. It doesn't apply to multirow UPDATE/DELETE statements, which can't see the in-memory rows. Mapper events like `before_update` also only run during flush, not for ORM-enabled UPDATE/DELETE statements. To intercept those, use `SessionEvents.do_orm_execute`.
Sources: orm/versioning.rst:14-20, orm/session_events.rst:350-363, orm/queryguide/dml.rst:1048-1049

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine()`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return plain strings, as psycopg2 did. This parameter was added in 2.0.18.
Sources: dialects/postgresql.rst:369-393

## sa-22
Answer: NOT DOCUMENTED. The docs say the wait time is set with `create_engine(pool_timeout=...)` and that the pool blocks "for a fixed period of time" before raising the error, but they don't give the default number of seconds.
Sources: errors.rst:81-93, core/pooling.rst:33-40

## sa-23
Answer: Only for the children that are **currently loaded** in the parent's collection: the ORM sends a DELETE for each of them. If the collection isn't loaded, the ORM sends no child DELETEs (and with `passive_deletes`, no SELECT either). It deletes the parent row and the database's ON DELETE CASCADE removes the children.
Sources: orm/cascades.rst:437-455

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax, and every other `Identity()` option is ignored.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, but only where the database supports the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs at least version 3.15. SQLAlchemy doesn't check this in advance; an unsupported database just returns an error.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:834-846, orm/queryguide/relationships.rst:973-980