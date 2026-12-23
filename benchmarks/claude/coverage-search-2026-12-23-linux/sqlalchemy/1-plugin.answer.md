## sa-01
Answer: Up to three times. This applies only when the database accepts connections but can't answer the "ping". After the third try it gives up and raises the last database error it received. If the database is not reachable at all when the pre-ping runs, the first connect fails and that error is raised normally.
Sources: core/pooling.rst:323-327

## sa-02
Answer: Use the external dialect `nzalchemy` (listed for "IBM Netezza Performance Server"). Its footnote says it "Supports version 1.3.x only at the moment", so the documents don't show a Netezza dialect for 2.1.
Sources: dialects/index.rst:113-114, dialects/index.rst:136

## sa-03
Answer: Assign the SQL `null()` construct, e.g. `from sqlalchemy import null; obj = MyObject(id=1, data=null())`. It always puts SQL NULL directly into the INSERT and skips client-side and server-side defaults. The other option works for every object: declare the column type with `.evaluates_none()` (e.g. `String(50).evaluates_none()`), and plain `None` is then stored as NULL.
Sources: orm/persistence_techniques.rst:180-229

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer or transaction-mode poolers. The pooling docs only describe general options such as turning pooling off with `NullPool`.
Sources: core/pooling.rst:617-623, orm/session_transaction.rst:515-519

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available for UPDATE with RETURNING or for executemany runs (this depends on the DBAPI). It is -1 when the DBAPI can't determine it, and some third-party drivers don't support it at all.
Sources: tutorial/data_update.rst:325-351

## sa-06
Answer: SQLAlchemy checks the log level only when a new connection is taken from the pool. For a Session this means after its current transaction ends and a new one begins. Until then, active Connections or Sessions in a transaction don't log SQL under the new settings.
Sources: core/engines.rst:546-557

## sa-07
Answer: Up to 63 characters on PostgreSQL. Longer generated names are shortened in a fixed, repeatable way, using a 4-character suffix based on the md5 hash of the long name.
Sources: core/constraints.rst:558-584

## sa-08
Answer: NOT DOCUMENTED. The documents only show `MutableDict.as_mutable(JSONEncodedDict)` as the way to add change tracking to a dictionary-style JSON column. The Mutation Tracking page is just an API autodoc list and says nothing about changes inside nested dictionaries.
Sources: core/custom_types.rst:319-335, orm/extensions/mutable.rst:8-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is applied only through the unit of work (`Session.add()` with flush/commit). `insert_default` applies to INSERT statements however they are run. The catch is that the new object shows `None` for the attribute until the INSERT. `default` and `insert_default` are alternatives: use one or the other, not both.
Sources: faq/ormconfiguration.rst:420-474

## sa-10
Answer: selectinload puts up to 500 parent primary key values into each SELECT. For most backends, insertmanyvalues puts up to 1000 rows into each INSERT. A per-dialect maximum number of bound parameters (at most 32700; 999 on SQLite before 3.32.0) can make a batch smaller. You can change the batch size with `insertmanyvalues_page_size`, either on the engine or per statement.
Sources: orm/queryguide/relationships.rst:830-834, core/connections.rst:2378-2397

## sa-11
Answer: By default (`cascade_scalar_deletes` not set), the association object (e.g. `a.ab`) stays in place. With `cascade_scalar_deletes=True`, setting the proxy to None removes it too (`a.ab is None`). Collection-based proxies behave differently: they always remove the association object, and whether the row is deleted depends on the relationship's cascade setting.
Sources: orm/extensions/associationproxy.rst:623-682

## sa-12
Answer: It can stay. In 2.x the `future` parameter on `create_engine()` and `Session` is still accepted for backward compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The documents only say "all supported SQL Server versions" (for insertmanyvalues); they never give a minimum version.
Sources: core/connections.rst:1901-1914, dialects/mssql.rst:3-177

## sa-14
Answer: "Bulk UPDATE by primary key", i.e. `Session.execute(update(Model), [list of parameter dicts])`. It runs through DBAPI executemany, which normally can't return rows, so RETURNING is not available.
Sources: orm/queryguide/dml.rst:776-811

## sa-15
Answer: You get `VARCHAR`. A `typing.Literal` maps to SQLAlchemy `Enum` with `native_enum=False` by default, so no name is generated and no PostgreSQL `CREATE TYPE` is made. A Python `enum.Enum` is different: it defaults to a native enum and does create one.
Sources: orm/declarative_tables.rst:1407-1421, orm/declarative_tables.rst:1534-1557

## sa-16
Answer:
1. Open a Connection and begin a non-ORM transaction on it (a SAVEPOINT is optional).
2. Create the Session bound to that connection: `Session(bind=connection, join_transaction_mode="create_savepoint")`.

The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK. This leaves the outer transaction as it was, and your teardown can roll it back.
Sources: orm/session_transaction.rst:651-691

## sa-17
Answer: NOT DOCUMENTED. The documents don't mention pandas or DataFrames; they only cover running select() statements and working with the results.
Sources: tutorial/data_select.rst:1079-1128, tutorial/index.rst:123-131

## sa-18
Answer: SQLite reads options like `mode=ro` only when URI filenames are turned on. For the `sqlite3` driver that means `uri=true` has to be passed to `connect()`. Otherwise the pysqlite driver ignores the query arguments and warns "Query string argument(s) … are not accepted by the pysqlite driver and are being ignored".
Sources: errors.rst:307-314

## sa-19
Answer: Not with the default pool. If an engine moves from one loop to another, call `AsyncEngine.dispose()` before using it on the new loop; otherwise you may get "Task … got Future attached to a different loop". If one engine really must be shared across loops, turn off pooling with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-989

## sa-20
Answer: The docs say ORM-enabled UPDATE/DELETE with WHERE criteria skip the unit-of-work automation and emit one statement for all matching rows. To intercept these operations, use `SessionEvents.do_orm_execute`. The documents don't say anything specific about version_id_col or before_update here. My inference is that neither applies, because both belong to the unit-of-work flush.
Sources: orm/queryguide/dml.rst:1013-1052

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine()`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, as the older psycopg2 dialect did.
Sources: dialects/postgresql.rst:369-391

## sa-22
Answer: NOT DOCUMENTED. The documents only say the wait time is set with the `pool_timeout` parameter of `create_engine()`; they don't give its default value.
Sources: errors.rst:88-93, core/pooling.rst:24-36

## sa-23
Answer: Only for children already loaded in `parent.children`. The ORM sends a DELETE for each of them. If the collection isn't loaded, it sends no DELETEs and no SELECT for the children, and the database's ON DELETE CASCADE removes those rows.
Sources: orm/cascades.rst:439-461

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, but only on backends that support the "tuple IN" form, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so on a backend without support the database returns an error right away.
Sources: orm/queryguide/relationships.rst:836-846, orm/queryguide/relationships.rst:973-980