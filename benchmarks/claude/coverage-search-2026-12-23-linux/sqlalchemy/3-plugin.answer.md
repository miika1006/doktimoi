I've finished searching and am writing up the answers. Of the 25 questions, 19 are answered by the docs and 6 are not: sa-04, sa-08, sa-13, sa-17, sa-20 (the version check) and sa-22. sa-02 comes with a version caveat.

## sa-01
Answer: Up to three times. If the database accepts connections but can't answer the ping, pre_ping tries up to three times, then gives up and raises the last database error it got. If the database isn't available at all when pre-ping runs, the first connect fails and that connect error is raised normally.
Sources: core/pooling.rst:293-327

## sa-02
Answer: The external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/), listed as "IBM Netezza Performance Server". A footnote says it "Supports version 1.3.x only at the moment", so the docs list no Netezza dialect that supports SQLAlchemy 2.1.
Sources: dialects/index.rst:110-115, dialects/index.rst:158-163

## sa-03
Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`; `obj = MyObject(id=1, data=null())`). The ORM uses it directly, skips both client-side and server-side defaults, and stores NULL. The other way is to declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`. Then assigning plain `None` is always passed through as NULL.
Sources: orm/persistence_techniques.rst:169-229

## sa-04
Answer: NOT DOCUMENTED. The docs never mention PgBouncer or transaction-mode poolers. They only cover general pool settings, such as `poolclass=NullPool` to turn pooling off and `pool_pre_ping`.
Sources: core/pooling.rst:62-76, core/pooling.rst:293-327, core/connections.rst:573-614

## sa-05
Answer: Yes. rowcount is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available with RETURNING or executemany, depending on the DBAPI. It is -1 when the DBAPI can't determine it. Some third-party drivers don't support it at all (check `supports_sane_rowcount`).
Sources: tutorial/data_update.rst:288-351

## sa-06
Answer: The Engine checks the logging level only when it gets a new connection from the pool. A Connection that is already active, or a Session in the middle of a transaction, won't log SQL under the new setting until it gets a new connection. For a Session, that happens after the current transaction ends and a new one begins.
Sources: core/engines.rst:544-557

## sa-07
Answer: 63 characters, PostgreSQL's identifier limit. Longer generated names are truncated deterministically, with a 4-character suffix taken from the md5 hash of the long name.
Sources: core/constraints.rst:558-584

## sa-08
Answer: NOT DOCUMENTED. The docs only show `MutableDict.as_mutable(JSONEncodedDict)` as the way to add mutability to a dictionary-based JSON type. The Mutation Tracking page is just an unexpanded autodoc stub, so nothing covers nested changes.
Sources: core/custom_types.rst:319-335, orm/extensions/mutable.rst:3-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it has no effect on a plain `insert()` statement. It only helps for objects saved through the unit of work (Session.add plus flush/commit). `insert_default` applies to INSERT statements however they are run.
Sources: faq/ormconfiguration.rst:420-473

## sa-10
Answer: selectinload puts up to 500 parent primary key values into each SELECT. insertmanyvalues uses a batch size of 1000 rows per INSERT for most backends. Each dialect also has a maximum number of bound parameters (largest 32700; 999 for SQLite older than 3.32.0) that can make a batch smaller. You can change the batch size with `insertmanyvalues_page_size`, either engine-wide or per statement.
Sources: orm/queryguide/relationships.rst:830-834, core/connections.rst:2351-2397

## sa-11
Answer: By default (`cascade_scalar_deletes` not set), the association object (e.g. `a.ab`) stays in place. With `cascade_scalar_deletes=True`, setting the proxy to None removes the association object too (`a.ab is None`).
Sources: orm/extensions/associationproxy.rst:653-682

## sa-12
Answer: It can stay. In 2.0, `future` on `create_engine()` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table for included dialects is an unexpanded `dialect-table` directive. The docs only say "SQL Server - all supported SQL Server versions" for insertmanyvalues, without naming a minimum.
Sources: dialects/index.rst:27-55, core/connections.rst:1901-1908

## sa-14
Answer: The "bulk UPDATE by primary key" form, i.e. an `update()` passed with a list of parameter dictionaries. It uses DBAPI executemany, which usually doesn't support result rows, so RETURNING isn't available.
Sources: orm/queryguide/dml.rst:808-811

## sa-15
Answer: A non-native `Enum`, stored as `VARCHAR`. For `typing.Literal`, `native_enum` defaults to False, so no name is generated and no PostgreSQL `CREATE TYPE` is made. You can change this through `type_annotation_map`.
Sources: orm/declarative_tables.rst:1407-1421, orm/declarative_tables.rst:1534-1557, orm/declarative_tables.rst:1615-1625

## sa-16
Answer: Open a Connection, begin the outer transaction (optionally a SAVEPOINT too), then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, and the outer transaction stays as it was, so the test teardown can still roll it back.
Sources: orm/session_transaction.rst:651-691

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrames aren't mentioned anywhere in the docs.
Sources: none

## sa-18
Answer: URI filenames must be turned on. SQLite reads options like `file:mydb?mode=ro` only when URI filenames are enabled. For the `sqlite3` driver, that means passing `uri=true` to its `connect()` function. Otherwise the pysqlite driver ignores the query-string arguments and warns about them.
Sources: errors.rst:307-314

## sa-19
Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If an engine moves from one loop to another, call `AsyncEngine.dispose()` before using it on the new loop; otherwise you can get `RuntimeError ... got Future attached to a different loop`. If one engine must be shared across loops, disable pooling with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-989

## sa-20
Answer: Your before_update listeners won't run. Mapper events like `before_update` apply only to the Session flush, not to ORM-enabled `update()` statements. To intercept those, use `SessionEvents.do_orm_execute`. Whether version_id_col is checked is NOT DOCUMENTED. The docs only say the version counter is checked during the unit-of-work flush, and that ORM-enabled UPDATE/DELETE bypasses the unit of work. My inference from that, not stated in the docs, is that it isn't checked.
Sources: orm/session_events.rst:350-363, orm/queryguide/dml.rst:1016-1050, orm/versioning.rst:3-12, orm/declarative_config.rst:199-212

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine()`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return only strings, like psycopg2 did. Setting it to True instead raises NotImplementedError on backends that can't return ipaddress objects (psycopg2 and pg8000).
Sources: dialects/postgresql.rst:369-391

## sa-22
Answer: NOT DOCUMENTED. The docs say only that `pool_timeout` on `create_engine()` sets how long to wait for a connection, and that the pool blocks for a fixed time before raising the QueuePool limit error. No default number of seconds is given.
Sources: errors.rst:81-93, core/pooling.rst:24-36

## sa-23
Answer: Only for children that are **already loaded** in `parent.children` when the Session flushes. Each of those gets its own DELETE. If the collection isn't loaded, no DELETE is sent for the children. Because of passive_deletes, no SELECT is sent to load them either. The ORM deletes the parent row, and the database's ON DELETE CASCADE removes the child rows.
Sources: orm/cascades.rst:436-455

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, but only on databases that support "tuple IN" (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server doesn't, and SQLite needs at least version 3.15. SQLAlchemy doesn't check ahead of time, so an unsupported database returns an error right away. For composite-key collections on SQL Server, `subqueryload` is still useful.
Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:836-843, orm/queryguide/relationships.rst:861-868, orm/queryguide/relationships.rst:973-980