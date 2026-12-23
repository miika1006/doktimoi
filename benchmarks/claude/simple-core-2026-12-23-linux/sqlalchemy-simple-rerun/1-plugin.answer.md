The documents answer 20 of the 25 questions. The other five (sa-04, sa-08, sa-13, sa-17, sa-22) are marked NOT DOCUMENTED. Part of sa-20 is my own inference, and it is labelled as such.

## sa-01
Answer: If the database accepts connections but can't answer the ping, pre_ping tries up to three times. It then gives up and raises the last database error it received. If the database can't be reached at all when the ping runs, the first connect fails and that connect error is raised in the normal way.
Sources: core/pooling.rst:324-328

## sa-02
Answer: The external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/). A footnote says it "supports version 1.3.x only at the moment", so the docs do not show it working with SQLAlchemy 2.1.
Sources: dialects/index.rst:110-115, dialects/index.rst:158, dialects/index.rst:163

## sa-03
Answer: Assign the `null()` SQL construct, for example `MyObject(id=1, data=null())` after `from sqlalchemy import null`. The INSERT then contains SQL NULL and skips both client-side and server-side defaults. If you want plain `None` to mean NULL, declare the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:169-229

## sa-04
Answer: NOT DOCUMENTED. PgBouncer is not mentioned anywhere in the docs. The pooling docs only cover general settings such as pool_pre_ping, pool_recycle, reset-on-return and LIFO.
Sources: core/pooling.rst:192-198, core/pooling.rst:577-586

## sa-05
Answer: Yes. rowcount is the number of rows **matched** by the WHERE clause, whether or not the row was actually changed. Some caveats apply: rowcount may not be available with RETURNING or executemany (this depends on the DBAPI), it is -1 when the DBAPI can't determine it, and some third-party dialects don't support it at all.
Sources: tutorial/data_update.rst:325-347

## sa-06
Answer: The Engine checks the logging level only when it gets a new connection from the pool. A Session that is in a transaction therefore won't log SQL until that transaction ends and a new one begins with a new connection.
Sources: core/engines.rst:545-556

## sa-07
Answer: 63 characters, which is PostgreSQL's identifier limit. Longer generated names are truncated deterministically and given a 4-character suffix based on the md5 hash of the long name.
Sources: core/constraints.rst:558-584

## sa-08
Answer: NOT DOCUMENTED. The docs only show `MutableDict.as_mutable(JSONEncodedDict)` for tracking changes to a dictionary. The mutable extension page is just autodoc directives with no text about nested structures.
Sources: core/custom_types.rst:319-335, orm/extensions/mutable.rst:1-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it has no effect on a plain `insert()`. It only works through the unit of work (`Session.add()` plus flush/commit). `insert_default` applies to INSERT statements however they are run. With dataclasses, `default` and `insert_default` cannot both be used.
Sources: faq/ormconfiguration.rst:415-474

## sa-10
Answer: selectinload puts up to 500 parent primary key values into each SELECT. insertmanyvalues defaults to 1000 rows per INSERT on most backends. A per-dialect limit on the number of parameters (at most 32700; 999 on SQLite older than 3.32.0) can make it smaller. You can change it with `insertmanyvalues_page_size` on the engine or per execution or statement.
Sources: orm/queryguide/relationships.rst:830-834, core/connections.rst:2378-2416

## sa-11
Answer: By default the association object stays in place (`a.ab` remains). It is removed only if `cascade_scalar_deletes=True` is set on the proxy. Collection-based proxies behave differently: their association object is always removed.
Sources: orm/extensions/associationproxy.rst:653-678

## sa-12
Answer: It can stay. In 2.0 the `future` parameter on create_engine and Session is still accepted for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-12

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table is a `dialect-table` directive that the docs don't render. The text only says "all supported SQL Server versions" without giving a minimum.
Sources: dialects/index.rst:27-33, core/connections.rst:1901-1908, dialects/mssql.rst:1-175

## sa-14
Answer: The ORM bulk UPDATE by primary key, where you pass a list of parameter dictionaries. It runs through DBAPI executemany, which normally can't return rows. (The legacy `bulk_insert_mappings` and `bulk_update_mappings` methods also lack RETURNING.)
Sources: orm/queryguide/dml.rst:808-811, orm/queryguide/dml.rst:585-593

## sa-15
Answer: A non-native `Enum`, stored as VARCHAR. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated. If you want a PostgreSQL `CREATE TYPE` enum, put an explicit `Enum(..., name=...)` in the type_annotation_map or in mapped_column.
Sources: orm/declarative_tables.rst:1534-1561

## sa-16
Answer: Begin a transaction on the connection, then create the Session with `bind=connection` and `join_transaction_mode="create_savepoint"`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so the outer transaction is left as it was. Roll back the outer transaction in teardown.
Sources: orm/session_transaction.rst:640-700

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrames are not mentioned anywhere in the docs.
Sources: none

## sa-18
Answer: URI filenames must be turned on. SQLite reads options like `file:mydb?mode=ro` only when URI filenames are enabled, and the `sqlite3` driver needs `uri=true` passed to `connect()` for that. Otherwise pysqlite ignores the query arguments and warns that they "are not accepted … and are being ignored".
Sources: errors.rst:307-338

## sa-19
Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If an engine moves to another loop, call `AsyncEngine.dispose()` first, or you may get a "Future attached to a different loop" RuntimeError. If the engine really must be shared, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-995

## sa-20
Answer: The before_update listeners do not run. Mapper flush events apply only to the Session flush, not to ORM-enabled UPDATE/DELETE. To intercept those statements, use `SessionEvents.do_orm_execute`. On version_id_col, the docs say the counter is updated and checked within the unit-of-work flush, and that ORM-enabled UPDATE bypasses the unit of work. My inference from those two statements is that the version check does not happen; the docs don't say this directly.
Sources: orm/session_events.rst:350-363, orm/queryguide/dml.rst:1013-1050, orm/declarative_config.rst:199-203

## sa-21
Answer: Pass `native_inet_types=False` to create_engine, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return strings only, as psycopg2 did.
Sources: dialects/postgresql.rst:369-386

## sa-22
Answer: NOT DOCUMENTED. The docs say the wait time is set with `create_engine.pool_timeout`, and that QueuePool blocks "for a fixed period of time" before timing out, but they never give the default number of seconds.
Sources: errors.rst:60-93, core/pooling.rst:24-36

## sa-23
Answer: Only for children that are currently loaded in the `parent.children` collection. The ORM sends a DELETE for each of those. If the collection is not loaded, no SELECT or DELETE is sent for the children. The database's ON DELETE CASCADE deletes those rows after the parent's DELETE.
Sources: orm/cascades.rst:436-461

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax, and all other Identity options are ignored.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, but with composite keys it uses the tuple form of IN (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server doesn't support that, and SQLite needs version 3.15 or newer. SQLAlchemy doesn't check this in advance: on a backend without tuple IN, the database returns an error straight away.
Sources: orm/queryguide/relationships.rst:836-846, orm/queryguide/relationships.rst:973-980