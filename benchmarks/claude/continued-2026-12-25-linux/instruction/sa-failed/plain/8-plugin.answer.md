I found answers to 20 of the 25 questions in the documentation. Five are not covered: sa-04, sa-08, sa-13, sa-17 and sa-22. In sa-20, the part about `version_id_col` is my inference, not something the documents state.

## sa-01
Answer: Up to three times. This happens only when the database accepts connections but does not answer the ping. pre_ping then gives up and raises the last database error it received. If the database is not reachable at all, the first connect fails and that error is raised in the normal way.
Sources: core/pooling.rst:314-329

## sa-02
Answer: `nzalchemy`, an external dialect (https://pypi.org/project/nzalchemy/). A footnote says it "Supports version 1.3.x only at the moment", so the documents do not list a Netezza dialect for SQLAlchemy 2.1.
Sources: dialects/index.rst:111-113, dialects/index.rst:156-163

## sa-03
Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`), for example `obj = MyObject(id=1, data=null())`. The ORM puts NULL straight into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to mean NULL every time, declare the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. PgBouncer and transaction-mode poolers are not mentioned anywhere. The pooling docs do describe `NullPool` for turning off pooling, but only for multiprocessing and os.fork().
Sources: core/pooling.rst:617-623; searched across the whole corpus for "PgBouncer" with no result

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not the row was actually changed. Caveats: it may not be available with RETURNING or executemany (this depends on the DBAPI). It is `-1` when the DBAPI cannot report it, and some third-party drivers do not support it at all (see `supports_sane_rowcount`).
Sources: tutorial/data_update.rst:288-297, tutorial/data_update.rst:325-351

## sa-06
Answer: The Engine checks the logging level only when it gets a new connection from the pool. An active Session therefore starts logging SQL under the new settings only after its current transaction ends and a new one begins, because that is when it gets a new Connection.
Sources: core/engines.rst:544-556

## sa-07
Answer: Up to 63 characters, which is PostgreSQL's identifier limit. Longer generated names are cut short in a repeatable way and given a 4-character suffix taken from the md5 hash of the long name, for example `..._a79e`.
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents only say that without the mutable extension in-place changes are not detected. They recommend `MutableDict.as_mutable(...)` for dictionary-style JSON, but say nothing about changes inside nested dictionaries. The mutable API page is only autodoc directives, which the index does not expand.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:1-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when an object is constructed, so a plain `insert()` statement never uses it. It only applies to objects saved through the unit of work (`Session.add()` plus flush or commit). `insert_default` applies to INSERT statements however they are run. Note that `default` and `insert_default` cannot both be used on the same column.
Sources: faq/ormconfiguration.rst:389-445

## sa-10
Answer: selectinload puts up to 500 parent primary key values into each SELECT. insertmanyvalues puts up to 1000 rows into each INSERT on most backends. That batch can shrink further because of each dialect's maximum number of bound parameters (at most 32700; 999 on SQLite older than 3.32.0). You can change the batch size with `insertmanyvalues_page_size` on the engine or per statement.
Sources: orm/queryguide/relationships.rst:828-833, core/connections.rst:2351-2416

## sa-11
Answer: By default the association object (for example `a.ab`) stays where it is. It is removed only when the proxy was created with `cascade_scalar_deletes=True`, in which case `a.b = None` also sets `a.ab` to None. Collection-based proxies behave differently: they always remove the association object, and whether its row is deleted depends on the relationship's cascade setting.
Sources: orm/extensions/associationproxy.rst:639-682

## sa-12
Answer: It can stay. In 2.x the `future` parameter on `create_engine` (and on `Session`) is kept for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table in the dialect index comes from a `dialect-table` directive that the index does not expand. The only related statement is that insertmanyvalues works with "all supported SQL Server versions".
Sources: dialects/index.rst:27-55, core/connections.rst:1903, dialects/mssql.rst

## sa-14
Answer: "Bulk UPDATE by primary key", meaning `update(Model)` passed to `Session.execute()` together with a list of parameter dictionaries. It uses DBAPI executemany, which usually cannot return rows. ORM UPDATE and DELETE with custom WHERE criteria do support `returning()`, and so does ORM bulk INSERT.
Sources: orm/queryguide/dml.rst:776-822, orm/queryguide/dml.rst:1158-1163

## sa-15
Answer: A non-native Enum, which means `VARCHAR`. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `Enum(..., name="...")`, either in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1534-1598

## sa-16
Answer: Open a Connection, start the outer transaction with `connection.begin()`, and create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN, COMMIT and ROLLBACK, so the outer transaction is left as it was. At teardown, call `session.close()`, then `trans.rollback()`, then `connection.close()`. Since 2.0 you no longer need event handlers to reset the nested transaction.
Sources: orm/session_transaction.rst:636-713

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrames are not mentioned anywhere in the documents.
Sources: none (searched the whole corpus for "pandas" and "DataFrame" with no result)

## sa-18
Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite only reads options in the filename when URI filenames are turned on. Without `uri=true`, SQLAlchemy does not add query arguments the driver doesn't recognise to the URI filename. Instead it ignores them and gives a warning.
Sources: errors.rst:310-338

## sa-19
Answer: Not with the default pool. If one AsyncEngine has to be shared between event loops, create it with `poolclass=NullPool`. If you move an engine from one loop to another, call `AsyncEngine.dispose()` before using it on the new loop. Otherwise you can get errors such as "got Future attached to a different loop".
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: `before_update` listeners do not run. Mapper flush events apply only to the Session flush, not to ORM-enabled UPDATE and DELETE statements. To intercept those, use `SessionEvents.do_orm_execute`. On the version counter, the documents only say it is updated and checked during the unit-of-work flush, and that ORM-enabled UPDATE and DELETE bypass the unit of work. My inference from this is that `version_id_col` is not checked for these statements.
Sources: orm/session_events.rst:350-363, orm/queryguide/dml.rst:1013-1050, orm/declarative_config.rst:199-212

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return plain strings, as psycopg2 did.
Sources: dialects/postgresql.rst:355-391

## sa-22
Answer: NOT DOCUMENTED. The documents only say that the wait for a free connection is set with `create_engine(pool_timeout=...)`, and that QueuePool blocks "for a fixed period of time" before raising the error. No default number of seconds is given.
Sources: errors.rst:60-93, core/pooling.rst:24-51

## sa-23
Answer: Only for children that are currently loaded in the parent's `children` collection. If the collection is not loaded, the ORM sends no DELETE for the children and does not SELECT them either, because `passive_deletes=True` is set. It then deletes the parent row, and the database's ON DELETE CASCADE deletes the remaining child rows.
Sources: orm/cascades.rst:414-455

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, but only on databases that support tuple IN, such as `WHERE (a, b) IN ((?, ?), ...)`. SQL Server does not support it, and SQLite needs at least version 3.15. SQLAlchemy does not check this in advance, so an unsupported database returns an error straight away.
Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:835-846, orm/queryguide/relationships.rst:973-980
