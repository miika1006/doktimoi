Out of 25 questions, 19 are answered directly by the docs, one (sa-20) is half answered and five are not documented. A few pages (`dialects/mssql.rst`, `orm/extensions/mutable.rst`) are mostly autodoc directives whose generated text isn't in the index, so I couldn't search their API docstrings.

## sa-01
Answer: If the database accepts connections but can't answer the ping, pre-ping tries up to three times. After that it gives up and raises the last database error it received. If the database can't be reached at all, the initial connect fails and that connection error is raised normally.
Sources: core/pooling.rst:323-327

## sa-02
Answer: The external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/). Note that its footnote says it "Supports version 1.3.x only at the moment", so the docs don't list a Netezza dialect that supports SQLAlchemy 2.1.
Sources: dialects/index.rst:110-115, dialects/index.rst:158, dialects/index.rst:163

## sa-03
Answer: Assign the `null()` SQL construct, e.g. `MyObject(id=1, data=null())` after `from sqlalchemy import null`. It puts SQL NULL directly into the INSERT and bypasses client- and server-side defaults. If you want plain `None` to be stored as NULL, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:169-229

## sa-04
Answer: NOT DOCUMENTED. PgBouncer and transaction-mode poolers aren't mentioned. The docs only describe disabling pooling with `poolclass=NullPool` in general (and for multiprocessing).
Sources: core/pooling.rst:62-76, core/pooling.rst:617-623

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available with RETURNING or executemany (this depends on the DBAPI). It is `-1` when the DBAPI can't determine it, and some third-party drivers don't support it at all.
Sources: tutorial/data_update.rst:325-347

## sa-06
Answer: The Engine checks the log level only when it gets a new connection from the pool. An active Session's SQL is therefore logged under the new setting only after its current transaction ends and a new one begins.
Sources: core/engines.rst:546-557

## sa-07
Answer: Up to 63 characters, which is PostgreSQL's identifier limit. Longer generated names are truncated deterministically, ending in a 4-character suffix taken from the md5 hash of the long name (e.g. `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The indexed text only shows `MutableDict.as_mutable(...)` for a dictionary-based JSON column and says in-place changes to composites aren't tracked automatically. Nothing indexed says whether changes inside nested dictionaries are tracked.
Sources: core/custom_types.rst:319-335, orm/extensions/mutable.rst:3-32, orm/composites.rst:420-430

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is dataclass-only and runs only when the object is constructed, so a plain `insert()` doesn't use it. `insert_default` applies to INSERT statements however they are run. With dataclasses, `default` and `insert_default` can't be used together.
Sources: faq/ormconfiguration.rst:412-446

## sa-10
Answer: selectinload puts up to 500 parent primary key values in one SELECT. insertmanyvalues puts 1000 rows per INSERT by default on most backends. That batch can be smaller because each dialect has a maximum number of bound parameters (at most 32700; 999 on SQLite older than 3.32.0). You can change it with `insertmanyvalues_page_size`, per engine or per statement.
Sources: orm/queryguide/relationships.rst:830-835, core/connections.rst:2378-2397

## sa-11
Answer: By default the association object (e.g. `a.ab`) stays in place. Only with `cascade_scalar_deletes=True` does setting the proxy to `None` remove it as well (`a.ab is None`). Collection-based proxies behave differently: they always remove the association object.
Sources: orm/extensions/associationproxy.rst:639-679

## sa-12
Answer: It can stay. In 2.0 the `future` parameter on `create_engine` (and `Session`) is still accepted for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The indexed docs don't give a minimum SQL Server version. They only say insertmanyvalues works with "all supported SQL Server versions".
Sources: dialects/mssql.rst:3-13, core/connections.rst:1901-1914

## sa-14
Answer: The "bulk UPDATE by primary key" form, where a list of parameter dictionaries is passed. It runs through DBAPI executemany, which usually doesn't return result rows, so RETURNING isn't available.
Sources: orm/queryguide/dml.rst:808-811

## sa-15
Answer: `VARCHAR`. An `Enum` linked to `typing.Literal` defaults to `native_enum=False`, so no name or `CREATE TYPE` is generated. To get a native PostgreSQL enum, give an explicit `Enum(..., name=...)`, either in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1534-1580

## sa-16
Answer: Open a connection and call `connection.begin()`. Then create `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session's commit and rollback then work through SAVEPOINTs, and the outer transaction is left as it was. At teardown, close the session, call `trans.rollback()`, then close the connection.
Sources: orm/session_transaction.rst:651-710

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrames aren't mentioned. The docs only describe running `select()` with `Session.execute()` or `Session.scalars()`, which return `Result` objects.
Sources: orm/session_basics.rst:221-235

## sa-18
Answer: Add `uri=true` to the URL. SQLite reads options in a URI filename only when URI filenames are enabled. Without `uri=true` the database name is treated as an ordinary filename and the other arguments have no effect.
Sources: errors.rst:307-325

## sa-19
Answer: Not with the default pool. To move an AsyncEngine to another event loop, call `AsyncEngine.dispose()` first; otherwise you can get "attached to a different loop" errors. If several loops must share one engine, disable pooling with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-992

## sa-20
Answer: Your `before_update` listeners don't run: mapper flush events apply only to the Session flush, not to ORM-enabled UPDATE. Use `SessionEvents.do_orm_execute` to intercept these statements. ORM-enabled UPDATE also bypasses the unit of work. The docs don't say directly whether the version check happens. My inference is that it doesn't, because the version counter is described as updated and checked during the flush.
Sources: orm/session_events.rst:350-363, orm/queryguide/dml.rst:1013-1018, orm/queryguide/dml.rst:1048-1049, orm/declarative_config.rst:199-203

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, the way psycopg2 does.
Sources: dialects/postgresql.rst:369-386

## sa-22
Answer: NOT DOCUMENTED. The docs say the wait is set with `create_engine(pool_timeout=...)` and that the pool blocks "for a fixed period of time" before raising, but they don't give the default number of seconds.
Sources: errors.rst:81-93, core/pooling.rst:24-36

## sa-23
Answer: Only for children that are currently loaded in the parent's `children` collection, with one DELETE per child. If the collection isn't loaded, the ORM sends no DELETE for children and doesn't SELECT them either. The database's ON DELETE CASCADE removes the remaining rows.
Sources: orm/cascades.rst:415-455

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, but only on backends that support tuple IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this beforehand, so an unsupported database returns an error immediately.
Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:837-846