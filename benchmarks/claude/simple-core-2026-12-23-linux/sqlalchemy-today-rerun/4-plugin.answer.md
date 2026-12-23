## sa-01
Answer: If the database accepts connections but doesn't answer the ping, `pre_ping` tries up to three times. After that it gives up and raises the last database error it received. If the database can't be reached at all, the first connect fails and that connection error is raised in the normal way.
Sources: core/pooling.rst:316-327

## sa-02
Answer: Use the external dialect `nzalchemy`. It is listed as "IBM Netezza Performance Server [1]" in the external dialects table. I didn't read what footnote [1] says.
Sources: dialects/index.rst:111-116

## sa-03
Answer: Assign the SQL `null()` construct, for example `MyObject(id=1, data=null())` with `from sqlalchemy import null`. It always puts SQL NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL, declare the type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer; the pooling docs only talk in general about reset-on-return and about server state such as prepared statements persisting after a connection is checked in.
Sources: core/pooling.rst:189-207; core/connections.rst:564-571

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. If the DBAPI can't determine it, the value is -1.
Sources: tutorial/data_update.rst:323-334

## sa-06
Answer: The Engine only checks the log level when a new connection is taken from the pool. An active Session therefore won't log SQL until its current transaction ends and a new one begins.
Sources: core/engines.rst:544-556

## sa-07
Answer: Up to 63 characters, which is PostgreSQL's identifier limit. A longer name is shortened in a fixed, repeatable way with a 4-character suffix taken from the md5 hash of the long name, for example `..._a79e`.
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents only say that in-place changes aren't detected unless you use `sqlalchemy.ext.mutable`, and that `MutableDict.as_mutable()` is the way to do this for a dictionary JSON structure; they don't say whether changes inside nested dictionaries are tracked.
Sources: core/custom_types.rst:307-335; orm/extensions/mutable.rst:8-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` works only for dataclasses and only runs when the object is constructed, that is, for objects saved through `Session.add()` and flush or commit. It doesn't apply to a plain `insert()` statement.
Sources: faq/ormconfiguration.rst:431-442

## sa-10
Answer: `selectinload` puts up to 500 parent primary key values into one SELECT. `insertmanyvalues` puts up to 1000 rows into one INSERT by default for most backends. You can change the INSERT batch size with `insertmanyvalues_page_size`, either on `create_engine` or as an execution option on a statement or execution.
Sources: orm/queryguide/relationships.rst:829-833; core/connections.rst:2364-2416

## sa-11
Answer: By default the association object stays in place, so after `a.b = None`, `a.ab` still exists. It is removed only if `AssociationProxy.cascade_scalar_deletes` is set; then `a.ab` becomes None. Collection-based proxies behave differently: they always remove the association object, and whether its row is deleted depends on the relationship's cascade setting.
Sources: orm/extensions/associationproxy.rst:669-680

## sa-12
Answer: It can stay. In 2.0 the `future` parameter on `create_engine` and `Session` is still accepted for backward compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table is a directive (`dialect-table`) that wasn't expanded in the indexed source, and the insertmanyvalues page only says "all supported SQL Server versions".
Sources: dialects/index.rst:27-33; core/connections.rst:1903

## sa-14
Answer: "Bulk UPDATE by primary key", meaning an `update()` run with a list of parameter dictionaries. It uses DBAPI executemany, which usually doesn't return result rows. The older legacy bulk methods, such as `bulk_insert_mappings`, also don't support RETURNING.
Sources: orm/queryguide/dml.rst:808-811; orm/queryguide/dml.rst:585-593

## sa-15
Answer: A non-native `Enum`, stored as `VARCHAR`. With `typing.Literal`, `native_enum` defaults to False and no name is generated. To get a PostgreSQL `CREATE TYPE`, declare an explicit `Enum(..., name="...")` in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1536-1600

## sa-16
Answer: Bind the Session to the connection with `join_transaction_mode="create_savepoint"`, for example `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The tested code can then call `commit()` and `rollback()`. In teardown, close the session and roll back the outer transaction with `self.trans.rollback()`, which undoes everything, including commits.
Sources: orm/session_transaction.rst:636-707

## sa-17
Answer: NOT DOCUMENTED. The documents don't mention pandas or DataFrames.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads options in the filename only when URI filenames are enabled. Without `uri=true`, query arguments the driver doesn't recognize are ignored and a warning is issued.
Sources: errors.rst:307-332

## sa-19
Answer: Not with the default pool. Call `AsyncEngine.dispose()` before reusing an engine on a different loop, otherwise you can get "Future attached to a different loop" errors. If one engine really must be shared across loops, configure it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: The documents only partly answer this. ORM-enabled UPDATE and DELETE skip the unit-of-work automation and emit a single statement. To catch these operations with event handlers, the documents say to use `SessionEvents.do_orm_execute`. My inference, not stated in the documents: `before_update` mapper events don't run for these statements. The documents don't say whether `version_id_col` is checked.
Sources: orm/queryguide/dml.rst:1016-1049

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. This makes psycopg, asyncpg and pg8000 return only strings, as psycopg2 did. The parameter was added in 2.0.18.
Sources: dialects/postgresql.rst:369-393

## sa-22
Answer: NOT DOCUMENTED. The documents say the wait is set with `create_engine(pool_timeout=...)` and that the pool blocks "for a fixed period of time" before raising the error, but they don't give the default number of seconds.
Sources: errors.rst:79-93; core/pooling.rst:33-40

## sa-23
Answer: Only for children that are already loaded in the `parent.children` collection. The ORM emits a DELETE for each of them. If the collection isn't loaded, the ORM emits no DELETE and no SELECT, and the database's ON DELETE CASCADE removes those rows.
Sources: orm/cascades.rst:436-457

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
Sources: core/defaults.rst:784-795

## sa-25
Answer: Yes, but it uses the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support this, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check support in advance, so on an unsupported database the query fails immediately with an error.
Sources: orm/queryguide/relationships.rst:747-751; orm/queryguide/relationships.rst:835-846