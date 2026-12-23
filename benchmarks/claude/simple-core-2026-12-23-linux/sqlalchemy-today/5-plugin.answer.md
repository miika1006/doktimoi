I have everything I need and am writing up the 25 answers now.

## sa-01
Answer: Up to three times. This applies only in the uncommon case where the database accepts connections but cannot answer a "ping". After the third failure the pre-ping gives up and raises the last database error it received. If the database is not available at all, the first connect attempt fails and that error is raised normally.
Sources: core/pooling.rst:293-327

## sa-02
Answer: `nzalchemy`. It is the external dialect listed for "IBM Netezza Performance Server" in the external dialects table, which carries a footnote [1].
Sources: dialects/index.rst:111-116

## sa-03
Answer: Assign the SQL `null()` construct, as in `from sqlalchemy import null` and then `obj.data = null()`. The ORM then puts NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL, declare the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
Sources: orm/persistence_techniques.rst:150-230

## sa-04
Answer: NOT DOCUMENTED. PgBouncer is not mentioned anywhere in the documents; they only cover general pooling settings such as `pool_size`, `max_overflow`, `pool_recycle`, `pool_timeout` and pre-ping.
Sources: core/pooling.rst:27-40, core/connections.rst:564-571

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not each row was actually changed. One caveat: if the DBAPI cannot determine the rowcount, the value is -1.
Sources: tutorial/data_update.rst:325-334

## sa-06
Answer: Only once a new Connection is taken from the pool. The Engine checks the logging level only at connection checkout. A Session that is in a transaction will therefore start logging only after its current transaction ends and a new one begins.
Sources: core/engines.rst:540-556

## sa-07
Answer: Up to 63 characters, which is PostgreSQL's identifier limit. A longer generated name is truncated deterministically and given a 4-character suffix taken from the md5 hash of the long name (for example `..._a79e`).
Sources: core/constraints.rst:558-596

## sa-08
Answer: NOT DOCUMENTED. The documents only say that `MutableDict.as_mutable()` lets the ORM detect in-place changes to a dictionary-style JSON value, shown with a top-level key such as `obj.json_value["key"] = ...`. The mutable reference page is only autodoc directives and does not cover nested dictionaries.
Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:1-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`, which accepts a callable. `default_factory` is a dataclass-only option that runs only when the object is constructed, so it works only with unit-of-work inserts (`Session.add()` followed by flush or commit), not with a plain `insert()`. In a dataclass mapping, `insert_default` cannot be combined with `default`.
Sources: faq/ormconfiguration.rst:389-474

## sa-10
Answer:
- **selectinload:** puts up to 500 parent primary key values in one SELECT.
- **insertmanyvalues:** the batch size defaults to 1000 rows per INSERT for most backends. A per-dialect maximum on the number of bound parameters (at most 32700, or 999 on SQLite before 3.32.0) can make a batch smaller. You can change it with `create_engine(insertmanyvalues_page_size=...)` or with the `insertmanyvalues_page_size` execution option.

Sources: orm/queryguide/relationships.rst:800-839, core/connections.rst:2352-2416

## sa-11
Answer: By default (`cascade_scalar_deletes` not set), the association object, such as `a.ab`, stays in place. With `cascade_scalar_deletes=True`, setting the proxy to None also removes it, so `a.ab` becomes None. Collection-based proxies behave differently: they always remove the association object, and whether the row is deleted depends on the relationship's cascade.
Sources: orm/extensions/associationproxy.rst:640-678

## sa-12
Answer: It can stay. In 2.0 the `future` parameter of `create_engine` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table is a directive whose content is not in the source text. The documents only say "all supported SQL Server versions" without naming a minimum.
Sources: dialects/index.rst:27-60, core/connections.rst:1895-1914

## sa-14
Answer: The ORM "bulk UPDATE by primary key" form, meaning `update(Model)` with a list of parameter dictionaries passed to `Session.execute()`. It uses DBAPI executemany, which usually cannot return rows. Bulk INSERT, INSERT with values, upsert, and UPDATE/DELETE with WHERE criteria all support RETURNING.
Sources: orm/queryguide/dml.rst:30-45, orm/queryguide/dml.rst:808-811

## sa-15
Answer: A non-native Enum, which is VARCHAR. For `typing.Literal`, `native_enum` defaults to False, no type name is generated, and no `CREATE TYPE` is emitted. To get a PostgreSQL `CREATE TYPE` enum, you must use an explicit `Enum(..., name=...)`, for example in the type map.
Sources: orm/declarative_tables.rst:1534-1573

## sa-16
Answer: Open a connection and call `connection.begin()`. Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session uses SAVEPOINTs for its BEGIN, COMMIT and ROLLBACK and leaves the outer transaction as it found it. At teardown, roll back the outer transaction and close the connection.
Sources: orm/session_transaction.rst:640-700

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrames do not appear anywhere in the documents.
Sources: none

## sa-18
Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI options such as `mode` only when URI filenames are enabled. Without `uri=true`, the argument is not appended to the SQLite URI filename and a warning is issued.
Sources: errors.rst:310-331

## sa-19
Answer: Not with the default pool. Each event loop should not share the same AsyncEngine. If an engine moves to a different loop, call `AsyncEngine.dispose()` before using it there; otherwise you may get "Future attached to a different loop" errors. If the engine really must be shared across loops, create it with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-999

## sa-20
Answer: ORM-enabled UPDATE and DELETE with WHERE criteria bypass the unit of work, so per-object flush hooks like `before_update` do not run. To intercept these statements, use `SessionEvents.do_orm_execute`. The documents do not explicitly say whether `version_id_col` is checked. My inference is that it is not, because version checking belongs to the unit-of-work flush.
Sources: orm/queryguide/dml.rst:1013-1049, orm/events.rst:51-58, orm/versioning.rst:82-89

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return plain strings, as psycopg2 did. This parameter was added in 2.0.18.
Sources: dialects/postgresql.rst:369-393

## sa-22
Answer: NOT DOCUMENTED. The documents say only that QueuePool blocks for a fixed period before timing out, and that this period is set with `create_engine(pool_timeout=...)`; no default number of seconds is given.
Sources: errors.rst:60-118, core/pooling.rst:27-40

## sa-23
Answer: The documents describe this for a many-to-many relationship, with ON DELETE CASCADE on both foreign keys of the association table and `passive_deletes=True` on the Child side. The ORM sends its own DELETE for every Child object loaded in `Parent.children`. If that collection is not loaded, the ORM first runs a SELECT to load it. Next it deletes the matching association rows, and then it emits a DELETE for each loaded Child. It skips the SELECTs for each child's `Child.parents` collection.
Sources: orm/cascades.rst:544-623

## sa-24
Answer: Only `start` and `increment`. SQL Server uses a custom syntax that supports just these two parameters and ignores all the others.
Sources: core/defaults.rst:784-804

## sa-25
Answer: Yes, but it relies on the tuple form of IN: `WHERE (a, b) IN ((?, ?), ...)`. This is not supported on SQL Server, and SQLite needs at least version 3.15. SQLAlchemy does not check this in advance, so an unsupported database returns an error immediately.
Sources: orm/queryguide/relationships.rst:747-760, orm/queryguide/relationships.rst:834-846