All 25 questions are answered below. Five are not covered by the docs (sa-04, sa-08, sa-13, sa-17, sa-22). For sa-20, the version counter part is my own inference; it is marked inside the answer.

## sa-01
Answer: It tries up to three times, then gives up and raises the last database error it got. That applies only in the uncommon case where the database accepts connections but can't answer a "ping". If the database is down altogether when pre-ping runs, the first connect fails and that error is raised normally.
Sources: core/pooling.rst:324-334

## sa-02
Answer: `nzalchemy`, an external dialect (https://pypi.org/project/nzalchemy/). A footnote says it "Supports version 1.3.x only at the moment", so the docs don't list a dialect for SQLAlchemy 2.1.
Sources: dialects/index.rst:113-115, 155-163

## sa-03
Answer: Assign the `null()` SQL construct (`from sqlalchemy import null`; `obj.data = null()`). The ORM then puts SQL NULL straight into the INSERT and skips both client-side and server-side defaults. Another option is to declare the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`. Then a plain `None` is sent as NULL instead of being treated as "not set".
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. The docs never mention PgBouncer or transaction-mode poolers. The nearest topic is disabling pooling with `NullPool`, which they describe for multiprocessing/os.fork().
Sources: core/pooling.rst:617-623 (also searched the whole index for "PgBouncer": no matches)

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may be unavailable with RETURNING or executemany (this depends on the DBAPI), and it is `-1` when the DBAPI can't tell.
Sources: tutorial/data_update.rst:325-334

## sa-06
Answer: The Engine checks the log level only when a new connection is taken from the pool. An open Session in a transaction keeps logging under the old setting until that transaction ends and a new one starts with a new Connection. Active Connections behave the same way.
Sources: core/engines.rst:544-556

## sa-07
Answer: Up to 63 characters, PostgreSQL's identifier limit. Longer names are truncated in a repeatable way and given a 4-character suffix taken from the md5 hash of the full name (e.g. `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The docs only say that `MutableDict.as_mutable()` lets the ORM detect in-place changes such as `obj.json_value["key"] = "value"`. They say nothing about dictionaries nested inside it, and the MutableDict API text comes from an automodule directive that isn't in the index.
Sources: core/custom_types.rst:307-335; orm/extensions/mutable.rst:1-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is for dataclasses only and runs only when the object is constructed, so a plain `insert()` statement never sees it. It only helps for objects saved through the unit of work (`Session.add()` plus flush/commit). `insert_default` applies to every INSERT. The constructed object shows `None` for that attribute until it is inserted. It can't be combined with `default`.
Sources: faq/ormconfiguration.rst:411-445

## sa-10
Answer: selectinload puts up to 500 parent primary key values in one SELECT (one IN expression). insertmanyvalues puts 1000 rows per INSERT on most backends. A per-dialect limit on bound parameters can lower that (at most 32700; 999 on SQLite older than 3.32.0). You can change the batch size with `create_engine(insertmanyvalues_page_size=...)` or the execution option of the same name.
Sources: orm/queryguide/relationships.rst:826-831; core/connections.rst:2351-2416

## sa-11
Answer: By default the association object stays where it is (e.g. `a.ab` remains). It is removed only if the proxy was created with `cascade_scalar_deletes=True`; then `a.b = None` also sets `a.ab` to None. Collection-based proxies always remove the association object.
Sources: orm/extensions/associationproxy.rst:639-682

## sa-12
Answer: It can stay. In 2.x the `future` parameter on `create_engine()` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The table of supported versions is produced by a `dialect-table` directive that isn't in the index. The only related text says insertmanyvalues works on "all supported SQL Server versions".
Sources: dialects/index.rst:27-55; core/connections.rst:1903; dialects/mssql.rst

## sa-14
Answer: "Bulk UPDATE by primary key", meaning `update(Model)` passed to `Session.execute()` with a list of parameter dictionaries. It uses DBAPI executemany, which usually can't return rows. ORM UPDATE/DELETE with custom WHERE criteria does support `returning()`.
Sources: orm/queryguide/dml.rst:776-822, 1158-1163

## sa-15
Answer: `VARCHAR`. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `Enum(..., name="...")` in the `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1534-1598

## sa-16
Answer: Steps:
1. Open a connection: `connection = engine.connect()`.
2. Start the outer transaction: `trans = connection.begin()`.
3. Create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. Each Session commit or rollback then works on a SAVEPOINT, and the outer transaction is left as it was.
4. At teardown, call `session.close()`, then `trans.rollback()`, then `connection.close()`.

No event handlers are needed as of 2.0.
Sources: orm/session_transaction.rst:636-713

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrame don't appear anywhere in the docs.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads options like `mode` only when URI filenames are enabled. SQLAlchemy adds query arguments the driver doesn't recognize to the SQLite URI filename only when `uri=true` is set. Otherwise they are ignored and a warning is issued.
Sources: errors.rst:310-338

## sa-19
Answer: Not with the default pool. Event loops shouldn't share one AsyncEngine. If an engine moves from one loop to another, call `AsyncEngine.dispose()` before using it on the new loop, or you may get a "Future attached to a different loop" RuntimeError. If it really must be shared, turn off pooling with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: The `before_update` listeners do not run. Mapper flush events apply only to the Session flush, not to ORM-level UPDATE/DELETE; to intercept those, use `SessionEvents.do_orm_execute`. ORM-enabled UPDATE also bypasses the unit of work. Inference, not stated in the docs: the docs describe the version counter as "updated and checked within the unit of work flush process", so it is probably not checked for these statements either.
Sources: orm/session_events.rst:350-363; orm/queryguide/dml.rst:1013-1049; orm/declarative_config.rst:199-203

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine()`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return plain strings, as psycopg2 did. Setting it to `True` raises NotImplementedError on backends that can't return ipaddress objects.
Sources: dialects/postgresql.rst:355-391

## sa-22
Answer: NOT DOCUMENTED. The docs say the wait is set with `create_engine(pool_timeout=...)` and that the pool blocks "for a fixed period of time" before raising the QueuePool limit error. They don't give the default number of seconds; the only default they state is a pool size of five.
Sources: errors.rst:60-93; core/pooling.rst:24-51

## sa-23
Answer: Only for children already loaded in the parent's collection: the ORM sends one DELETE per loaded child. If the collection isn't loaded, it sends no DELETEs and no SELECT; it deletes the parent row and lets ON DELETE CASCADE remove the children.
Sources: orm/cascades.rst:414-455

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, with a tuple IN, e.g. `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support this syntax, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance; an unsupporting database returns an error right away.
Sources: orm/queryguide/relationships.rst:747-751, 833-846, 973-980
