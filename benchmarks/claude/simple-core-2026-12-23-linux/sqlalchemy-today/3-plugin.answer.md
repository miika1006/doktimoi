I've finished the searches and am writing up the answers now. Seven of the 25 questions can't be fully answered from these docs.

## sa-01
Answer: Up to three times. If the database accepts connections but doesn't answer the ping, pre_ping tries up to three times and then raises the last database error it received. If the database can't be reached at all, the first connect fails and that error is raised normally.
Sources: core/pooling.rst:313-328

## sa-02
Answer: The external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/). Footnote [1] says it "Supports version 1.3.x only at the moment", so the docs don't list a dialect that supports SQLAlchemy 2.1.
Sources: dialects/index.rst:111-116, dialects/index.rst:150-175

## sa-03
Answer: Assign the `null()` SQL construct (`from sqlalchemy import null`; `obj.data = null()`). The ORM puts it straight into the INSERT and skips the defaults. The other option is to declare the type as `String(50).evaluates_none()`, so that `None` is always passed as NULL.
Sources: orm/persistence_techniques.rst:134-221

## sa-04
Answer: NOT DOCUMENTED. PgBouncer isn't mentioned anywhere in the docs. They only discuss NullPool, reset-on-return and autocommit in general terms.
Sources: core/pooling.rst:147-187, orm/extensions/asyncio.rst:973-999

## sa-05
Answer: Yes. rowcount is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may be unavailable with RETURNING or executemany, and it is -1 when the DBAPI doesn't report it.
Sources: tutorial/data_update.rst:323-351

## sa-06
Answer: The Engine checks the log level only when it gets a new connection from the pool. A Session in the middle of a transaction therefore won't log SQL until that transaction ends and a new one begins with a new connection.
Sources: core/engines.rst:541-557

## sa-07
Answer: 63 characters, which is PostgreSQL's identifier limit. Longer generated names are cut short with a fixed 4-character suffix taken from the md5 hash of the long name (e.g. `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The docs say only that `MutableDict.as_mutable()` lets the ORM detect in-place changes to a dictionary-style JSON value. The mutable.rst API reference is an unrendered autoclass stub, so nested tracking isn't covered.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:8-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is dataclass-only and runs only when the object is constructed, so a plain `insert()` never uses it. `insert_default` applies to every INSERT, however it is run.
Sources: faq/ormconfiguration.rst:431-442

## sa-10
Answer: selectinload puts up to 500 parent primary key values in each SELECT. insertmanyvalues uses a batch size of 1000 rows for most backends, which a per-dialect limit on bound parameters (at most 32700; 999 for SQLite before 3.32.0) can lower. You can change it with `insertmanyvalues_page_size` on the engine or per statement.
Sources: orm/queryguide/relationships.rst:828-831, core/connections.rst:2378-2416

## sa-11
Answer: If `AssociationProxy.cascade_scalar_deletes` is not set, the association object stays in place. With `cascade_scalar_deletes=True`, setting the proxy to None also removes it (`a.ab` becomes None). Collection-based proxies always remove the association object.
Sources: orm/extensions/associationproxy.rst:669-680

## sa-12
Answer: It can stay. In 2.x the `future` parameter of create_engine and Session is still accepted for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table in dialects/index.rst is built by a directive that wasn't extracted, so the text has no minimum SQL Server version. Elsewhere the docs only say "all supported SQL Server versions".
Sources: dialects/index.rst:26-33, core/connections.rst:1903

## sa-14
Answer: "Bulk UPDATE by primary key", meaning `update(User)` with a list of parameter dictionaries. It runs through DBAPI executemany, which normally can't return rows, so RETURNING isn't available.
Sources: orm/queryguide/dml.rst:776-811

## sa-15
Answer: A non-native `Enum`, stored as VARCHAR. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated. To get a PostgreSQL `CREATE TYPE` enum, you must use an explicit `Enum` in the type map or the mapping.
Sources: orm/declarative_tables.rst:1415-1425, orm/declarative_tables.rst:1536-1562

## sa-16
Answer: Bind the Session to the connection with `join_transaction_mode="create_savepoint"`, e.g. `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for BEGIN/COMMIT/ROLLBACK and leaves the outer transaction as it was. In teardown, close the session, roll back the outer transaction and close the connection. Since 2.0, no event handlers are needed.
Sources: orm/session_transaction.rst:636-713

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrame don't appear anywhere in the docs.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. Without it the database name is treated as an ordinary filename and the other query arguments have no effect.
Sources: errors.rst:307-338

## sa-19
Answer: Not with the default pool. To share an engine across loops, configure it with `poolclass=NullPool`. Otherwise call `AsyncEngine.dispose()` before reusing it on another loop, or you may get "Future attached to a different loop" errors.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: Partly documented. ORM-enabled UPDATE/DELETE bypasses the unit of work. To intercept these statements with event handlers, the docs say to use `SessionEvents.do_orm_execute`. My inference from this, not a stated rule: per-object `before_update` listeners won't run. The docs don't say whether version_id_col is checked for these statements.
Sources: orm/queryguide/dml.rst:1013-1052

## sa-21
Answer: Pass `native_inet_types=False` to create_engine, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. It was added in 2.0.18.
Sources: dialects/postgresql.rst:369-393

## sa-22
Answer: NOT DOCUMENTED. The docs say only that the pool blocks for a fixed period, set by `create_engine.pool_timeout`, before raising the error. They give no default number of seconds.
Sources: errors.rst:81-93, core/pooling.rst:33-40

## sa-23
Answer: Only for children that are **currently loaded** in `parent.children`. If the collection isn't loaded, the ORM sends no DELETEs (and no SELECT either), and the database's ON DELETE CASCADE removes those rows.
Sources: orm/cascades.rst:436-460

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other option.
Sources: core/defaults.rst:784-797

## sa-25
Answer: Yes, but it needs the tuple form of IN. SQL Server doesn't support that, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so an unsupported database returns an error. On SQL Server, subqueryload is the suggested alternative.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:836-848, orm/queryguide/relationships.rst:861-864