## sa-01
Answer: If the database accepts connections but can't answer the ping, pre_ping tries up to three times. After that it gives up and raises the last database error it received. If the database can't be reached at all when pre_ping runs, the first connect fails and that connection error is raised in the normal way.
Sources: core/pooling.rst:323-327

## sa-02
Answer: The external dialect `nzalchemy` (listed as "IBM Netezza Performance Server"). However, the footnote on that entry says it "Supports version 1.3.x only at the moment". So the documents do not show it supporting SQLAlchemy 2.1.
Sources: dialects/index.rst:88-113, dialects/index.rst:158

## sa-03
Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`, for example `MyObject(id=1, data=null())`). The ORM puts NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL every time, declare the type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:151-221

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer or transaction-mode poolers. They only describe general pool settings, such as turning off pooling with `poolclass=NullPool`.
Sources: core/pooling.rst:62-76, core/pooling.rst:617-623, orm/session_transaction.rst:444-477

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Some caveats apply:
- It may not be available for UPDATE with RETURNING or for executemany; this depends on the DBAPI.
- It is -1 when the DBAPI can't determine it.
- Some third-party drivers don't support it (check `supports_sane_rowcount`).
Sources: tutorial/data_update.rst:288-347

## sa-06
Answer: The Engine checks the logging level only when a new connection is taken from the pool. A Connection that is already active, or a Session in an open transaction, won't log under the new setting until it gets a new connection. For a Session, that happens when the current transaction ends and a new one begins.
Sources: core/engines.rst:544-556

## sa-07
Answer: Up to 63 characters, which is PostgreSQL's identifier limit. Longer names are truncated in a repeatable way, with a 4-character suffix taken from the md5 hash of the long name (for example `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents only say that `MutableDict.as_mutable()` makes in-place changes like `obj.json_value["key"] = "value"` detectable. Without it, you would have to replace the whole value. Nested dictionaries are not covered, because the mutable extension page is only an autodoc stub.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:3-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is for dataclasses only and runs only when the object is constructed, so a plain `insert()` doesn't use it. `insert_default` applies to INSERT statements however they are run. With dataclasses, use either `insert_default` or `default`, not both. With `insert_default`, the attribute reads `None` on the object until it is inserted.
Sources: faq/ormconfiguration.rst:420-474

## sa-10
Answer:
- **selectinload:** up to 500 parent primary key values per SELECT.
- **insertmanyvalues:** 1000 rows per INSERT for most backends. A per-dialect limit on the number of bound parameters can lower this (at most 32700; 999 on SQLite before 3.32.0).
- **Changing the insert batch size:** set `insertmanyvalues_page_size` on `create_engine` or as an execution option.
Sources: orm/queryguide/relationships.rst:826-831, core/connections.rst:2351-2416

## sa-11
Answer: By default (`cascade_scalar_deletes` not set), the association object, such as `a.ab`, stays in place. With `AssociationProxy.cascade_scalar_deletes=True`, setting it to None removes the association object too. Collection-based proxies behave differently: they always remove the association object.
Sources: orm/extensions/associationproxy.rst:653-682

## sa-12
Answer: It can stay. In 2.0 the `future` parameter on `create_engine` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table in `dialects/index.rst` is a directive whose content is not in the source text. Elsewhere the documents only say "all supported SQL Server versions", in the insertmanyvalues context.
Sources: dialects/index.rst:27-47, core/connections.rst:1901-1914, dialects/mssql.rst:3-20

## sa-14
Answer: The "bulk UPDATE by primary key" mode, where you pass `update(Model)` together with a list of parameter dictionaries. It runs through DBAPI executemany, which usually can't return result rows, so RETURNING is not available. Bulk INSERT does support INSERT..RETURNING.
Sources: orm/queryguide/dml.rst:776-815, orm/queryguide/dml.rst:114

## sa-15
Answer: A non-native `Enum`, which means `VARCHAR`. For an `Enum` taken from `typing.Literal`, `native_enum` defaults to False and no name is generated. To get a PostgreSQL `CREATE TYPE` enum, use an explicit `sqlalchemy.Enum(..., name="...")`, either in `type_annotation_map` or in `mapped_column`.
Sources: orm/declarative_tables.rst:1534-1598

## sa-16
Answer: Open a Connection, start the outer transaction with `connection.begin()`, and create `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so the outer transaction is left as it was and can be rolled back at teardown. Since 2.0, no event handlers are needed for this.
Sources: orm/session_transaction.rst:636-691

## sa-17
Answer: NOT DOCUMENTED. The documents don't mention pandas or DataFrames.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. Without it, the name is treated as an ordinary filename and the extra arguments have no effect; SQLAlchemy warns that they are being ignored. Arguments meant for the sqlite3 driver itself can be passed with `connect_args` instead.
Sources: errors.rst:307-338

## sa-19
Answer: Not with the default pool. If an engine moves to another loop, call `AsyncEngine.dispose()` before using it there. Otherwise you may get `RuntimeError ... attached to a different loop`. If one engine really must be shared across loops, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: No to both.
- **Version check:** versioning works only in the `Session.flush()` process. It does not apply to multi-row UPDATE/DELETE statements, which have no access to the rows' in-memory contents.
- **Listeners:** mapper events such as `before_update` fire only during flush, not for ORM-enabled UPDATE/DELETE. ORM-enabled UPDATE/DELETE skips the unit of work.
- **Alternative:** to intercept these statements, use `SessionEvents.do_orm_execute`.

The versioning page names `Query.update()`; that it also covers `session.execute(update(...))` is my inference from the ORM-enabled UPDATE notes.
Sources: orm/versioning.rst:14-20, orm/session_events.rst:350-363, orm/queryguide/dml.rst:1013-1052

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return plain strings, like psycopg2. The parameter was added in 2.0.18.
Sources: dialects/postgresql.rst:355-393

## sa-22
Answer: NOT DOCUMENTED. The documents say the wait time is set with `create_engine(pool_timeout=...)` and that the pool blocks "for a fixed period of time" before raising the QueuePool timeout error. They don't give the default number of seconds.
Sources: errors.rst:81-93, core/pooling.rst:24-40

## sa-23
Answer: Only for children that are already **loaded** in the `parent.children` collection: the ORM sends a DELETE for each of them. If the collection isn't loaded, the ORM sends no DELETE and no SELECT for children. It then deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
Sources: orm/cascades.rst:414-466

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
Sources: core/defaults.rst:784-804

## sa-25
Answer: Yes, but it has to use tuple IN, `WHERE (a, b) IN ((?, ?), ...)`. This is not supported on SQL Server, and SQLite needs at least version 3.15. SQLAlchemy doesn't check this in advance; a backend that doesn't support it returns an error immediately. All other included backends support it.
Sources: orm/queryguide/relationships.rst:833-846, orm/queryguide/relationships.rst:973-980
