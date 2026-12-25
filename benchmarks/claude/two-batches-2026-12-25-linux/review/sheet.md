# Blind review

## sqlalchemy sa-03

**Question:** One of my columns has a server_default, but for a particular object I want NULL stored. Setting the attribute to None still gives me the default, so what should I assign instead?

**Reference answer:** The null() construct from sqlalchemy, for example data=null(). It goes into the INSERT directly and bypasses client-side and server-side defaults, whereas None is treated as if the attribute had never been set.

**Expected sources:** orm/persistence_techniques.rst

### B-9580e8

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`), for example `MyObject(data=null())`. The ORM puts NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL for every object, give the column's type `.evaluates_none()` instead.
> Sources: orm/persistence_techniques.rst:178-221

### B-9e76e2

> Answer: Assign the `null()` SQL construct, e.g. `MyObject(id=1, data=null())` after `from sqlalchemy import null`. This puts SQL NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to always be stored as NULL, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:134-230

### B-5cd254

> Answer: Assign the SQL `null()` construct, for example `MyObject(id=1, data=null())` with `from sqlalchemy import null`. It always puts SQL NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL, declare the type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-230

### B-f4712c

> Answer: Assign the `null()` SQL construct, for example `obj = MyObject(id=1, data=null())` with `from sqlalchemy import null`. The ORM puts NULL straight into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to mean NULL for every object, declare the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:134-230

### B-ca4b60

> Answer: Assign the `null()` SQL construct (`from sqlalchemy import null`; `obj.data = null()`). The ORM puts SQL NULL straight into the INSERT and skips client- and server-side defaults. The other option is to declare the column type with `.evaluates_none()` (for example `String(50).evaluates_none()`). The ORM then passes plain `None` through as NULL.
> Sources: orm/persistence_techniques.rst:150-230

### B-1184fd

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`; e.g. `obj.data = null()`). The ORM puts NULL straight into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to mean NULL everywhere, declare the column type with `.evaluates_none()` instead, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-230

### B-62e1f5

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`; e.g. `MyObject(data=null())`). The INSERT then contains an explicit NULL and skips client- and server-side defaults. Another option is to configure the column's type with `TypeEngine.evaluates_none()`, so that Python `None` is passed through and stored as NULL.
> Sources: orm/persistence_techniques.rst:185-215

### B-880798

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`; e.g. `MyObject(id=1, data=null())`). The ORM puts it straight into the INSERT, skipping client and server defaults, so NULL is stored. To make plain `None` store NULL on every object, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:160-225

### B-b0c1c6

> Answer: Assign the SQL `null()` construct, e.g. `MyObject(id=1, data=null())` after `from sqlalchemy import null`. It always puts SQL NULL into the INSERT and skips client-side and server-side defaults. Plain `None` counts as "not assigned", so the default is used. If you want `None` itself to mean NULL, declare the type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-221

### B-732d19

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`, then `obj.data = null()`). This puts SQL NULL directly into the INSERT and bypasses both client-side and server-side defaults. To make plain `None` store NULL instead, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:134-230

## sqlalchemy sa-05

**Question:** If an UPDATE sets a column to the value it already had, does that row still count in result.rowcount?

**Reference answer:** Yes. rowcount is the number of rows matched by the WHERE clause, no matter whether they were actually modified.

**Expected sources:** tutorial/data_update.rst

### B-7a0967

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. It may be unavailable when the statement uses RETURNING or executemany, depending on the driver; in that case it is -1.
> Sources: tutorial/data_update.rst:323-334

### B-09e0c7

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. `rowcount` may not be available with RETURNING or executemany (this depends on the DBAPI), and it is -1 when the DBAPI can't determine it.
> Sources: tutorial/data_update.rst:322-334

### B-c292da

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available with RETURNING or executemany (this depends on the DBAPI), and it is -1 when the DBAPI can't determine it.
> Sources: tutorial/data_update.rst:323-334

### B-b62590

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not the row actually changed. Caveats: it may not be available when the statement uses RETURNING or runs as executemany, it is -1 when the DBAPI can't determine it, and some third-party drivers don't support it.
> Sources: tutorial/data_update.rst:322-346

### B-979bb0

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. If the DBAPI can't determine it, the value is -1.
> Sources: tutorial/data_update.rst:323-334

### B-d349bc

> Answer: Yes. `rowcount` is the number of rows matched by the WHERE clause, whether or not the row was actually changed. Caveats: it may not be available for UPDATE/DELETE with RETURNING or for executemany runs (this depends on the DBAPI). It is `-1` when the DBAPI can't determine it.
> Sources: tutorial/data_update.rst:325-351

### B-458f01

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. It may not be available with RETURNING or executemany, and it is -1 when the DBAPI cannot determine it.
> Sources: tutorial/data_update.rst:322-334

### B-462b7a

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Some caveats apply: it is `-1` when the DBAPI cannot determine it, and some drivers do not support it at all (check `supports_sane_rowcount`).
> Sources: tutorial/data_update.rst:288-351

### B-d4e0e8

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available when RETURNING or executemany is used (this depends on the DBAPI). It is -1 when the DBAPI cannot determine it.
> Sources: tutorial/data_update.rst:288-336

### B-e44093

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available with RETURNING or executemany (this depends on the driver), and it is -1 when the driver can't determine it.
> Sources: tutorial/data_update.rst:288-334

## sqlalchemy sa-06

**Question:** I turned on INFO logging for SQLAlchemy while the app was already running, but an open Session still doesn't print its SQL. When does the change take effect?

**Reference answer:** When the next connection is taken from the pool, because the level is only checked at that point. For a Session that is after its current transaction has ended and another has begun.

**Expected sources:** core/engines.rst

### B-1ee5e4

> Answer: The Engine checks the log level only when it takes a new connection from the pool. A Session that is in a transaction therefore won't log SQL until that transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-056e58

> Answer: The Engine checks the logging level only when a new connection is taken from the pool. A Session that is active in a transaction won't log SQL under the new setting until that transaction ends and a new one begins with a new Connection.
> Sources: core/engines.rst:544-556

### B-23d9d4

> Answer: The Engine checks the log level only when a new connection is taken from the pool. A Session that is in a transaction will not log under the new setting until that transaction ends and a new one begins with a new connection.
> Sources: core/engines.rst:540-557

### B-d58e53

> Answer: The Engine only checks the log level when a new connection is taken from the pool. An active Session therefore won't log SQL until its current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-63e264

> Answer: The Engine checks the logging level only when it takes a new connection from the pool. An active Session will not log SQL under the new setting until its current transaction ends and a new one begins with a new Connection.
> Sources: core/engines.rst:544-556

### B-020c6f

> Answer: The Engine only checks the log level when a new connection is taken from the pool. A Session that is already in a transaction starts logging after the current transaction ends and a new one begins (on a new connection). An already active Connection likewise logs nothing until a new Connection is obtained.
> Sources: core/engines.rst:544-556

### B-15f756

> Answer: The Engine checks the logging level only when a new connection is taken from the pool. An active Connection, or a Session that is in a transaction, won't log SQL under the new setting until it gets a new connection. For a Session, that happens after the current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-1bea7d

> Answer: The Engine checks the log level only when it gets a new connection from the pool. A Session that is in a transaction therefore starts logging under the new setting only after its current transaction ends and a new one begins with a new connection.
> Sources: core/engines.rst:544-556

### B-150977

> Answer: The Engine checks the log level only when it gets a new connection from the pool. A Connection that is already active, or a Session in a transaction, will not log SQL under the new setting until it gets a new Connection. For a Session, that happens when the current transaction ends and a new one begins.
> Sources: core/engines.rst:540-555

### B-b2ac24

> Answer: The Engine checks the log level only when it gets a new connection from the pool. An active Connection, or a Session in the middle of a transaction, won't log SQL until a new connection is procured. For a Session, that means after the current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

## sqlalchemy sa-09

**Question:** My mapped dataclass fills a column through default_factory, but rows I add with a plain insert() statement don't get that value. What should I use instead?

**Reference answer:** insert_default. default_factory only runs when an object is constructed, so a plain insert() never uses it, while insert_default applies to every INSERT statement.

**Expected sources:** faq/ormconfiguration.rst

### B-34e5cb

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so a plain `insert()` doesn't use it; it only helps with `Session.add()` plus flush or commit. `insert_default` applies to every INSERT, however it is run.
> Sources: faq/ormconfiguration.rst:431-442

### B-7acd02

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is for dataclasses only and runs only when the object is constructed, so a plain `insert()` never uses it. `insert_default` applies to every INSERT, however it is run. Note that the dataclass `default` cannot be used together with `insert_default`.
> Sources: faq/ormconfiguration.rst:431-442, faq/ormconfiguration.rst:412-418

### B-9bb7be

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` works only for dataclasses and only runs when the object is constructed, that is, for objects saved through `Session.add()` and flush or commit. It doesn't apply to a plain `insert()` statement.
> Sources: faq/ormconfiguration.rst:431-442

### B-c61e30

> Answer: Use `mapped_column(insert_default=...)` instead. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It does not apply to a plain `insert()`, only to unit-of-work inserts (Session.add plus flush/commit).
> Sources: faq/ormconfiguration.rst:420-448

### B-0d9a49

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it has no effect on a plain `insert()`. It only helps with unit-of-work inserts (`Session.add` plus flush or commit). `insert_default` applies to INSERT statements however they are run.
> Sources: faq/ormconfiguration.rst:420-445

### B-b2e12b

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so a plain `insert()` doesn't use it. `insert_default` applies to every INSERT, however it is run. `default` and `insert_default` can't both be used.
> Sources: faq/ormconfiguration.rst:420-442

### B-f9a010

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only option that runs only when the object is constructed, so a plain `insert()` never uses it; it only helps with unit-of-work inserts (`Session.add` plus flush or commit). `insert_default` applies to every INSERT however it is run. With `insert_default`, the attribute reads `None` on a newly built object.
> Sources: faq/ormconfiguration.rst:420-445

### B-0be667

> Answer: Use `mapped_column(insert_default=...)` instead. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It therefore works for unit-of-work inserts (`Session.add()` with flush/commit) but not for a plain `insert()`. `insert_default` applies to INSERT statements however they are run.
> Sources: faq/ormconfiguration.rst:431-445

### B-678715

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It does not apply to a plain `insert()`, only to unit-of-work inserts (`Session.add` plus flush/commit). `insert_default` applies to INSERT statements no matter how they are run.
> Sources: faq/ormconfiguration.rst:431-445

### B-7ce72c

> Answer: Use `mapped_column(insert_default=...)` with your callable. `default_factory` is a dataclass-only setting that runs only when the object is constructed, so it never applies to a plain `insert()`. It only works for objects saved through the unit of work (`Session.add()` plus flush or commit). `insert_default` applies to every INSERT however it is run. You can use `default` or `insert_default`, but not both.
> Sources: faq/ormconfiguration.rst:420-445

## sqlalchemy sa-11

**Question:** What happens to the association object in between when I set a scalar association proxy to None?

**Reference answer:** It stays in place, unless the proxy was created with cascade_scalar_deletes=True; then it is removed as well.

**Expected sources:** orm/extensions/associationproxy.rst

### B-052555

> Answer: By default the association object stays in place (e.g. `a.ab` still exists). It is removed (`a.ab` becomes None) only if the proxy is created with `cascade_scalar_deletes=True`. Collection-based proxies behave differently: removing a member always removes the association object, and whether its row is deleted depends on the relationship's cascade setting.
> Sources: orm/extensions/associationproxy.rst:623-682

### B-3154e3

> Answer: By default the association object stays in place. It is removed (e.g. `a.ab` becomes None) only if the proxy has `cascade_scalar_deletes=True`. Collection-based proxies always remove the association object; whether its row is deleted depends on the relationship's cascade setting.
> Sources: orm/extensions/associationproxy.rst:639-678

### B-216f11

> Answer: By default the association object stays in place, so after `a.b = None`, `a.ab` still exists. It is removed only if `AssociationProxy.cascade_scalar_deletes` is set; then `a.ab` becomes None. Collection-based proxies behave differently: they always remove the association object, and whether its row is deleted depends on the relationship's cascade setting.
> Sources: orm/extensions/associationproxy.rst:669-680

### B-a81348

> Answer: By default, the association object stays in place (`a.ab` remains). It is removed only if the proxy has `cascade_scalar_deletes=True`; then `a.b = None` also sets `a.ab` to None. Collection-based proxies behave differently: they always remove the association object.
> Sources: orm/extensions/associationproxy.rst:623-678

### B-d9ccc1

> Answer: By default the association object stays in place. With `cascade_scalar_deletes=True` on the proxy, setting it to None also removes the association object (`a.ab` becomes None). Collection-based proxies behave differently: the in-between object is always removed.
> Sources: orm/extensions/associationproxy.rst:639-678

### B-ed4e69

> Answer: By default the association object (e.g. `a.ab`) stays in place. It is removed (`a.ab is None`) only when `cascade_scalar_deletes=True` is set on the association proxy. Collection-based proxies behave differently: they always remove the association object.
> Sources: orm/extensions/associationproxy.rst:639-678

### B-b991ba

> Answer: By default (`cascade_scalar_deletes` not set), the association object (such as `a.ab`) stays in place. With `AssociationProxy.cascade_scalar_deletes=True`, setting the proxy to None also removes it (`a.ab` becomes None). Collection-based proxies behave differently: their association object is always removed, and whether the row is deleted depends on the relationship cascade.
> Sources: orm/extensions/associationproxy.rst:669-678

### B-a5c596

> Answer: The association object stays in place, unless `AssociationProxy.cascade_scalar_deletes=True` is set; then setting the proxy to None removes it too (`a.ab` becomes None). Collection-based proxies behave differently: they always remove the association object.
> Sources: orm/extensions/associationproxy.rst:669-678

### B-5607f1

> Answer: By default the association object stays in place (e.g. `a.ab` remains). It is removed only if `AssociationProxy.cascade_scalar_deletes=True` is set. Collection-based proxies behave differently: they always remove the association object, and the relationship cascade decides whether the row is deleted.
> Sources: orm/extensions/associationproxy.rst:669-680

### B-d4f68e

> Answer: By default the association object stays in place (e.g. `a.ab` remains). It is removed only when `AssociationProxy.cascade_scalar_deletes` is set; then `a.b = None` also makes `a.ab` None. Proxies to collections behave differently: there the association object is always removed.
> Sources: orm/extensions/associationproxy.rst:669-678

## sqlalchemy sa-12

**Question:** We still pass future=True to create_engine from our 1.4 days. Is that a problem in 2.x, or can it stay?

**Reference answer:** It can stay. The parameter is kept for backwards compatibility, but if it is given at all, its value has to be True.

**Expected sources:** core/future.rst

### B-7c9de4

> Answer: It can stay. In 2.0 the `future` parameter of `create_engine()` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-31dd50

> Answer: It can stay. In 2.0 the `future` parameter on `create_engine()` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-607c19

> Answer: It can stay. In 2.0, `future` on `create_engine` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-bf9223

> Answer: It can stay. In 2.0 the `future` parameter on `create_engine` and `Session` is still accepted for backward compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-e516bd

> Answer: It can stay. In 2.0 the `future` parameter on `create_engine` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-ec6c7d

> Answer: It can stay. In 2.0 the `future` parameter on `create_engine` and `Session` is still accepted for backward compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-a00e18

> Answer: It can stay. In 2.0 the `future` parameter of `create_engine` (and `Session`) is kept for backward compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-2ced50

> Answer: It can stay. In 2.x the `future` parameter on `create_engine` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-e520c6

> Answer: It can stay. In 2.0 the `future` parameter on `create_engine` (and `Session`) is still accepted for backward compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-8c48cd

> Answer: It can stay. In 2.x the `future` parameter of `create_engine` (and `Session`) is kept for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

## sqlalchemy sa-14

**Question:** Which kind of bulk INSERT, UPDATE or DELETE through Session.execute() can't give me rows back with returning()?

**Reference answer:** Bulk UPDATE by primary key, that is update() executed with a list of dictionaries that contain the primary keys. All the other forms support RETURNING.

**Expected sources:** orm/queryguide/dml.rst

### B-13d0e8

> Answer: The "bulk UPDATE by primary key" mode, meaning `update(Model)` passed to `Session.execute()` with a list of parameter dictionaries. It runs as executemany, which usually can't return rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:776-811

### B-c1cb5f

> Answer: The "bulk UPDATE by primary key" feature, i.e. an `update()` passed with a list of parameter dictionaries. It runs through DBAPI executemany, which usually can't return rows. Bulk INSERT does support RETURNING on backends that support RETURNING with executemany.
> Sources: orm/queryguide/dml.rst:808-820, orm/queryguide/dml.rst:114-120

### B-e6a975

> Answer: The "bulk UPDATE by primary key" mode, where you pass a list of parameter dictionaries. It runs as a DBAPI executemany, which normally doesn't return result rows.
> Sources: orm/queryguide/dml.rst:808-811

### B-06317d

> Answer: The "bulk UPDATE by primary key" mode, where you pass a list of parameter dictionaries. It runs through DBAPI executemany, which usually can't return rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:795-811

### B-b24042

> Answer: "Bulk UPDATE by primary key", meaning an `update()` run with a list of parameter dictionaries. It uses DBAPI executemany, which usually doesn't return result rows. The older legacy bulk methods, such as `bulk_insert_mappings`, also don't support RETURNING.
> Sources: orm/queryguide/dml.rst:808-811; orm/queryguide/dml.rst:585-593

### B-f5d1a9

> Answer: "Bulk UPDATE by primary key", i.e. an `update()` run with a list of parameter dictionaries. That list makes the driver use executemany, which usually doesn't return rows. ORM UPDATE and DELETE with custom WHERE criteria do support `returning()`, and bulk INSERT supports RETURNING too.
> Sources: orm/queryguide/dml.rst:802-811, orm/queryguide/dml.rst:1156-1185

### B-84dd86

> Answer: "Bulk UPDATE by primary key", i.e. an `update()` run with a list of parameter dictionaries. It uses DBAPI executemany, which normally returns no rows. ORM bulk INSERT does support RETURNING.
> Sources: orm/queryguide/dml.rst:802-811, orm/queryguide/dml.rst:376-421

### B-612e48

> Answer: "Bulk UPDATE by primary key" mode, which means passing `update(Model)` with a list of parameter dictionaries that each contain a full primary key. It uses DBAPI executemany, which normally doesn't return result rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:776-811

### B-49150a

> Answer: The "bulk UPDATE by primary key" form, where you pass a list of parameter dictionaries to `Session.execute()` with `update()`. It uses DBAPI executemany, which usually cannot return rows. All the other forms in the table support RETURNING: bulk INSERT, INSERT with values, upsert, and UPDATE or DELETE with WHERE criteria.
> Sources: orm/queryguide/dml.rst:28-44, orm/queryguide/dml.rst:808-811

### B-fb60d2

> Answer: The "bulk UPDATE by primary key" form, meaning `update()` passed to `Session.execute()` with a list of parameter dictionaries. It uses DBAPI executemany, which normally returns no rows. Separately, bulk INSERT…RETURNING does not work on MySQL; MariaDB supports it.
> Sources: orm/queryguide/dml.rst:808-811, orm/queryguide/dml.rst:114-121

## sqlalchemy sa-15

**Question:** What column type do I get on PostgreSQL when I annotate an attribute as Mapped[Literal['new', 'done']]?

**Reference answer:** VARCHAR, not a native enum type, because native_enum defaults to False for typing.Literal. For a native type you have to supply an explicit sqlalchemy.Enum with a name.

**Expected sources:** orm/declarative_tables.rst

### B-59bf07

> Answer: A `typing.Literal` maps to `Enum` with `native_enum=False` by default. No type name is generated, so on PostgreSQL you get `VARCHAR`, not `CREATE TYPE`. To get a native PostgreSQL enum, give an explicit `sqlalchemy.Enum(..., name="...")`, either in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1598, orm/declarative_tables.rst:1415-1425

### B-67abf2

> Answer: An `Enum` whose `native_enum` defaults to False for a `Literal`. No type name is generated, so you get VARCHAR, not a PostgreSQL `CREATE TYPE`. To get a native PostgreSQL enum, use an explicit `Enum(..., name="...")`, for example in `type_annotation_map`.
> Sources: orm/declarative_tables.rst:1407-1416, orm/declarative_tables.rst:1534-1575

### B-184305

> Answer: A non-native `Enum`, which means VARCHAR. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `sqlalchemy.Enum(..., name=...)` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1598

### B-daac0f

> Answer: A Literal made only of strings maps automatically to SQLAlchemy `Enum`. On PostgreSQL this becomes a native ENUM type (`CREATE TYPE ... AS ENUM`), as in the docs' Enum example. You can add `native_enum=False` in `type_annotation_map` to get a non-native enum. Literals with non-string values can be mapped to other types, such as JSON.
> Sources: orm/declarative_tables.rst:1407-1500, orm/declarative_tables.rst:1600-1625, orm/declarative_tables.rst:1662-1689

### B-10946c

> Answer: A non-native `Enum`, stored as `VARCHAR`. With `typing.Literal`, `native_enum` defaults to False and no name is generated. To get a PostgreSQL `CREATE TYPE`, declare an explicit `Enum(..., name="...")` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1536-1600

### B-0a08b0

> Answer: `VARCHAR`. A `typing.Literal` maps to `Enum` with `native_enum` defaulting to False, so no type name is generated and no `CREATE TYPE` is used. Getting a PostgreSQL `CREATE TYPE` from a Literal needs an explicit `Enum` configuration.
> Sources: orm/declarative_tables.rst:1415-1421, orm/declarative_tables.rst:1545-1559

### B-0db004

> Answer: `VARCHAR`. An `Enum` built from a `typing.Literal` defaults to `native_enum=False`, so no type name is generated and no `CREATE TYPE` is used. For a native PostgreSQL enum, give an explicit `sqlalchemy.Enum(..., name="...")` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1598

### B-f785a4

> Answer: `VARCHAR`. A `typing.Literal` maps to `Enum` with `native_enum=False`, so no type name is generated and no `CREATE TYPE` is used. To get a PostgreSQL `CREATE TYPE` enum you must give an explicit `Enum` with a name.
> Sources: orm/declarative_tables.rst:1415-1421, orm/declarative_tables.rst:1539-1559

### B-342643

> Answer: A non-native `Enum`, stored as `VARCHAR`. For `typing.Literal`, `native_enum` defaults to False and no name is generated. To get a PostgreSQL `CREATE TYPE` enum, you must give an explicit `sqlalchemy.Enum(..., name=...)`, either in `type_annotation_map` or in the mapping.
> Sources: orm/declarative_tables.rst:1415-1425, orm/declarative_tables.rst:1534-1574

### B-0daf6c

> Answer: An `Enum` type. A `Literal` made only of strings maps automatically to SQLAlchemy's `Enum`, which on PostgreSQL becomes a native ENUM created with `CREATE TYPE ... AS ENUM`. To get a non-native enum, map `typing.Literal: Enum(enum.Enum, native_enum=False)` in `type_annotation_map`. A `Literal` with non-string values can be mapped to another type, such as JSON.
> Sources: orm/declarative_tables.rst:1407-1500, orm/declarative_tables.rst:1600-1625, orm/declarative_tables.rst:1662-1689

## sqlalchemy sa-16

**Question:** In our tests the Session is bound to a connection whose outer transaction gets rolled back at the end. How do I set up the Session so that the tested code can call commit() and rollback() without touching that outer transaction?

**Reference answer:** Pass join_transaction_mode="create_savepoint" together with bind=connection. The Session then works with SAVEPOINTs for its own commit and rollback and leaves the external transaction as it was.

**Expected sources:** orm/session_transaction.rst

### B-bde151

> Answer: Open a connection, start the outer transaction with `connection.begin()`, then create the session as `Session(bind=connection, join_transaction_mode="create_savepoint")`. The tested code's `commit()` and `rollback()` then work on savepoints. At teardown, close the session, call `trans.rollback()` and close the connection. Everything is undone, including the commits.
> Sources: orm/session_transaction.rst:636-713

### B-e4a2bb

> Answer: Bind the Session to the connection with `join_transaction_mode="create_savepoint"`, for example `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The tested code can then call `commit()` and `rollback()`. In teardown, close the session and roll back the outer transaction with `self.trans.rollback()`, which undoes everything, including commits.
> Sources: orm/session_transaction.rst:636-707

### B-b26e7e

> Answer: In `setUp`: connect with `engine.connect()`, start the outer transaction with `connection.begin()`, then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The tested code can call `commit()` and `rollback()`, which act on savepoints. In `tearDown`: `session.close()`, then roll back the outer transaction, then `connection.close()`.
> Sources: orm/session_transaction.rst:636-713

### B-b4183f

> Answer: Open a connection, call `connection.begin()`, then create `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN, COMMIT and ROLLBACK, and leaves the outer transaction as it was. At teardown, close the session, roll back the outer transaction and close the connection.
> Sources: orm/session_transaction.rst:636-713

### B-4e2cbc

> Answer: Open a connection and begin the outer transaction with `connection.begin()`. Then create the Session as `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session's `commit()` and `rollback()` then work on SAVEPOINTs. In teardown, call `session.close()`, then `trans.rollback()`, then `connection.close()`.
> Sources: orm/session_transaction.rst:636-713

### B-40a5e7

> Answer: Bind the Session to the test connection and set `join_transaction_mode="create_savepoint"`, as in `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The tested code's `commit()` and `rollback()` then work on SAVEPOINTs. At teardown, roll back the outer transaction to undo everything.
> Sources: orm/session_transaction.rst:636-699

### B-22f15d

> Answer: 
> 1. Open a Connection and begin a transaction on it (`self.trans = self.connection.begin()`).
> 2. Create the Session with `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so the tested code can call `commit()` and `rollback()` and the outer transaction stays as it was.
> 3. At teardown, call `session.close()` and then `self.trans.rollback()`. This reverts everything, including commits.
> 
> Since 2.0, no event handlers are needed to reset the nested transaction.
> Sources: orm/session_transaction.rst:636-707

### B-b92078

> Answer: Open a Connection, begin the outer transaction, and bind the Session to that connection with `join_transaction_mode="create_savepoint"`, e.g. `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN, COMMIT and ROLLBACK, so the outer transaction is left as it was. In teardown, close the session and roll back the outer transaction.
> Sources: orm/session_transaction.rst:636-713

### B-4cfcb3

> Answer: Open a Connection and begin the outer transaction on it. Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so the outer transaction is left as it was. At teardown, call `session.close()` and then roll back the outer transaction, which undoes everything, including the commits.
> Sources: orm/session_transaction.rst:636-707

### B-81e65e

> Answer: Bind the Session to the connection with `join_transaction_mode="create_savepoint"`: `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The steps are:
> 1. Open the connection and call `connection.begin()`.
> 2. Create the Session as above.
> 3. At teardown, close the session, roll back the outer transaction, then close the connection.
> 
> Everything the test did is undone, including its commits.
> Sources: orm/session_transaction.rst:636-713

## sqlalchemy sa-18

**Question:** I added ?mode=ro to the file URL of my SQLite database, but the option seems to be ignored. What is missing?

**Reference answer:** uri=true has to be in the URL as well, for example sqlite:///file:mydb?mode=ro&uri=true. Without it the name is treated as an ordinary filename and options such as mode have no effect.

**Expected sources:** errors.rst

### B-1e9fab

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. Without it the database name is treated as an ordinary filename and the other arguments do nothing. Options meant for the `sqlite3` driver itself can instead go in `connect_args`.
> Sources: errors.rst:307-338

### B-56adb4

> Answer: `uri=true` is missing, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. Without it the database name is treated as an ordinary filename and the other arguments do nothing (pysqlite warns about this). You can also pass arguments meant for the sqlite3 driver itself through `connect_args`.
> Sources: errors.rst:307-338

### B-25e4a1

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI-filename options only when URI filenames are enabled. Without `uri=true`, query arguments the driver doesn't recognize are not added to the SQLite URI filename, and SQLAlchemy warns about them.
> Sources: errors.rst:310-331

### B-66af8b

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. Without it, the database name is treated as a plain filename and the extra arguments do nothing. Arguments meant for the sqlite3 driver itself can go in `connect_args` instead.
> Sources: errors.rst:307-338

### B-c22f01

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. Without it the database name is treated as an ordinary filename and the extra query arguments have no effect. Options meant for the `sqlite3` driver itself can instead go in `connect_args`.
> Sources: errors.rst:307-338

### B-85b756

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. Without it the database name is treated as an ordinary filename and the other query arguments have no effect. Options meant for the `sqlite3` driver itself can also be passed through `connect_args`.
> Sources: errors.rst:307-338

### B-f51789

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite only reads URI filename options like `mode` when URI filenames are enabled. Without `uri=true`, SQLAlchemy doesn't add unrecognised arguments to the URI filename.
> Sources: errors.rst:310-331

### B-c69df3

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads options in the filename only when URI filenames are enabled. Without `uri=true`, query arguments the driver doesn't recognize are ignored and a warning is issued.
> Sources: errors.rst:307-332

### B-eadd1d

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. Without it the database name is treated as an ordinary filename and the query arguments have no effect. Arguments meant for the sqlite3 driver itself can also go through `connect_args`.
> Sources: errors.rst:307-338

### B-db30d5

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads these options only when URI filenames are enabled. Without `uri=true`, query arguments the driver doesn't recognise are not added to the SQLite URI filename.
> Sources: errors.rst:310-331

## sqlalchemy sa-19

**Question:** We run several asyncio event loops in separate threads. Can they all share a single AsyncEngine?

**Reference answer:** Not with the default pool. To share it anyway, create it with poolclass=NullPool, so that no connection is used more than once.

**Expected sources:** orm/extensions/asyncio.rst

### B-88ebb1

> Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If an engine moves to another loop, call `AsyncEngine.dispose()` before reusing it, or you may get a `RuntimeError` saying a "Future [is] attached to a different loop". If it really must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-a502fd

> Answer: Not with the default pool. Different event loops should not share one AsyncEngine. When an engine moves to another loop, call `AsyncEngine.dispose()` before reusing it, or you may get "Future attached to a different loop". If the engine must be shared, set `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-c208e7

> Answer: Not with the default pool. If an AsyncEngine moves to another event loop, call `AsyncEngine.dispose()` before using it there. Otherwise you may get a RuntimeError ("…attached to a different loop"). If one engine really must be shared between loops, turn off pooling with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-2cc7e7

> Answer: Not with the default pool. Do not share one AsyncEngine across event loops. If you move it to another loop, call `AsyncEngine.dispose()` before using it there; otherwise you may get a "Future attached to a different loop" `RuntimeError`. If the engine really must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-965c68

> Answer: Not with the default pool. Don't share one AsyncEngine across different event loops. If you move an engine to another loop, call `AsyncEngine.dispose()` before using it there; otherwise you may get a "Future attached to a different loop" RuntimeError. If it really must be shared, turn pooling off with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-6093c0

> Answer: Not with the default pool. To share one engine across loops, create it with `poolclass=NullPool`. If you move an engine from one loop to another, call `AsyncEngine.dispose()` before reusing it, or you may get "Future attached to a different loop" errors.
> Sources: orm/extensions/asyncio.rst:973-999

### B-d724fd

> Answer: Not with the default pool. If an AsyncEngine moves to another event loop, call `AsyncEngine.dispose()` before reusing it there; otherwise you may get a "Future attached to a different loop" RuntimeError. If one engine has to be shared across loops, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-d6c57d

> Answer: Not with the default pool. Call `AsyncEngine.dispose()` before reusing an engine on a different loop, otherwise you can get "Future attached to a different loop" errors. If one engine really must be shared across loops, configure it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-07dfa0

> Answer: Not with the default pool. An AsyncEngine should not be shared across event loops. If you move it to another loop, call `AsyncEngine.dispose()` before reusing it; otherwise you may get a "got Future attached to a different loop" RuntimeError. If the engine must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-73624f

> Answer: Not with the default pool. If an AsyncEngine moves to another loop, call `AsyncEngine.dispose()` before reusing it there; otherwise you may get "Future attached to a different loop" errors. If one engine really must be shared across loops, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

## sqlalchemy sa-20

**Question:** If I update rows with session.execute(update(User).where(...)) instead of changing loaded objects, is my version_id_col still checked, and do my before_update listeners run?

**Reference answer:** Neither happens. The version counter is only checked when the Session flushes individual objects, and mapper events such as before_update also run only during a flush.

**Expected sources:** orm/versioning.rst, orm/session_events.rst

### B-a05df1

> Answer: Only partly documented. ORM-enabled UPDATE skips the unit of work and emits a single statement for all matching rows. To hook into these operations, the docs say to use `SessionEvents.do_orm_execute`, not the per-object mapper events. The docs don't say whether `version_id_col` is checked in this mode; the versioning page only describes the check for unit-of-work UPDATEs.
> Sources: orm/queryguide/dml.rst:1013-1050, orm/versioning.rst:50-91

### B-808aa2

> Answer: Only partly documented. ORM-enabled UPDATE and DELETE bypass the unit of work and emit a single statement. To intercept them with event handlers, use `SessionEvents.do_orm_execute`, so `before_update` mapper listeners do not run. The docs do not mention `version_id_col` for these statements; because the versioning check happens in the unit of work, I infer it is not checked.
> Sources: orm/queryguide/dml.rst:1013-1050, orm/versioning.rst:3-37

### B-f06fd8

> Answer: Neither applies. Versioning works only during `Session.flush()`, because it compares against the in-memory object, and does not apply to multi-row UPDATE or DELETE statements. Flush events such as `before_update` also don't run for ORM-enabled UPDATE and DELETE statements; to intercept those, use `SessionEvents.do_orm_execute`.
> Sources: orm/versioning.rst:14-20, orm/session_events.rst:359-363, orm/queryguide/dml.rst:1013-1050

### B-209667

> Answer: The documents only partly answer this. ORM-enabled UPDATE and DELETE skip the unit-of-work automation and emit a single statement. To catch these operations with event handlers, the documents say to use `SessionEvents.do_orm_execute`. My inference, not stated in the documents: `before_update` mapper events don't run for these statements. The documents don't say whether `version_id_col` is checked.
> Sources: orm/queryguide/dml.rst:1016-1049

### B-bbd73f

> Answer: The version counter is not checked. Versioning relies on the in-memory copy of each object and only applies during `Session.flush()`, not to multi-row UPDATE statements. ORM-enabled UPDATEs skip the unit of work, and to intercept them the docs say to use `SessionEvents.do_orm_execute`. My inference: the per-object `before_update` mapper events don't run either, but the docs don't say this outright.
> Sources: orm/versioning.rst:14-20, orm/queryguide/dml.rst:1013-1017, orm/queryguide/dml.rst:1048-1049

### B-72c06c

> Answer: ORM-enabled UPDATE and DELETE skip the unit-of-work automation and send one statement that matches many rows. To catch them with event handlers, the documents point to `SessionEvents.do_orm_execute`, which implies that mapper-level events such as `before_update` do not run. The documents do not say directly whether `version_id_col` is checked. They describe the version check only for UPDATEs the ORM itself sends during flush.
> Sources: orm/queryguide/dml.rst:1013-1049, orm/versioning.rst:3-12

### B-9715dc

> Answer: Partly documented.
> - **What the docs say:** ORM-enabled UPDATE/DELETE skips unit-of-work automation. To intercept these statements you use `SessionEvents.do_orm_execute`. The version counter is described as "updated and checked within the unit of work flush process".
> - **My inference (not stated directly):** version_id_col is not checked and `before_update` mapper listeners do not run for `session.execute(update(...))`.
> Sources: orm/queryguide/dml.rst:1013-1049, orm/declarative_config.rst:199-205, orm/versioning.rst:6-12

### B-46b2a1

> Answer: The docs say ORM-enabled UPDATE/DELETE skips the unit of work and emits a single statement for all matching rows. To intercept these operations with event handlers, they say to use `SessionEvents.do_orm_execute`. The version counter is described as being "updated and checked within the unit of work flush process". My inference, not stated outright: the version check and `before_update` mapper listeners don't apply to these statements.
> Sources: orm/queryguide/dml.rst:1013-1049, orm/declarative_config.rst:197-205

### B-63bdc8

> Answer: No to both. The version counter applies only to the `Session.flush()` process. It doesn't take effect for multirow UPDATE/DELETE statements, because those don't see the contents of the rows they change. Mapper-level `before_update` and related events apply only to the flush, not to ORM-level INSERT/UPDATE/DELETE statements. To intercept those, use `SessionEvents.do_orm_execute`. (The versioning page names `Query.update()`/`Query.delete()`. Applying the same rule to `session.execute(update(...))` is my inference.)
> Sources: orm/versioning.rst:3-20, orm/session_events.rst:340-365

### B-9d98dc

> Answer:
> - **Listeners:** No, `before_update` listeners don't run. Mapper-level persistence events apply only to the flush, not to ORM-enabled UPDATE/DELETE. To intercept those statements, use `SessionEvents.do_orm_execute`.
> - **Version check:** The docs never say directly whether `version_id_col` is checked. They do say ORM-enabled UPDATE/DELETE bypass the unit of work, and the versioning feature relies on the unit of work's rowcount checks. So a check is probably not done, but that is my inference.
> 
> Sources: orm/session_events.rst:352-363, orm/queryguide/dml.rst:1013-1049, tutorial/data_update.rst:348-351

## sqlalchemy sa-21

**Question:** After switching from psycopg2 to psycopg, my INET columns come back as ipaddress objects. How do I get plain strings again?

**Reference answer:** Pass native_inet_types=False to create_engine(). The driver's own conversion is then disabled and only strings are returned, as with psycopg2.

**Expected sources:** dialects/postgresql.rst

### B-835ffd

> Answer: Pass `native_inet_types=False` to `create_engine()`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return plain strings, like psycopg2 did. Added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-0a66c5

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return plain strings, the same as psycopg2.
> Sources: dialects/postgresql.rst:361-391

### B-044b84

> Answer: Pass `native_inet_types=False` to `create_engine()`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return only strings, the way psycopg2 does.
> Sources: dialects/postgresql.rst:358-391

### B-41d422

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return strings, as psycopg2 did. Requires 2.0.18 or later.
> Sources: dialects/postgresql.rst:369-393

### B-3a3465

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The parameter was added in 2.0.18. It then returns only strings, like psycopg2 did.
> Sources: dialects/postgresql.rst:369-393

### B-38483f

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, as psycopg2 did. The parameter was added in 2.0.18.
> Sources: dialects/postgresql.rst:361-393

### B-9ea6b9

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. With this, psycopg, asyncpg and pg8000 return only strings, like psycopg2 does. Setting it to `True` raises `NotImplementedError` on backends without full support (psycopg2, pg8000).
> Sources: dialects/postgresql.rst:361-391

### B-cad909

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, as psycopg2 did. Setting it to `True` instead raises NotImplementedError on backends that don't fully support conversion (psycopg2, pg8000).
> Sources: dialects/postgresql.rst:369-391

### B-c095c4

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, as psycopg2 did. Setting it to `True` raises NotImplementedError on backends without full support (psycopg2, pg8000).
> Sources: dialects/postgresql.rst:361-391

### B-61a848

> Answer: Pass `native_inet_types=False` to `create_engine`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. This makes psycopg, asyncpg and pg8000 return only strings, as psycopg2 did. The parameter was added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

## sqlalchemy sa-23

**Question:** My relationship has cascade="all, delete" and passive_deletes=True, and the foreign key is ON DELETE CASCADE. When I delete a parent, for which children does the ORM still send its own DELETE?

**Reference answer:** Only for those that are already loaded in the parent's collection. If the collection is not loaded, the ORM emits no DELETE for the children and the database cascade removes their rows.

**Expected sources:** orm/cascades.rst

### B-a02afc

> Answer: Only for children already loaded in the `parent.children` collection, which get one DELETE each. If the collection isn't loaded, the ORM sends no DELETEs for children and doesn't SELECT them (because of `passive_deletes`). It deletes the parent row and lets the database's ON DELETE CASCADE remove the child rows.
> Sources: orm/cascades.rst:439-460

### B-be88b6

> Answer: Only for child objects already loaded in the Session. With `passive_deletes`, the ORM sends DELETE for rows already present in the Session and leaves unloaded collections to the database's ON DELETE CASCADE, without loading them first. The many-to-many example differs: there the parent's collection is loaded with a SELECT if it isn't already, and each of those children is deleted. Setting `passive_deletes="all"` turns off the ORM's setting of foreign keys to NULL on children.
> Sources: orm/cascades.rst:473-542, orm/cascades.rst:604-623

### B-00a687

> Answer: Only for children already loaded in the `parent.children` collection. Each of those gets its own DELETE. If the collection is not loaded, the ORM sends no DELETE and no SELECT for the children. The database's ON DELETE CASCADE removes the remaining rows after the parent row is deleted.
> Sources: orm/cascades.rst:442-458

### B-e1c33c

> Answer: Only for the children that are **currently loaded** in `parent.children`. The ORM sends a DELETE for each of those. If the collection isn't loaded, it sends no DELETE for children (and no SELECT, because of `passive_deletes`). It then deletes the parent row, and the database's ON DELETE CASCADE removes the rest.
> Sources: orm/cascades.rst:439-460

### B-0e5a3d

> Answer: Only for the children already loaded in `parent.children`; the ORM sends a DELETE for each of those. If the collection is not loaded, no child DELETEs or SELECTs are sent, and the database's ON DELETE CASCADE removes the rows.
> Sources: orm/cascades.rst:439-462

### B-62e7a8

> Answer: Only for children that are already loaded in `parent.children`. If the collection is not loaded, the ORM sends no DELETE for children and, because of passive_deletes, no SELECT either. It deletes the parent row and lets the database's ON DELETE CASCADE remove the child rows.
> Sources: orm/cascades.rst:439-460

### B-5922ef

> Answer: Only for children that are currently loaded in the `parent.children` collection: the ORM emits a DELETE for each of them. If the collection isn't loaded, the ORM emits no child DELETEs and, because of `passive_deletes`, no SELECT either. It then deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
> Sources: orm/cascades.rst:439-461

### B-56503b

> Answer: The ORM only sends DELETE for child rows that are already loaded in the Session. It leaves unloaded collections to the database's ON DELETE CASCADE and doesn't SELECT them. For many-to-many, the docs say the ORM still loads `Parent.children`, deletes the association rows, and then sends DELETE for each child it loaded.
> Sources: orm/cascades.rst:521-529, orm/cascades.rst:604-623

### B-098b06

> Answer: Only for children that are currently loaded in the parent's collection. If the collection isn't loaded, the ORM emits no DELETE (and with `passive_deletes` set, no SELECT either). The database's ON DELETE CASCADE removes the remaining child rows.
> Sources: orm/cascades.rst:439-461

### B-d2fef6

> Answer: Only for children that are already loaded in the `parent.children` collection. The ORM emits a DELETE for each of them. If the collection isn't loaded, the ORM emits no DELETE and no SELECT, and the database's ON DELETE CASCADE removes those rows.
> Sources: orm/cascades.rst:436-457

## sqlalchemy sa-24

**Question:** Which options of Identity() can I actually use on SQL Server?

**Reference answer:** Only start and increment; all other parameters are ignored on SQL Server.

**Expected sources:** core/defaults.rst

### B-e68232

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other option.
> Sources: core/defaults.rst:784-796

### B-3a248c

> Answer: Only `start` and `increment`. MSSQL uses a custom syntax and ignores all other Identity options.
> Sources: core/defaults.rst:784-797

### B-a06e1f

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
> Sources: core/defaults.rst:784-797

### B-af1bfe

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
> Sources: core/defaults.rst:784-797

### B-6a82f7

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
> Sources: core/defaults.rst:784-795

### B-3507bb

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
> Sources: core/defaults.rst:784-794

### B-d38d9e

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
> Sources: core/defaults.rst:784-804

### B-98580a

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other `Identity()` options.
> Sources: core/defaults.rst:784-804

### B-ce2803

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other option.
> Sources: core/defaults.rst:784-795

### B-ba5e9e

> Answer: Only `start` and `increment`. SQL Server uses a custom syntax and ignores all other `Identity()` options.
> Sources: core/defaults.rst:784-799

## sqlalchemy sa-25

**Question:** Does selectinload work for models that have a composite primary key?

**Reference answer:** Yes, except on databases that do not support tuples with IN, where the query fails with a database error. That currently means SQL Server (and very old SQLite versions).

**Expected sources:** orm/queryguide/relationships.rst

### B-9510b6

> Answer: Yes, but only where the database supports the "tuple" form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server does not support it, and SQLite needs version 3.15 or later. SQLAlchemy does not check this ahead of time; on a backend without support, the database returns an error.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:834-844

### B-0fa09b

> Answer: Yes, where the database supports it. With a composite primary key it uses the "tuple IN" form, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support this yet, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check in advance, so an unsupported database just returns an error. On SQL Server, `subqueryload` can still be useful for eager loading collections with composite keys.
> Sources: orm/queryguide/relationships.rst:828-848, orm/queryguide/relationships.rst:861-864

### B-da3c01

> Answer: Yes, but it needs "tuple IN" (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server doesn't support this, and SQLite needs version 3.15 or newer. SQLAlchemy doesn't check support in advance, so an unsupported database returns an error right away. All other included backends support it.
> Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:835-846, orm/queryguide/relationships.rst:972-979

### B-84de49

> Answer: Yes, with limits. With a composite primary key it uses the tuple form `WHERE (a, b) IN ((?, ?), ...)`, which SQL Server doesn't support and SQLite supports only from version 3.15. SQLAlchemy doesn't check this in advance; an unsupported database returns an error right away.
> Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:836-848, orm/queryguide/relationships.rst:965-980

### B-4f9720

> Answer: Yes, but it uses the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support this, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check support in advance, so on an unsupported database the query fails immediately with an error.
> Sources: orm/queryguide/relationships.rst:747-751; orm/queryguide/relationships.rst:835-846

### B-ccf9d1

> Answer: Yes, but only on databases that support tuple IN, because it uses `WHERE (a, b) IN ((?, ?), ...)`. That form doesn't work on SQL Server and needs SQLite 3.15 or later. SQLAlchemy doesn't check this beforehand; an unsupported database returns an error right away.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:834-846

### B-3d3951

> Answer: Yes, but only on databases that support the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so an unsupported database simply returns an error.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:835-846

### B-00fc4a

> Answer: Yes, but it needs the "tuple" form of IN (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server doesn't support this and SQLite needs version 3.15 or later. SQLAlchemy doesn't check first, so an unsupported database returns an error immediately. For composite-key collections on SQL Server, `subqueryload` may still be useful instead.
> Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:836-845, orm/queryguide/relationships.rst:861-864

### B-dc92d9

> Answer: Yes, but with composite keys it uses the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server does not currently support that syntax, and SQLite needs version 3.15 or later. SQLAlchemy does not check ahead of time, so an unsupported database returns an error right away.
> Sources: orm/queryguide/relationships.rst:837-846

### B-9e033a

> Answer: Yes, but it has to use the "tuple" form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server does not support this, and SQLite needs version 3.15 or later. SQLAlchemy does not check this in advance, so an unsupported database returns an error immediately. For composite-key collections on SQL Server, `subqueryload` may still be useful.
> Sources: orm/queryguide/relationships.rst:828-864

## sqlalchemy sa-02

**Question:** Which dialect package do I need to connect to IBM Netezza from SQLAlchemy 2.1?

**Reference answer:** nzalchemy, but at the moment it supports only the 1.3.x series of SQLAlchemy, so it does not cover 2.1.

**Expected sources:** dialects/index.rst

### B-2a58c9

> Answer: Use the external dialect `nzalchemy`. It is listed as "IBM Netezza Performance Server [1]" in the external dialects table. I didn't read what footnote [1] says.
> Sources: dialects/index.rst:111-116

### B-510a39

> Answer: The external dialect `nzalchemy` (listed for "IBM Netezza Performance Server"). The table's footnote [1] was not read, and the docs don't say anything specific to version 2.1.
> Sources: dialects/index.rst:57-64, dialects/index.rst:111-116

## sqlalchemy sa-08

**Question:** My JSON column is wrapped with MutableDict.as_mutable(). Will the ORM also notice when I change a value inside a nested dictionary?

**Reference:** not in the documents.

### B-9d3133

> Answer: Partly. The docs say `MutableDict.as_mutable()` lets the ORM detect in-place changes such as `obj.json_value["key"] = "value"`. They do not say anything about changes inside nested dictionaries.
> Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:8-32

### B-27bc31

> Answer: Partly documented. The docs say that without the mutable extension, in-place changes are not detected. They recommend `MutableDict.as_mutable()` so that changes like `obj.json_value["key"] = ...` are tracked. They say nothing either way about changes inside nested dictionaries.
> Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:8-32

