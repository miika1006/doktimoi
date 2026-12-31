## sa-01
Answer: Up to three times. This only applies when the database accepts connections but does not answer the "ping". After the third failure, pre_ping gives up and raises the last database error it received. If the database cannot be reached at all when pre-ping runs, the initial connect fails and that connect error is raised normally, without these retries.
Sources: core/pooling.rst:293-327

## sa-02
Answer: NOT DOCUMENTED for SQLAlchemy 2.1. The external dialects table lists `nzalchemy` for "IBM Netezza Performance Server", but its footnote says it "Supports version 1.3.x only at the moment". The documents name no Netezza package for 2.1.
Sources: dialects/index.rst:88-113, dialects/index.rst:158

## sa-03
Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`, e.g. `obj.data = null()`). The ORM puts it straight into the INSERT, skipping both client-side and server-side defaults, so SQL NULL is stored. If you want plain `None` to always mean NULL for that column, declare its type with `.evaluates_none()` (e.g. `String(50).evaluates_none()`).
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. PgBouncer and transaction-mode poolers are not mentioned anywhere. The documents only describe general pool options, such as turning pooling off with `NullPool`, and nothing ties them to PgBouncer.
Sources: core/pooling.rst:24-51, core/pooling.rst:617-623, errors.rst:200-212

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not the row was actually changed. Caveats from the same page:
- It may not be available for an UPDATE/DELETE that uses RETURNING or an executemany execution; this depends on the DBAPI.
- It is `-1` when the DBAPI cannot determine it.
Sources: tutorial/data_update.rst:288-297, tutorial/data_update.rst:325-351

## sa-06
Answer: The Engine checks the log level only when a new connection is taken from the pool. A Session that is already in a transaction keeps its current connection, so it won't log SQL until that transaction ends and a new one begins with a newly procured connection.
Sources: core/engines.rst:544-556

## sa-07
Answer: Up to 63 characters, which is PostgreSQL's identifier limit. Longer generated names are truncated deterministically and end in a 4-character suffix taken from the md5 hash of the long name (e.g. `..._a79e`). The same name produces the same suffix every time.
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents only say that without the mutable extension in-place changes are not detected, and that `MutableDict.as_mutable(...)` adds mutability for a dictionary-based JSON structure. They say nothing about changes inside nested dictionaries; the MutableDict API reference is an autodoc directive whose text is not in the corpus.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:3-32

## sa-09
Answer: Use `mapped_column(insert_default=...)` (a callable is allowed). `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It works only for unit-of-work inserts (`Session.add()` followed by flush/commit), not for a plain `insert()`. `insert_default` applies to INSERT statements however they are run. It cannot be combined with `default`, and the constructed object shows `None` for that attribute until the insert.
Sources: faq/ormconfiguration.rst:420-474

## sa-10
Answer: 
- **selectinload:** emits one SELECT for up to 500 parent primary key values at a time.
- **insertmanyvalues:** the batch size defaults to 1000 rows per INSERT for most backends. A per-dialect maximum number of bound parameters can lower it per statement: at most 32700, or 999 on SQLite older than 3.32.0. You can change it with `create_engine(insertmanyvalues_page_size=...)` or with the `insertmanyvalues_page_size` execution option.
Sources: orm/queryguide/relationships.rst:830-834, core/connections.rst:2351-2416

## sa-11
Answer: By default the association object stays in place. For example, after `a.b = None`, `a.ab` still exists. It is removed (`a.ab is None`) only when the proxy has `cascade_scalar_deletes=True`. Collection-based proxies behave differently: there the intermediary object is always removed, and whether its row is deleted depends on the relationship cascade.
Sources: orm/extensions/associationproxy.rst:623-682

## sa-12
Answer: It can stay. In 2.x the `future` parameter of `create_engine` (and `Session`) is still accepted for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The "Supported versions for Included Dialects" table is a `dialect-table` directive whose contents are not in the corpus, and the mssql page is mostly autodoc stubs. The text available only says, for example, "all supported SQL Server versions" for insertmanyvalues.
Sources: dialects/index.rst:20-55, dialects/mssql.rst:1-182, core/connections.rst:1901-1914

## sa-14
Answer: ORM "bulk UPDATE by primary key", meaning `update(Model)` passed to `Session.execute()` with a list of parameter dictionaries that each contain the full primary key. It runs through DBAPI executemany, which usually cannot return rows, so RETURNING is not available. Bulk ORM INSERT supports RETURNING on all included backends except MySQL. ORM UPDATE/DELETE with custom WHERE criteria also supports it.
Sources: orm/queryguide/dml.rst:776-822, orm/queryguide/dml.rst:114-121, orm/queryguide/dml.rst:1158-1189

## sa-15
Answer: An `Enum` with `native_enum=False`, so it is created as `VARCHAR` with no type name and no `CREATE TYPE`. For a PostgreSQL `CREATE TYPE` enum you must give an explicit `Enum(..., name=...)`, either in `type_annotation_map` or in `mapped_column()`. The Literal must contain only strings; otherwise an error is raised.
Sources: orm/declarative_tables.rst:1413-1421, orm/declarative_tables.rst:1503-1510, orm/declarative_tables.rst:1534-1598

## sa-16
Answer: 
1. Open a Connection.
2. Begin the outer (non-ORM) transaction with `connection.begin()`.
3. Create the Session as `Session(bind=connection, join_transaction_mode="create_savepoint")`.

The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, and the outer transaction is left in the state it was passed in. At teardown, close the session and roll back the outer transaction. Since 2.0, no extra event handlers are needed.
Sources: orm/session_transaction.rst:636-713

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrames are not mentioned anywhere in the documents.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads such options only when URI filenames are enabled. Without `uri=true`, query arguments that the `sqlite3` driver does not recognise are ignored, with a warning. Arguments meant for the driver itself can instead be passed through `connect_args`.
Sources: errors.rst:310-338

## sa-19
Answer: Not with the default pool. An AsyncEngine should not be shared between event loops; otherwise you may get "Task ... got Future attached to a different loop". Two options:
- If an engine moves from one loop to another, call `AsyncEngine.dispose()` before reusing it.
- If it really must be shared, create it with `poolclass=NullPool` so no connection is used more than once.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: The before_update listeners do not run: mapper persistence events like `before_update` apply only to the Session flush, not to ORM-enabled UPDATE/DELETE. To intercept those, use `SessionEvents.do_orm_execute`. The documents never say outright whether version_id_col is checked. They say ORM-enabled UPDATE bypasses the unit of work, and that the version counter is updated and checked during the unit-of-work flush. By inference, it is therefore not checked for `session.execute(update(...))`.
Sources: orm/session_events.rst:350-363, orm/queryguide/dml.rst:1010-1050, orm/declarative_config.rst:199-212

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return plain strings, as psycopg2 did. Setting it to `True` instead raises `NotImplementedError` on backends that can't return `ipaddress` types (currently psycopg2 and pg8000).
Sources: dialects/postgresql.rst:355-393

## sa-22
Answer: NOT DOCUMENTED. The documents say the wait is set with `create_engine(pool_timeout=...)` and that the pool blocks "for a fixed period of time" before raising the QueuePool timeout error. No default number of seconds is given.
Sources: errors.rst:81-93, core/pooling.rst:24-40

## sa-23
Answer: Only for children that are **currently loaded** in `parent.children`; each gets its own DELETE at flush. If the collection is not loaded, the ORM sends no DELETE and no SELECT for the children. It deletes the parent row, and the database's ON DELETE CASCADE removes the child rows.
Sources: orm/cascades.rst:414-455

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own identity syntax and ignores all other Identity options.
Sources: core/defaults.rst:784-804

## sa-25
Answer: Yes, provided the backend supports "tuple IN" (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server does not support it, and SQLite needs at least version 3.15. SQLAlchemy does not check this in advance; on a backend without support, the database returns an error immediately.
Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:836-843, orm/queryguide/relationships.rst:973-980
