## sa-01
Answer: The pre-ping tries up to three times. After that it gives up and raises the last database error it received. This retry only happens in the uncommon case where the database accepts connections but can't answer the ping. If the database is not available at all, the initial connect fails and that connect error is raised normally.
Sources: core/pooling.rst:315-327

## sa-02
Answer: Use the external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/) for IBM Netezza Performance Server. Its footnote says it "supports version 1.3.x only at the moment", so the documentation lists no Netezza dialect that supports SQLAlchemy 2.1.
Sources: dialects/index.rst:110-115, dialects/index.rst:158-163

## sa-03
Answer: Don't assign anything other than None. Instead, mark the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`. Then `data=None` is sent explicitly as NULL, which skips both client-side and server-side defaults. Without it, the ORM leaves the None column out of the INSERT, so the server default is stored. This is long-standing ORM behaviour.
Sources: orm/persistence_techniques.rst:151-188, orm/persistence_techniques.rst:214-229

## sa-04
Answer: NOT DOCUMENTED. The documents never mention PgBouncer or poolers in transaction mode. They only describe disabling pooling in general with `poolclass=NullPool`.
Sources: core/pooling.rst:62-76, errors.rst:251-305

## sa-05
Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. It may not be available for UPDATE with RETURNING or for executemany (this depends on the DBAPI). Where the DBAPI can't determine it, the value is -1.
Sources: tutorial/data_update.rst:325-334

## sa-06
Answer: The Engine checks the log level only when a new connection is taken from the pool. For a Session, the new level takes effect after the current transaction ends and a new one begins. Until then, a Connection or Session already in a transaction won't log SQL under the new configuration.
Sources: core/engines.rst:546-557

## sa-07
Answer: Up to 63 characters, which is PostgreSQL's identifier limit. Longer generated names are shortened in a fixed, repeatable way, using a 4-character suffix based on the md5 hash of the long name.
Sources: core/constraints.rst:558-584

## sa-08
Answer: NOT DOCUMENTED. The supplied docs only show `MutableDict.as_mutable(JSONEncodedDict)` and point to the mutable extension. That extension's reference page is a Sphinx automodule/autoclass stub that wasn't expanded into text, so the docs say nothing about nested changes.
Sources: core/custom_types.rst:319-335, orm/extensions/mutable.rst:1-32

## sa-09
Answer: Use `mapped_column(insert_default=...)`, which can take a callable. `default_factory` is a dataclass-only parameter. It runs only when the object is constructed, so a plain `insert()` that builds no object never uses it. `insert_default` applies to every INSERT, however it is run. It can't be combined with `default`, and the attribute reads as None on a newly built object.
Sources: faq/ormconfiguration.rst:404-473

## sa-10
Answer: selectinload puts up to 500 parent primary key values into each SELECT. insertmanyvalues puts up to 1000 rows into each INSERT for most backends. That batch can be smaller because of a per-dialect limit on the number of bound parameters (at most 32700, or 999 on SQLite older than 3.32.0). You can change it with `create_engine(insertmanyvalues_page_size=...)` or with the execution option of the same name.
Sources: orm/queryguide/relationships.rst:830-834, core/connections.rst:2353-2397

## sa-11
Answer: By default (without `cascade_scalar_deletes`) the association object, for example `a.ab`, stays in place. If `AssociationProxy.cascade_scalar_deletes=True` is set, setting the proxy to None removes the association object too (`a.ab is None`). Collection-based proxies are different: they always remove the association object.
Sources: orm/extensions/associationproxy.rst:653-682

## sa-12
Answer: It can stay. In 2.x the `future` parameter on `create_engine()` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
Sources: core/future.rst:3-16

## sa-13
Answer: NOT DOCUMENTED. The supported-versions table is a `dialect-table` directive that wasn't converted to text. The rest of the docs only say "all supported SQL Server versions" without giving a minimum.
Sources: dialects/index.rst:27-33, dialects/mssql.rst:1-20, core/connections.rst:1901-1914

## sa-14
Answer: The "bulk UPDATE by primary key" form, meaning `update()` with a list of parameter dictionaries. It uses DBAPI executemany, which normally can't return rows. Bulk INSERT and UPDATE/DELETE with custom WHERE criteria do support `returning()`.
Sources: orm/queryguide/dml.rst:808-811, orm/queryguide/dml.rst:1158-1163

## sa-15
Answer: An `Enum` type. By default `typing.Literal` maps to `sqlalchemy.Enum`, which sets itself up from the literal strings, so on PostgreSQL it becomes a native `CREATE TYPE ... AS ENUM`. The Literal must contain only strings, or an error is raised. To control the name of the PostgreSQL type, give an explicit `Enum(..., name=...)` in `type_annotation_map` or in `mapped_column()`.
Sources: orm/declarative_tables.rst:1440-1510, orm/declarative_tables.rst:1559-1580

## sa-16
Answer: Open a Connection and begin a transaction on it. Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so the outer transaction stays as it was. Roll back that outer transaction at teardown.
Sources: orm/session_transaction.rst:651-691

## sa-17
Answer: NOT DOCUMENTED. pandas and DataFrames are not mentioned anywhere in the documentation.
Sources: none

## sa-18
Answer: URI filenames must be turned on. SQLite reads options such as `file:mydb?mode=ro` only when URI filenames are enabled, and for the `sqlite3` driver that means passing `uri=true`. Add `&uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. Without it, pysqlite warns that the query arguments are not accepted and ignores them.
Sources: errors.rst:307-314, errors.rst:271-273

## sa-19
Answer: Not with the default pool. An AsyncEngine should not be shared between event loops. If an engine moves to another loop, call `AsyncEngine.dispose()` before reusing it, or you may get "got Future attached to a different loop". If one engine must be shared between loops, disable pooling with `poolclass=NullPool`.
Sources: orm/extensions/asyncio.rst:973-992

## sa-20
Answer: ORM-enabled UPDATE with WHERE criteria bypasses unit-of-work automation and emits a single UPDATE for many rows. To intercept these operations with event handlers, the docs say to use `SessionEvents.do_orm_execute`. The docs don't say directly whether `version_id_col` is checked or whether `before_update` runs. My inference is that neither happens, because version checks and mapper `before_update` events belong to the unit-of-work flush.
Sources: orm/queryguide/dml.rst:1013-1052, orm/versioning.rst:3-12

## sa-21
Answer: Pass `native_inet_types=False` to `create_engine()`. psycopg and asyncpg return `ipaddress` objects by default, while psycopg2 only uses strings. This parameter makes all of these DBAPIs return strings.
Sources: dialects/postgresql.rst:369-391

## sa-22
Answer: NOT DOCUMENTED. The docs only say that a full QueuePool blocks "for a fixed period of time" before raising the timeout error, and that this is set with `create_engine(pool_timeout=...)`. No default value is given.
Sources: errors.rst:60-93, core/pooling.rst:24-36

## sa-23
Answer: The ORM sends its own DELETE only for children already loaded in `parent.children`, one statement per record. If the collection isn't loaded, no DELETE or SELECT is emitted for it. The ORM then deletes the parent row, and `ON DELETE CASCADE` in the database removes the remaining child rows.
Sources: orm/cascades.rst:415-460

## sa-24
Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other `Identity()` parameters.
Sources: core/defaults.rst:784-793

## sa-25
Answer: Yes, as long as the database supports "tuple IN". It doesn't work for composite primary keys on SQL Server or very old SQLite versions; all other included backends support it.
Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:973-980