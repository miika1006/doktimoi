Of the 25 questions, 20 are answered from the documents and 5 are marked NOT DOCUMENTED (sa-04, sa-08, sa-13, sa-17, sa-22). For sa-02 the documents name a package but say it only supports SQLAlchemy 1.3.x.

## sa-01
Answer: If the database accepts connections but can't answer the "ping", pre_ping tries up to three times, then gives up and raises the last database error it got. If the database can't be reached at all, the first connect simply fails and that error is raised as usual.
Sources: core/pooling.rst:323-327

## sa-02
Answer: The external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/), listed for "IBM Netezza Performance Server". However, its footnote says it "Supports version 1.3.x only at the moment", so the documents list no Netezza dialect for SQLAlchemy 2.1.
Sources: dialects/index.rst:111-113, dialects/index.rst:158, dialects/index.rst:163

## sa-03
Answer: Assign the `null()` SQL construct (`from sqlalchemy import null`; `obj.data = null()`). The ORM puts it straight into the INSERT, skipping client- and server-side defaults, and NULL is stored. If you want plain `None` to always store NULL, declare the type with `.evaluates_none()` instead, e.g. `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer or transaction-mode poolers. The closest material covers switching to `NullPool`, and notes that prepared statement handles and server-side statement caches may persist past connection check-in.
Sources: core/pooling.rst:62-76, core/pooling.rst:192-205, core/connections.rst:573-614

## sa-05
Answer: Yes. `rowcount` is the number of rows matched by the WHERE clause, whether or not they were actually changed. Caveats:
- It may not be available for statements that use RETURNING or executemany; this depends on the driver.
- It is `-1` when the driver can't determine it.
- Some third-party drivers don't support it at all (see `supports_sane_rowcount`).
Sources: tutorial/data_update.rst:288-347

## sa-06
Answer: The Engine checks the logging level only when it gets a new connection from the pool. An active Session therefore won't log SQL until its current transaction ends and a new one begins with a new connection.
Sources: core/engines.rst:544-556

## sa-07
Answer: Up to 63 characters, PostgreSQL's identifier limit. Longer generated names are truncated deterministically and given a 4-character suffix taken from the md5 hash of the long name, e.g. `..._a79e`.
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents only show that `MutableDict.as_mutable()` makes in-place changes such as `obj.json_value["key"] = "value"` detectable. They say nothing about nested dictionaries, and the mutable API page is only autodoc stubs.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:1-32

## sa-09
Answer: Use `mapped_column(insert_default=...)` with a callable. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it has no effect on a plain `insert()`; it only works with unit-of-work inserts (`Session.add()` plus flush/commit). `insert_default` applies to INSERT statements however they are run. It can't be combined with `default`, and the constructed object shows `None` for that attribute.
Sources: faq/ormconfiguration.rst:420-445, faq/ormconfiguration.rst:447-474

## sa-10
Answer: 
- **selectinload:** up to 500 parent primary key values per SELECT.
- **insertmanyvalues:** a batch size of 1000 rows per INSERT for most backends. A per-dialect maximum number of parameters can lower this per statement: at most 32700, or 999 for SQLite older than 3.32.0.
- **Changing it:** set `insertmanyvalues_page_size` on `create_engine`, as an execution option, or on the statement.
Sources: orm/queryguide/relationships.rst:830-835, core/connections.rst:2351-2416

## sa-11
Answer: By default the association object stays in place: after `a.b = None`, `a.ab` still exists. It is removed (`a.ab is None`) only when the proxy has `cascade_scalar_deletes=True`. Collection-based proxies are different: they always remove the association object, and whether its row is deleted depends on the relationship cascade.
Sources: orm/extensions/associationproxy.rst:623-682

## sa-12
Answer: It can stay. In 2.0 the `future` parameter on `create_engine` (and `Session`) remains for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table in `dialects/index.rst` is a directive that wasn't extracted. The only related statement is that insertmanyvalues/RETURNING works on "all supported SQL Server versions", with no minimum given.
Sources: dialects/index.rst:27-33, core/connections.rst:1901-1914, dialects/mssql.rst

## sa-14
Answer: "Bulk UPDATE by primary key", meaning `update(Model)` passed to `Session.execute()` with a list of parameter dictionaries. It runs through DBAPI executemany, which normally doesn't return result rows, so RETURNING isn't available.
Sources: orm/queryguide/dml.rst:798-811

## sa-15
Answer: A non-native `Enum`, which is `VARCHAR`. For a `typing.Literal`, `native_enum` defaults to `False` and no type name is generated. To get a PostgreSQL `CREATE TYPE` enum, map an explicit `Enum(..., name=...)` in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1534-1580

## sa-16
Answer: 
1. Open a Connection and begin the outer transaction on it (`self.trans = self.connection.begin()`).
2. Create `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK and leaves the outer transaction as it found it.
3. At teardown, roll back the outer transaction.
Sources: orm/session_transaction.rst:636-691

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrames are not mentioned anywhere in the documents.
Sources: none

## sa-18
Answer: `uri=true` is missing. SQLite reads URI filename options such as `mode=ro` only when URI filenames are enabled, so use for example `sqlite:///file:mydb?mode=ro&uri=true`. Without it, query arguments the driver doesn't recognize are not added to the SQLite URI filename.
Sources: errors.rst:310-331

## sa-19
Answer: Not with the default pool: one AsyncEngine should not be shared across event loops. If an engine moves to another loop, call `AsyncEngine.dispose()` before reusing it, or you may get "Future attached to a different loop" errors. If the engine must be shared, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: No to both.
- **Version check:** versioning applies only to the flush process, not to multi-row UPDATE/DELETE statements.
- **`before_update`:** mapper events like `before_update` fire only during a session flush, not for ORM-enabled UPDATE/DELETE. To intercept those, use `SessionEvents.do_orm_execute`.
Sources: orm/versioning.rst:14-20, orm/session_events.rst:350-363, orm/queryguide/dml.rst:1013-1049

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return plain strings, as psycopg2 did. This parameter was added in 2.0.18.
Sources: dialects/postgresql.rst:369-393

## sa-22
Answer: NOT DOCUMENTED. The documents say only that the wait time is set with `create_engine(pool_timeout=...)` and that the pool blocks "for a fixed period of time" before raising the QueuePool timeout error; no default number of seconds is given.
Sources: errors.rst:81-93, core/pooling.rst:33-40

## sa-23
Answer: Only for children that are already loaded in the Session, i.e. currently loaded items in `parent.children`. If the collection isn't loaded, no DELETE or SELECT is sent for the children. The ORM deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
Sources: orm/cascades.rst:430-455, orm/cascades.rst:521-529

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other `Identity()` options.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, but only where "tuple IN" is supported: `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs at least version 3.15. SQLAlchemy doesn't check beforehand, so on a backend without it the database returns an error.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:836-845, orm/queryguide/relationships.rst:973-980
