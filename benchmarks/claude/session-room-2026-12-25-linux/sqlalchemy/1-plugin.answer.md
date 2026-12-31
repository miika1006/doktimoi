## sa-01
Answer: If the database accepts connections but can't answer the "ping", pre_ping tries up to three times before giving up, and then raises the last database error it received. If the database can't be reached at all, the first connect attempt fails and that connect error is raised normally.
Sources: core/pooling.rst:323-327

## sa-02
Answer: The external dialect `nzalchemy`, which the External Dialects table lists for "IBM Netezza Performance Server".
Sources: dialects/index.rst:111-113

## sa-03
Answer: Assign the `null()` SQL construct, e.g. `MyObject(id=1, data=null())` with `from sqlalchemy import null`. The INSERT then contains SQL NULL directly and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL instead, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer or external poolers. They only describe turning off SQLAlchemy's own pooling with `poolclass=NullPool`, without linking it to PgBouncer.
Sources: core/pooling.rst:62-76; core/connections.rst:573-614 (checked)

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not the row was actually changed. Caveats: it may not be available for UPDATE/DELETE with RETURNING or for executemany (this depends on the DBAPI). It returns -1 when the DBAPI can't determine it, and some third-party drivers don't support it at all (check `supports_sane_rowcount`).
Sources: tutorial/data_update.rst:325-351

## sa-06
Answer: The Engine checks the logging level only when a new connection is taken from the pool. An active Session therefore won't log SQL under the new setting until its current transaction ends and a new one begins, because that is when it gets a new Connection.
Sources: core/engines.rst:544-556

## sa-07
Answer: Up to 63 characters, which is PostgreSQL's identifier limit. A longer name is shortened deterministically and ends with a 4-character suffix taken from the md5 hash of the long name, e.g. `..._a79e`. The same name produces the same suffix every time.
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents say that without the mutable extension, in-place changes such as `obj.json_value["key"] = "value"` are not detected, and that `MutableDict.as_mutable()` adds mutability for dictionary-based JSON. They don't say whether changes inside nested dictionaries are tracked; the mutable page is only an API autodoc stub.
Sources: core/custom_types.rst:307-335; orm/extensions/mutable.rst:3-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It does not apply to a plain `insert()` statement and only works with unit-of-work inserts (`Session.add()` followed by flush/commit). `insert_default` applies to every INSERT however it is run. On a dataclass, `default` and `insert_default` can't be used together.
Sources: faq/ormconfiguration.rst:420-474

## sa-10
Answer: selectinload puts up to 500 parent primary key values into one SELECT. insertmanyvalues defaults to a batch size of 1000 rows per INSERT for most backends, but a per-dialect cap on the number of parameters (at most 32700, or 999 on SQLite before 3.32.0) can lower it. You can change the batch size with `insertmanyvalues_page_size`, either on the engine or per statement.
Sources: orm/queryguide/relationships.rst:826-830; core/connections.rst:2351-2416

## sa-11
Answer: By default (without `cascade_scalar_deletes`), the association object (e.g. `a.ab`) stays in place. With `cascade_scalar_deletes=True`, setting the proxy to None removes the association object too (`a.ab is None`).
Sources: orm/extensions/associationproxy.rst:623-682

## sa-12
Answer: It can stay. In 2.0 the `future` parameter on `create_engine()` and `Session` remains available for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table in the dialects page is a directive that wasn't rendered in the source text. The only related statement is that insertmanyvalues works with "all supported SQL Server versions", with no minimum given.
Sources: dialects/index.rst:27-55; core/connections.rst:1901-1914; dialects/mssql.rst:3-20

## sa-14
Answer: The "bulk UPDATE by primary key", meaning an `update()` passed to `Session.execute()` with a list of parameter dictionaries. It uses DBAPI executemany, which usually doesn't return result rows, so RETURNING isn't available.
Sources: orm/queryguide/dml.rst:798-822

## sa-15
Answer: A non-native Enum stored as `VARCHAR`. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated, so no `CREATE TYPE` is emitted. To get a PostgreSQL `CREATE TYPE` enum, map the Literal to an explicit `Enum(..., name="...")`, either in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1534-1580

## sa-16
Answer: Open a Connection and begin the outer transaction with `connection.begin()`. Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so `commit()` and `rollback()` leave the outer transaction as it was. At teardown, close the session, roll back the outer transaction and close the connection. Since 2.0, no event handlers are needed to reset the nested transaction.
Sources: orm/session_transaction.rst:636-710

## sa-17
Answer: NOT DOCUMENTED. The documents don't mention pandas or DataFrames.
Sources: none (searches for pandas/DataFrame found nothing)

## sa-18
Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite only reads URI filename options when URI filenames are enabled, and SQLAlchemy only appends query arguments the driver doesn't recognize to the URI filename when `uri=true` is set.
Sources: errors.rst:310-331

## sa-19
Answer: Not with the default pool: an AsyncEngine shouldn't be shared between event loops. If you move an engine to another loop, call `AsyncEngine.dispose()` before using it there; otherwise you may get "Task … got Future attached to a different loop". If the engine really must be shared, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: Neither.
- **Version check:** versioning only applies to the `Session.flush()` process. It does not take effect for multi-row UPDATE/DELETE statements, which have no access to the in-memory rows. ORM-enabled UPDATE bypasses the unit of work.
- **Listeners:** mapper-level events such as `before_update` apply only to the flush, not to ORM-level UPDATE/DELETE. To intercept those, use `SessionEvents.do_orm_execute`.
Sources: orm/versioning.rst:14-20; orm/session_events.rst:350-363; orm/queryguide/dml.rst:1013-1052

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine()`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return plain strings, as psycopg2 did. The parameter was added in 2.0.18.
Sources: dialects/postgresql.rst:355-393

## sa-22
Answer: NOT DOCUMENTED. The documents say the wait time is set with `create_engine(pool_timeout=...)` and that the pool blocks "for a fixed period of time" before raising the QueuePool timeout error, but they never give the default number of seconds.
Sources: errors.rst:81-93; core/pooling.rst:33-40

## sa-23
Answer: Only for the children currently loaded in `parent.children`. If the collection isn't loaded, the ORM sends no DELETE for children and doesn't SELECT them, because `passive_deletes=True` is set; the database's ON DELETE CASCADE removes them. The ORM then deletes the parent row itself.

For many-to-many with ON DELETE CASCADE on the association table, the ORM still loads an unloaded `Parent.children` collection. It deletes the association rows and then sends DELETEs for each Child loaded that way.
Sources: orm/cascades.rst:414-455; orm/cascades.rst:544-623

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
Sources: core/defaults.rst:784-804

## sa-25
Answer: Yes, but it has to use the tuple form of IN: `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support this, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance; an unsupported database returns an error immediately. For composite primary keys on SQL Server, the documents say `subqueryload()` may still be useful.
Sources: orm/queryguide/relationships.rst:744-751, 832-860, 973-980