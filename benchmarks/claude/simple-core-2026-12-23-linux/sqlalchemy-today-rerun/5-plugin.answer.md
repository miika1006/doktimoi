## sa-01
Answer: If the database accepts connections but can't answer the ping, pre_ping tries up to three times before it gives up. It then raises the last database error it received. If the database is still unavailable when the ping runs, the initial connect fails and that connect error is raised normally.
Sources: core/pooling.rst:316-327

## sa-02
Answer: Use the external dialect `nzalchemy` (IBM Netezza Performance Server). The dialect table's footnote says it "Supports version 1.3.x only at the moment", so the docs do not list a dialect that supports SQLAlchemy 2.1 for Netezza.
Sources: dialects/index.rst:111-116, dialects/index.rst:158-163

## sa-03
Answer: Assign the `null()` SQL construct (`from sqlalchemy import null`; `obj.data = null()`). The ORM puts SQL NULL straight into the INSERT and skips client- and server-side defaults. The other option is to declare the column type with `.evaluates_none()` (for example `String(50).evaluates_none()`). The ORM then passes plain `None` through as NULL.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer or transaction-mode external poolers; the pooling docs only cover general reset-on-return and pool-switching options.
Sources: core/pooling.rst:147-235 (searched; no PgBouncer match), errors.rst:251-254

## sa-05
Answer: Yes. `rowcount` is the number of rows matched by the WHERE clause, whether or not the row was actually changed. Caveats: it may not be available for UPDATE/DELETE with RETURNING or for executemany runs (this depends on the DBAPI). It is `-1` when the DBAPI can't determine it.
Sources: tutorial/data_update.rst:325-351

## sa-06
Answer: The Engine checks the logging level only when a new connection is taken from the pool. An active Connection, or a Session that is in a transaction, won't log SQL under the new setting until it gets a new connection. For a Session, that happens after the current transaction ends and a new one begins.
Sources: core/engines.rst:544-556

## sa-07
Answer: Up to the target database's identifier length limit, which is 63 characters on PostgreSQL. Longer generated names are truncated deterministically and end in a 4-character suffix taken from the md5 hash of the long name (for example `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The docs only say that `MutableDict.as_mutable()` (the `sqlalchemy.ext.mutable` extension) makes in-place changes to the dictionary detectable, while without it only replacing the whole value is detected; they say nothing about nested dictionaries.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:8-32

## sa-09
Answer: Use `mapped_column(insert_default=...)` instead. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It therefore works for unit-of-work inserts (`Session.add()` with flush/commit) but not for a plain `insert()`. `insert_default` applies to INSERT statements however they are run.
Sources: faq/ormconfiguration.rst:431-445

## sa-10
Answer: selectinload emits one SELECT for up to 500 parent primary key values at a time. The insertmanyvalues batch size defaults to 1000 rows per INSERT for most backends. A per-dialect maximum on the number of parameters can lower it (at most 32700; 999 on SQLite before 3.32.0). You can change it with `create_engine(insertmanyvalues_page_size=...)` or the `insertmanyvalues_page_size` execution option.
Sources: orm/queryguide/relationships.rst:829-833, core/connections.rst:2351-2416

## sa-11
Answer: By default (`cascade_scalar_deletes` not set), the association object (such as `a.ab`) stays in place. With `AssociationProxy.cascade_scalar_deletes=True`, setting the proxy to None also removes it (`a.ab` becomes None). Collection-based proxies behave differently: their association object is always removed, and whether the row is deleted depends on the relationship cascade.
Sources: orm/extensions/associationproxy.rst:669-678

## sa-12
Answer: It can stay. In 2.0 the `future` parameter of `create_engine()` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The documents give no minimum SQL Server version; they only say "all supported SQL Server versions" support insertmanyvalues/RETURNING, and that SQLAlchemy 2.1 needs CPython 3.11+.
Sources: core/connections.rst:1895-1914, intro.rst:91-103, dialects/mssql.rst:3-177

## sa-14
Answer: "Bulk UPDATE by primary key" mode, which means passing `update(Model)` with a list of parameter dictionaries that each contain a full primary key. It uses DBAPI executemany, which normally doesn't return result rows, so RETURNING isn't available.
Sources: orm/queryguide/dml.rst:776-811

## sa-15
Answer: A non-native `Enum`, stored as `VARCHAR`. For `typing.Literal`, `native_enum` defaults to False and no name is generated. To get a PostgreSQL `CREATE TYPE` enum, you must give an explicit `sqlalchemy.Enum(..., name=...)`, either in `type_annotation_map` or in the mapping.
Sources: orm/declarative_tables.rst:1415-1425, orm/declarative_tables.rst:1534-1574

## sa-16
Answer: 
1. Open a Connection and begin a transaction on it (`self.trans = self.connection.begin()`).
2. Create the Session with `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so the tested code can call `commit()` and `rollback()` and the outer transaction stays as it was.
3. At teardown, call `session.close()` and then `self.trans.rollback()`. This reverts everything, including commits.

Since 2.0, no event handlers are needed to reset the nested transaction.
Sources: orm/session_transaction.rst:636-707

## sa-17
Answer: NOT DOCUMENTED. The documents never mention pandas or DataFrames.
Sources: none (searches for pandas, DataFrame and read_sql found no matches)

## sa-18
Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. Without it the database name is treated as an ordinary filename and the query arguments have no effect. Arguments meant for the sqlite3 driver itself can also go through `connect_args`.
Sources: errors.rst:307-338

## sa-19
Answer: Not with the default pool. An AsyncEngine should not be shared across event loops. If you move it to another loop, call `AsyncEngine.dispose()` before reusing it; otherwise you may get a "got Future attached to a different loop" RuntimeError. If the engine must be shared, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: No to both. The version counter applies only to the `Session.flush()` process. It doesn't take effect for multirow UPDATE/DELETE statements, because those don't see the contents of the rows they change. Mapper-level `before_update` and related events apply only to the flush, not to ORM-level INSERT/UPDATE/DELETE statements. To intercept those, use `SessionEvents.do_orm_execute`. (The versioning page names `Query.update()`/`Query.delete()`. Applying the same rule to `session.execute(update(...))` is my inference.)
Sources: orm/versioning.rst:3-20, orm/session_events.rst:340-365

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine()`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return plain strings, like psycopg2 did. Added in 2.0.18.
Sources: dialects/postgresql.rst:369-393

## sa-22
Answer: NOT DOCUMENTED. The documents say only that the pool blocks for a fixed period before raising the "QueuePool limit ... connection timed out" error and that this wait is set with `create_engine(pool_timeout=...)`; they don't state the default number of seconds.
Sources: errors.rst:42-118, core/pooling.rst:33-40

## sa-23
Answer: Only for children that are currently loaded in the `parent.children` collection: the ORM emits a DELETE for each of them. If the collection isn't loaded, the ORM emits no child DELETEs and, because of `passive_deletes`, no SELECT either. It then deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
Sources: orm/cascades.rst:439-461

## sa-24
Answer: Only `start` and `increment`. MSSQL uses a custom syntax and ignores all other Identity options.
Sources: core/defaults.rst:784-797

## sa-25
Answer: Yes, but it needs "tuple IN" (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server doesn't support this, and SQLite needs version 3.15 or newer. SQLAlchemy doesn't check support in advance, so an unsupported database returns an error right away. All other included backends support it.
Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:835-846, orm/queryguide/relationships.rst:972-979