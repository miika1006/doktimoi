I answered 25 questions from the documents. Five are not documented: sa-04, sa-08, sa-13, sa-17 and sa-22.

## sa-01
Answer: It tries up to three times. This applies in the unusual case where the database accepts connections but can't answer a "ping". After the third failure it gives up and raises the last database error it received. If the database can't be reached at all when the ping runs, the first connect attempt fails and that connection error is raised as normal.
Sources: core/pooling.rst:323-327

## sa-02
Answer: You need `nzalchemy`, an external (third-party) dialect from https://pypi.org/project/nzalchemy/. A footnote says it currently supports SQLAlchemy 1.3.x only, so the documents don't show it working with 2.1.
Sources: dialects/index.rst:111-113, dialects/index.rst:158-163

## sa-03
Answer: Assign the `null()` SQL construct, for example `MyObject(id=1, data=null())` after `from sqlalchemy import null`. The ORM puts SQL NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL everywhere for that column, declare its type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:150-228

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer. The pooling docs only describe general options, such as turning off pooling with `poolclass=NullPool` and custom reset-on-return schemes.
Sources: core/pooling.rst:62-76, core/pooling.rst:185-198

## sa-05
Answer: Yes. `rowcount` is the number of rows matched by the WHERE clause, whether or not they were actually changed. Some caveats apply:
- `rowcount` may not be available for an UPDATE that uses RETURNING or executemany; this depends on the DBAPI.
- When the DBAPI can't determine the count, the value is -1.
- Some drivers don't support it at all; `supports_sane_rowcount` tells you which.
Sources: tutorial/data_update.rst:327-346

## sa-06
Answer: Only when a new connection is taken from the pool, because the Engine checks the logging level only at that point. For a Session that is already in a transaction, the new setting applies after the current transaction ends and a new one begins.
Sources: core/engines.rst:544-556

## sa-07
Answer: Up to 63 characters, which is PostgreSQL's identifier limit. A longer name is shortened in a fixed, repeatable way and ends with a 4-character suffix taken from the md5 hash of the full name, for example `..._a79e`.
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The indexed text only says that `MutableDict.as_mutable()` adds change tracking for a dictionary-style JSON value, and that without it in-place changes are not detected. The reference for the mutable extension is an unrendered autodoc stub, so the documents say nothing about nested dictionaries.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:3-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is for dataclasses only and runs only when the object is constructed, so it works only with unit-of-work inserts (`Session.add` followed by flush or commit). `insert_default` applies to every INSERT, however it is issued. On a dataclass, `insert_default` can't be combined with `default`, and the attribute reads `None` on a newly constructed object until the INSERT happens.
Sources: faq/ormconfiguration.rst:420-442, faq/ormconfiguration.rst:447-474

## sa-10
Answer:
- **`selectinload`:** up to 500 parent primary-key values per SELECT.
- **insertmanyvalues:** a batch size of 1000 rows per INSERT for most backends. Each dialect also has a maximum number of bound parameters (at most 32700; 999 for SQLite before 3.32.0) that can make a batch smaller.
- **Changing the batch size:** use `create_engine(insertmanyvalues_page_size=...)` or the execution option of the same name.
Sources: orm/queryguide/relationships.rst:828-832, core/connections.rst:2378-2413

## sa-11
Answer: By default the association object stays in place. It is removed (for example `a.ab` becomes `None`) only when the proxy is created with `cascade_scalar_deletes=True`. Collection-based proxies behave differently: they always remove the association object, and the relationship's cascade setting decides whether the row is deleted.
Sources: orm/extensions/associationproxy.rst:639-678

## sa-12
Answer: It can stay. In 2.0 the `future` parameter of `create_engine` and `Session` remains available for backwards compatibility. If you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table for built-in dialects is a directive that wasn't expanded in the indexed text. The documents only say "all supported SQL Server versions" when describing insertmanyvalues support.
Sources: dialects/index.rst:27-34, core/connections.rst:1898-1914, dialects/mssql.rst:3-6

## sa-14
Answer: The ORM "bulk UPDATE by primary key", meaning `update(Entity)` passed to `Session.execute()` together with a list of parameter dictionaries. It runs through DBAPI executemany, which usually can't return rows.
Sources: orm/queryguide/dml.rst:808-811, orm/queryguide/dml.rst:41-42

## sa-15
Answer: `VARCHAR`. A `typing.Literal` maps to `Enum` with `native_enum=False`, so no type name is generated and no `CREATE TYPE` is emitted. To get a native PostgreSQL ENUM, give an explicit named `Enum`, for example `sqlalchemy.Enum("new", "done", name="...")`, in the `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1534-1580

## sa-16
Answer: Create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`, where the connection's outer transaction was started with `connection.begin()`. The Session then uses SAVEPOINTs for its BEGIN, COMMIT and ROLLBACK, so the external transaction is left as it was. In tearDown, close the Session and roll back the outer transaction.
Sources: orm/session_transaction.rst:636-707

## sa-17
Answer: NOT DOCUMENTED. The documents never mention pandas or DataFrames.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. Without it, the database name is treated as an ordinary file name and the extra query arguments do nothing. With it, arguments the driver doesn't recognise are added to the SQLite URI file name. Arguments meant for the `sqlite3` driver itself can also be passed with `connect_args`.
Sources: errors.rst:310-333

## sa-19
Answer: Not with the default pool. An AsyncEngine shouldn't be shared between event loops. If an engine moves from one loop to another, call `AsyncEngine.dispose()` before using it on the new loop; otherwise you may get "got Future attached to a different loop". If one engine really must be shared, set `poolclass=NullPool` so no connection is used more than once.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: Neither.
- **Version check:** versioning only applies during `Session.flush()`. It doesn't apply to multi-row UPDATE or DELETE, because those statements can't see the in-memory rows. The text names `Query.update()`; it is my inference that `session.execute(update(...))` falls in the same category.
- **`before_update`:** this and the other mapper persistence events fire only during a flush, not for ORM-level INSERT, UPDATE or DELETE statements. To intercept those, use `SessionEvents.do_orm_execute`.
Sources: orm/versioning.rst:14-20, orm/session_events.rst:350-363, orm/queryguide/dml.rst:1048-1049

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return strings, as psycopg2 does. The parameter was added in 2.0.18.
Sources: dialects/postgresql.rst:369-393

## sa-22
Answer: NOT DOCUMENTED. The documents say the wait for a free connection is set with `create_engine(pool_timeout=...)`, and that the pool blocks for a fixed period before raising the QueuePool timeout error, but they don't give the default number of seconds.
Sources: errors.rst:81-93, core/pooling.rst:33-40

## sa-23
Answer: Only for children already loaded in the parent's collection; the ORM sends one DELETE per loaded child. If the collection isn't loaded, the ORM sends no DELETE and no SELECT for the children. It then deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
Sources: orm/cascades.rst:437-455

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other `Identity()` options.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, if the backend supports the "tuple IN" form, such as `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs at least version 3.15. SQLAlchemy doesn't check this in advance, so an unsupported database simply returns an error.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:834-846
