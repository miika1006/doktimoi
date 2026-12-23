Five of the 25 questions are not answered in the docs: sa-04, sa-08, sa-13, sa-17 and sa-22. For sa-20, the docs don't say directly whether version_id_col is checked; the answer there is an inference from related statements and is marked as such.

## sa-01
Answer: It tries up to three times. This applies when the database accepts connections but can't respond to the "ping". After the third failure it gives up and raises the last database error it received. If the database can't be reached at all when "pre ping" runs, the initial connect fails and that connect error is raised normally.
Sources: core/pooling.rst:322-328

## sa-02
Answer: IBM Netezza Performance Server is served by the external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/). A footnote on that entry says it "Supports version 1.3.x only at the moment". So the docs list no Netezza dialect that works with SQLAlchemy 2.1.
Sources: dialects/index.rst:110-115, dialects/index.rst:158, dialects/index.rst:163

## sa-03
Answer: Assign the `null()` SQL construct, for example `obj = MyObject(id=1, data=null())` after `from sqlalchemy import null`. The ORM puts SQL NULL straight into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL instead, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:169-229

## sa-04
Answer: NOT DOCUMENTED. The docs never mention PgBouncer or transaction-mode poolers. They only describe general pool options, such as turning pooling off with `poolclass=NullPool`.
Sources: core/pooling.rst:62-76 (searched for "pgbouncer" and "pooler": no matches)

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may be unavailable for UPDATE/DELETE statements that use RETURNING or executemany, depending on the DBAPI. Where the DBAPI doesn't report it, the value is -1.
Sources: tutorial/data_update.rst:288-297, tutorial/data_update.rst:325-334

## sa-06
Answer: The Engine checks the log level only when it gets a new connection from the pool. An already-active Connection, or a Session in a transaction, won't log SQL under the new setting until a new Connection is obtained. For a Session, that means after the current transaction ends and a new one begins.
Sources: core/engines.rst:546-556

## sa-07
Answer: Up to 63 characters, PostgreSQL's identifier length limit. Longer generated names are shortened deterministically with a 4-character suffix taken from the md5 hash of the long name.
Sources: core/constraints.rst:558-584

## sa-08
Answer: NOT DOCUMENTED. The docs only say that `MutableDict.as_mutable(...)` makes the ORM detect in-place changes on a dictionary-style JSON value. Without it, `obj.json_value["key"] = "value"` is not detected. They say nothing about changes inside nested dictionaries.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:8-32

## sa-09
Answer: Use `mapped_column.insert_default` (it accepts a callable), or `mapped_column.default`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It has no effect on a plain `insert()` and only helps with unit-of-work inserts (`Session.add()` plus flush/commit). `insert_default` and `default` are both used in INSERT statements. With `insert_default`, the attribute reads `None` on the constructed object, but the default is still used in the INSERT. You can use only one of `default` and `insert_default`, not both.
Sources: faq/ormconfiguration.rst:420-440, faq/ormconfiguration.rst:447-473

## sa-10
Answer: selectinload puts up to 500 parent primary key values in one SELECT. insertmanyvalues uses a batch size of 1000 rows per INSERT for most backends. A per-dialect maximum number of bound parameters (at most 32700; 999 on SQLite older than 3.32.0) can make batches smaller. You can change the batch size with `create_engine(insertmanyvalues_page_size=...)` or the execution option of the same name.
Sources: orm/queryguide/relationships.rst:830-834, core/connections.rst:2353-2397

## sa-11
Answer: By default (`cascade_scalar_deletes` not set), the association object stays in place. With `AssociationProxy.cascade_scalar_deletes` turned on, setting the proxy to None also removes the association object (`a.ab` becomes None). Collection-based proxies behave differently: the association object is always removed, and whether the row is deleted depends on the relationship's cascade setting.
Sources: orm/extensions/associationproxy.rst:653-682

## sa-12
Answer: It can stay. In 2.0, `future` on `create_engine()` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table for included dialects comes from a directive that wasn't rendered in the corpus. The only nearby statement is that insertmanyvalues covers "all supported SQL Server versions".
Sources: dialects/index.rst:27-33, dialects/mssql.rst:3-13, core/connections.rst:1901-1903

## sa-14
Answer: "Bulk UPDATE by primary key", meaning `update(Entity)` passed to `Session.execute()` together with a list of parameter dictionaries. It uses DBAPI executemany, which normally doesn't return rows, so RETURNING isn't available.
Sources: orm/queryguide/dml.rst:808-811

## sa-15
Answer: A `Literal` maps to SQLAlchemy `Enum` with `native_enum=False`. No type name is generated, so on PostgreSQL it becomes `VARCHAR`, not a `CREATE TYPE` enum. To get a native PostgreSQL enum, give an explicit `Enum(..., name="...")` in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1407-1421, orm/declarative_tables.rst:1536-1580

## sa-16
Answer:
1. Open a connection and begin the outer transaction: `connection = engine.connect()`, then `trans = connection.begin()`.
2. Create the Session bound to that connection with `join_transaction_mode="create_savepoint"`: `Session(bind=connection, join_transaction_mode="create_savepoint")`.

The Session then uses SAVEPOINTs for its own BEGIN/COMMIT/ROLLBACK, so the code under test can call `commit()` and `rollback()` and the outer transaction stays as it was. At teardown, roll back the outer transaction. Since 2.0, no event handlers are needed to reset the nested transaction.
Sources: orm/session_transaction.rst:640-691

## sa-17
Answer: NOT DOCUMENTED. Pandas and DataFrames don't appear anywhere in the docs.
Sources: none (searched for "pandas" and "dataframe": no matches)

## sa-18
Answer: SQLite reads options like `file:mydb?mode=ro` only when URI filenames are enabled. With the `sqlite3` driver, that means `uri=true` must be passed to its `connect()` function. If it isn't, the pysqlite driver ignores those query arguments and warns about it.
Sources: errors.rst:307-314

## sa-19
Answer: Not with the default pool implementation. Don't share one AsyncEngine across event loops. If you move an engine to another loop, call `AsyncEngine.dispose()` before reusing it there; otherwise you can get a `RuntimeError` ("...attached to a different loop"). If the engine really must be shared across loops, disable pooling with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-992

## sa-20
Answer: The `before_update` listeners don't run. Mapper persistence events apply only to the Session flush, not to ORM-enabled INSERT/UPDATE/DELETE statements, and the docs say to use `SessionEvents.do_orm_execute` to intercept those.

For the version counter, the docs don't say directly. My inference: it is probably not checked. The docs describe version_id_col as being updated and checked inside the unit-of-work flush, and ORM-enabled UPDATE/DELETE bypasses the unit of work.
Sources: orm/session_events.rst:350-363, orm/queryguide/dml.rst:1013-1018, orm/queryguide/dml.rst:1048-1049, orm/declarative_config.rst:199-203

## sa-21
Answer: Pass `native_inet_types=False` to the dialect (as a `create_engine()` parameter). All the supported DBAPIs then return only strings. psycopg and asyncpg return `ipaddress` objects by default, while psycopg2 only sends and receives strings.
Sources: dialects/postgresql.rst:369-391

## sa-22
Answer: NOT DOCUMENTED. The docs say only that the wait time is set by `create_engine(pool_timeout=...)`, without giving a default number of seconds.
Sources: errors.rst:88-93, core/pooling.rst:24-36

## sa-23
Answer: Only for children that are currently loaded in `parent.children`; the ORM emits a DELETE for each of them. If the collection isn't loaded, no DELETEs are sent for children and no SELECT is run to load them. The database's ON DELETE CASCADE removes the remaining child rows after the parent's DELETE.
Sources: orm/cascades.rst:415-461

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, but only where the database supports "tuple IN" (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server doesn't support it, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so on an unsupported database the query fails immediately with an error.
Sources: orm/queryguide/relationships.rst:836-845, orm/queryguide/relationships.rst:973-980