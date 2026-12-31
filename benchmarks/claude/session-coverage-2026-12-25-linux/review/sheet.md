# Blind review

## sqlalchemy sa-03

**Question:** One of my columns has a server_default, but for a particular object I want NULL stored. Setting the attribute to None still gives me the default, so what should I assign instead?

**Reference answer:** The null() construct from sqlalchemy, for example data=null(). It goes into the INSERT directly and bypasses client-side and server-side defaults, whereas None is treated as if the attribute had never been set.

**Expected sources:** orm/persistence_techniques.rst

### B-f24026

> Answer: Assign the SQL `null()` construct, e.g. `MyObject(id=1, data=null())` after `from sqlalchemy import null`. It always puts SQL NULL into the INSERT and skips client-side and server-side defaults. Plain `None` counts as "not assigned", so the default is used. If you want `None` itself to mean NULL, declare the type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-221

### B-2bbde7

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`; `obj.data = null()`). The ORM then puts NULL directly in the INSERT and skips both client-side and server-side defaults. Another option is to declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`. The ORM then sends a Python `None` as NULL instead of leaving the column out.
> Sources: orm/persistence_techniques.rst:150-228

### B-6be659

> Answer: Assign the SQL `null()` construct, for example `MyObject(id=1, data=null())` with `from sqlalchemy import null`. It always puts SQL NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL, declare the type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-230

### B-68c273

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`), for example `MyObject(data=null())`. The ORM puts NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL for every object, give the column's type `.evaluates_none()` instead.
> Sources: orm/persistence_techniques.rst:178-221

### B-3d4dc5

> Answer: Assign the `null()` SQL construct, for example `MyObject(id=1, data=null())` after `from sqlalchemy import null`. The ORM puts it straight into the INSERT and skips all client-side and server-side defaults, so NULL is stored. To make plain `None` store NULL every time, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:162-221

### B-68fe6f

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`; e.g. `MyObject(id=1, data=null())`). The ORM puts it straight into the INSERT, skipping client and server defaults, so NULL is stored. To make plain `None` store NULL on every object, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:160-225

### B-b52779

> Answer: Assign the `null()` SQL construct, e.g. `obj.data = null()`. It always puts SQL NULL directly into the INSERT. Alternatively, declare the column type with `.evaluates_none()` (e.g. `String(50).evaluates_none()`). The ORM then passes `None` through as NULL instead of leaving the column out and letting the default apply.
> Sources: orm/persistence_techniques.rst:179-231

### B-993116

> Answer: Assign the `null()` SQL construct (`from sqlalchemy import null`; `obj.data = null()`). The ORM puts SQL NULL straight into the INSERT and skips client- and server-side defaults. The other option is to declare the column type with `.evaluates_none()` (for example `String(50).evaluates_none()`). The ORM then passes plain `None` through as NULL.
> Sources: orm/persistence_techniques.rst:150-230

### B-992932

> Answer: Assign the SQL `null()` construct (`from sqlalchemy import null`; `obj.data = null()`). It always puts SQL NULL into the INSERT and skips both client-side and server-side defaults. To make a plain `None` store NULL instead, declare the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-230

### B-2c9ca7

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`, e.g. `MyObject(data=null())`). The ORM writes NULL directly into the INSERT and skips both client-side and server-side defaults. If you want a plain `None` to always mean NULL, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:140-226

## sqlalchemy sa-05

**Question:** If an UPDATE sets a column to the value it already had, does that row still count in result.rowcount?

**Reference answer:** Yes. rowcount is the number of rows matched by the WHERE clause, no matter whether they were actually modified.

**Expected sources:** tutorial/data_update.rst

### B-27d78c

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. If the DBAPI can't determine it, the value is -1.
> Sources: tutorial/data_update.rst:323-334

### B-20cce2

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. It may be unavailable when the statement uses RETURNING or executemany, depending on the driver; in that case it is -1.
> Sources: tutorial/data_update.rst:323-334

### B-4bed9e

> Answer: Yes. rowcount is the number of rows **matched** by the WHERE clause, whether or not a row was actually changed. Caveats: rowcount may not be available for an UPDATE with RETURNING or an executemany execution (it depends on the DBAPI). When the DBAPI cannot determine it, the value is -1. Some third-party drivers do not support it at all (check `supports_sane_rowcount`).
> Sources: tutorial/data_update.rst:288-297, tutorial/data_update.rst:325-351

### B-474150

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Some exceptions apply: with RETURNING or executemany it may not be available (this depends on the DBAPI), it is `-1` when the DBAPI can't tell, and some third-party drivers don't support it at all (see `supports_sane_rowcount`).
> Sources: tutorial/data_update.rst:322-346

### B-0334df

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not the row actually changed. Caveats: it may not be available when the statement uses RETURNING or runs as executemany, it is -1 when the DBAPI can't determine it, and some third-party drivers don't support it.
> Sources: tutorial/data_update.rst:322-346

### B-ab37d2

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. There are caveats: rowcount may not be available with RETURNING or executemany (this depends on the DBAPI), and it is -1 when the DBAPI can't determine it.
> Sources: tutorial/data_update.rst:325-335

### B-ecd7c8

> Answer: Yes. `rowcount` is the number of rows matched by the WHERE clause, whether or not the row was actually changed. Caveats: it may not be available for UPDATE/DELETE with RETURNING or for executemany runs (this depends on the DBAPI). It is `-1` when the DBAPI can't determine it.
> Sources: tutorial/data_update.rst:325-351

### B-1815f3

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. The value may not be available for UPDATE with RETURNING or for executemany; it is -1 when the DBAPI does not determine it; and some third-party drivers do not support it at all (check `supports_sane_rowcount`).
> Sources: tutorial/data_update.rst:323-346

### B-a3fcf2

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available with RETURNING or executemany (this depends on the driver), and it is -1 when the driver can't determine it.
> Sources: tutorial/data_update.rst:288-334

### B-378a9a

> Answer: Yes. rowcount is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Two caveats: it may not be available for UPDATEs that use RETURNING or executemany (this depends on the DBAPI), and it is -1 when the DBAPI can't determine it.
> Sources: tutorial/data_update.rst:325-334

## sqlalchemy sa-06

**Question:** I turned on INFO logging for SQLAlchemy while the app was already running, but an open Session still doesn't print its SQL. When does the change take effect?

**Reference answer:** When the next connection is taken from the pool, because the level is only checked at that point. For a Session that is after its current transaction has ended and another has begun.

**Expected sources:** core/engines.rst

### B-28811b

> Answer: The Engine only checks the log level when it gets a new connection from the pool. An open Session keeps using its current connection until the current transaction ends. Its SQL is logged once a new transaction begins with a new connection.
> Sources: core/engines.rst:544-556

### B-56b1e5

> Answer: The Engine checks the logging level only when a new connection is taken from the pool. An active Connection, or a Session that is in a transaction, won't log SQL under the new setting until it gets a new connection. For a Session, that happens after the current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-05a187

> Answer: The Engine checks the log level only when a new connection is taken from the pool. A Session already inside a transaction keeps its current connection, so it starts logging under the new setting only after that transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-2c0623

> Answer: The Engine checks the log level only when it gets a new connection from the pool. An active Connection, or a Session in the middle of a transaction, won't log SQL until a new connection is procured. For a Session, that means after the current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-4e1432

> Answer: The Engine checks the log level only when a new connection is taken from the pool. A Session that is in a transaction will not log SQL under the new setting until that transaction ends and a new one begins with a new connection. The same applies to any active Connection.
> Sources: core/engines.rst:540-556

### B-2f4891

> Answer: The Engine checks the log level only when it gets a new connection from the pool. A Session that is in a transaction therefore starts logging under the new setting only after its current transaction ends and a new one begins with a new connection.
> Sources: core/engines.rst:544-556

### B-5f369b

> Answer: The Engine only checks the log level when a new connection is taken from the pool. An active Session therefore won't log SQL until its current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-23faab

> Answer: The Engine checks the logging level only when it gets a new connection from the pool. A Connection that is already active, or a Session that is in a transaction, won't log under the new setting until it gets a new connection. For a Session, that happens after the current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-424c07

> Answer: The Engine checks the log level only when it gets a new connection from the pool. A Session that is in a transaction therefore won't log SQL until that transaction ends and a new one begins with a new connection.
> Sources: core/engines.rst:544-556

### B-43feb9

> Answer: The Engine checks the log level only when it takes a new connection from the pool. A Session that is in a transaction therefore won't log SQL until that transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

## sqlalchemy sa-09

**Question:** My mapped dataclass fills a column through default_factory, but rows I add with a plain insert() statement don't get that value. What should I use instead?

**Reference answer:** insert_default. default_factory only runs when an object is constructed, so a plain insert() never uses it, while insert_default applies to every INSERT statement.

**Expected sources:** faq/ormconfiguration.rst

### B-2c05d6

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it applies to unit-of-work inserts (Session.add plus flush/commit) and not to a plain `insert()`. `insert_default` applies to every INSERT however it is run. (`insert_default` works with dataclasses only if no `default` is set.)
> Sources: faq/ormconfiguration.rst:431-474

### B-adf835

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is for dataclasses only and runs only when the object is constructed, so it works with Session.add()/flush/commit but not with a plain `insert()`. insert_default applies to every INSERT, however it is run. With dataclasses, insert_default can be used only when no `default` is set.
> Sources: faq/ormconfiguration.rst:431-474

### B-6f2ae2

> Answer: Use `mapped_column(insert_default=...)` instead. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It therefore works for unit-of-work inserts (`Session.add()` with flush/commit) but not for a plain `insert()`. `insert_default` applies to INSERT statements however they are run.
> Sources: faq/ormconfiguration.rst:431-445

### B-80813a

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It does not apply to a plain `insert()`, only to unit-of-work inserts (`Session.add` plus flush/commit). `insert_default` applies to INSERT statements no matter how they are run.
> Sources: faq/ormconfiguration.rst:431-445

### B-3b53b1

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so a plain `insert()` doesn't use it; it only helps with `Session.add()` plus flush or commit. `insert_default` applies to every INSERT, however it is run.
> Sources: faq/ormconfiguration.rst:431-442

### B-b55942

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter. It runs only when the object is constructed, so it only works for unit-of-work inserts (Session.add plus flush/commit), not for a plain `insert()`. `insert_default` applies to INSERT statements however they are run.
> Sources: faq/ormconfiguration.rst:431-474

### B-4ef114

> Answer: Use `mapped_column(insert_default=...)` instead. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. So it applies to unit-of-work inserts (`Session.add` plus flush/commit), not to a plain `insert()`. `insert_default` applies to every INSERT, however it is run. It can't be combined with `default`.
> Sources: faq/ormconfiguration.rst:431-474

### B-8ce36c

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is for dataclasses only and runs only when the object is constructed, so a plain `insert()` never uses it. `insert_default` applies to every INSERT, however it is run. Note that the dataclass `default` cannot be used together with `insert_default`.
> Sources: faq/ormconfiguration.rst:431-442, faq/ormconfiguration.rst:412-418

### B-134ab1

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` works only for dataclasses and only runs when the object is constructed, that is, for objects saved through `Session.add()` and flush or commit. It doesn't apply to a plain `insert()` statement.
> Sources: faq/ormconfiguration.rst:431-442

### B-6a30c9

> Answer: Use `mapped_column.insert_default` instead. `default_factory` only applies when the dataclass object is constructed, so it works only with unit-of-work inserts (`Session.add` plus flush/commit). It has no effect on a plain `insert()` statement. `insert_default` applies to INSERT statements however they are run.
> Sources: faq/ormconfiguration.rst:431-442, faq/ormconfiguration.rst:447-474

## sqlalchemy sa-11

**Question:** What happens to the association object in between when I set a scalar association proxy to None?

**Reference answer:** It stays in place, unless the proxy was created with cascade_scalar_deletes=True; then it is removed as well.

**Expected sources:** orm/extensions/associationproxy.rst

### B-412f82

> Answer: By default, the association object (`a.ab`) stays in place. It is removed only if the proxy has `cascade_scalar_deletes=True`. Collection-based proxies behave differently: they always remove the association object.
> Sources: orm/extensions/associationproxy.rst:663-682

### B-596251

> Answer: The association object stays in place, unless `AssociationProxy.cascade_scalar_deletes=True` is set; then setting the proxy to None removes it too (`a.ab` becomes None). Collection-based proxies behave differently: they always remove the association object.
> Sources: orm/extensions/associationproxy.rst:669-678

### B-620398

> Answer: By default the association object (e.g. `a.ab`) stays in place. It is removed only if the proxy was created with `cascade_scalar_deletes=True`; then `a.b = None` also sets `a.ab` to None. Collection-based proxies behave differently: they always remove the association object in between.
> Sources: orm/extensions/associationproxy.rst:623-682

### B-3c4214

> Answer: By default (`cascade_scalar_deletes` not set), the association object, e.g. `a.ab`, stays in place. With `cascade_scalar_deletes=True`, setting the proxy to None removes the association object too, and `a.ab` becomes None. Collection-based proxies are different: they always remove the in-between object.
> Sources: orm/extensions/associationproxy.rst:623-682

### B-8b4653

> Answer: By default (`cascade_scalar_deletes` not set), the association object (such as `a.ab`) stays in place. With `AssociationProxy.cascade_scalar_deletes=True`, setting the proxy to None also removes it (`a.ab` becomes None). Collection-based proxies behave differently: their association object is always removed, and whether the row is deleted depends on the relationship cascade.
> Sources: orm/extensions/associationproxy.rst:669-678

### B-078f9c

> Answer: By default the association object (e.g. `a.ab`) stays where it is. It is removed only if the proxy was created with `cascade_scalar_deletes=True`. Collection-based proxies behave differently: they always remove the association object, and whether the row is deleted depends on the relationship's cascade setting.
> Sources: orm/extensions/associationproxy.rst:639-682

### B-5f0512

> Answer: By default the association object (e.g. `a.ab`) stays in place. It is removed (`a.ab` becomes None) only if the proxy is created with `cascade_scalar_deletes=True`. Collection-based proxies are different: there the association object is always removed.
> Sources: orm/extensions/associationproxy.rst:623-682

### B-fcdbc0

> Answer: By default the association object stays in place (e.g. `a.ab` remains). It is removed only if `AssociationProxy.cascade_scalar_deletes=True` is set. Collection-based proxies behave differently: they always remove the association object, and the relationship cascade decides whether the row is deleted.
> Sources: orm/extensions/associationproxy.rst:669-680

### B-99d2f1

> Answer: By default the association object stays in place (e.g. `a.ab` remains). It is removed only when `AssociationProxy.cascade_scalar_deletes` is set; then `a.b = None` also makes `a.ab` None. Proxies to collections behave differently: there the association object is always removed.
> Sources: orm/extensions/associationproxy.rst:669-678

### B-35083c

> Answer: By default the association object stays in place, so after `a.b = None`, `a.ab` still exists. It is removed only if `AssociationProxy.cascade_scalar_deletes` is set; then `a.ab` becomes None. Collection-based proxies behave differently: they always remove the association object, and whether its row is deleted depends on the relationship's cascade setting.
> Sources: orm/extensions/associationproxy.rst:669-680

## sqlalchemy sa-12

**Question:** We still pass future=True to create_engine from our 1.4 days. Is that a problem in 2.x, or can it stay?

**Reference answer:** It can stay. The parameter is kept for backwards compatibility, but if it is given at all, its value has to be True.

**Expected sources:** core/future.rst

### B-340c8e

> Answer: It can stay. In 2.0 the `future` parameter on `create_engine` (and `Session`) is kept for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-e921f9

> Answer: It can stay. In 2.x the `future` parameter of create_engine and Session is still accepted for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-dda324

> Answer: It can stay. In 2.0 the `future` parameter of `create_engine()` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-28dcaa

> Answer: It can stay. In 2.0 the `future` parameter of `create_engine` (and `Session`) is kept for backward compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-8933a3

> Answer: It can stay. In 2.x the `future` parameter of `create_engine()` and `Session` is still accepted for backwards compatibility. If you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-98552e

> Answer: It can stay. In 2.0 the `future` parameter on `create_engine` and `Session` is still accepted for backward compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-28eac9

> Answer: It can stay. In 2.x the `future` parameter on `create_engine` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-3b3f15

> Answer: It can stay. In 2.0 the `future` parameter of `create_engine` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-4a95aa

> Answer: It can stay. In 2.0 the `future` parameter on `create_engine` and `Session` is still accepted for backward compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-383aa7

> Answer: It can stay. In 2.0, the `future` parameter on `create_engine()` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

## sqlalchemy sa-14

**Question:** Which kind of bulk INSERT, UPDATE or DELETE through Session.execute() can't give me rows back with returning()?

**Reference answer:** Bulk UPDATE by primary key, that is update() executed with a list of dictionaries that contain the primary keys. All the other forms support RETURNING.

**Expected sources:** orm/queryguide/dml.rst

### B-9ba1d5

> Answer: The "bulk UPDATE by primary key", i.e. an `update()` passed to `Session.execute()` with a list of parameter dictionaries. It runs through DBAPI executemany, which normally can't return result rows.
> Sources: orm/queryguide/dml.rst:808-811

### B-510f91

> Answer: The "bulk UPDATE by primary key" mode, meaning `update(Model)` passed to `Session.execute()` with a list of parameter dictionaries. It runs as executemany, which usually can't return rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:776-811

### B-dcc729

> Answer: "Bulk UPDATE by primary key", i.e. an `update()` run with a list of parameter dictionaries. That list makes the driver use executemany, which usually doesn't return rows. ORM UPDATE and DELETE with custom WHERE criteria do support `returning()`, and bulk INSERT supports RETURNING too.
> Sources: orm/queryguide/dml.rst:802-811, orm/queryguide/dml.rst:1156-1185

### B-efe502

> Answer: "Bulk UPDATE by primary key", meaning `update(Model)` passed to Session.execute() with a list of parameter dictionaries. It runs through DBAPI executemany, which usually can't return rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:808-811

### B-09a0ee

> Answer: "Bulk UPDATE by primary key" can't return rows: you pass `update(Model)` with a list of parameter dictionaries that each include the primary key. It runs through DBAPI executemany, which usually doesn't support result rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:776-811

### B-37ed37

> Answer: "Bulk UPDATE by primary key" mode, which means passing `update(Model)` with a list of parameter dictionaries that each contain a full primary key. It uses DBAPI executemany, which normally doesn't return result rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:776-811

### B-4e3933

> Answer: The "bulk UPDATE by primary key" mode, where you pass a list of parameter dictionaries. It runs as a DBAPI executemany, which normally doesn't return result rows.
> Sources: orm/queryguide/dml.rst:808-811

### B-b46f0f

> Answer: "Bulk UPDATE by primary key", meaning an `update()` run with a list of parameter dictionaries. It uses DBAPI executemany, which usually doesn't return result rows. The older legacy bulk methods, such as `bulk_insert_mappings`, also don't support RETURNING.
> Sources: orm/queryguide/dml.rst:808-811; orm/queryguide/dml.rst:585-593

### B-f9e314

> Answer: "Bulk UPDATE by primary key", i.e. an `update()` passed to `Session.execute()` together with a list of parameter dictionaries. It uses DBAPI executemany, which usually does not return result rows, so RETURNING is not available.
> Sources: orm/queryguide/dml.rst:798-822

### B-0ae98b

> Answer: "Bulk UPDATE by primary key", meaning `update(Model)` passed with a list of parameter dictionaries. It runs through DBAPI executemany, which usually cannot return rows, so RETURNING is not available. Bulk INSERT and UPDATE/DELETE with custom WHERE criteria do support `returning()`.
> Sources: orm/queryguide/dml.rst:776-811, orm/queryguide/dml.rst:1158-1189

## sqlalchemy sa-15

**Question:** What column type do I get on PostgreSQL when I annotate an attribute as Mapped[Literal['new', 'done']]?

**Reference answer:** VARCHAR, not a native enum type, because native_enum defaults to False for typing.Literal. For a native type you have to supply an explicit sqlalchemy.Enum with a name.

**Expected sources:** orm/declarative_tables.rst

### B-7dc5ee

> Answer: A non-native `Enum`, stored as `VARCHAR`. With `typing.Literal`, `native_enum` defaults to False and no name is generated. To get a PostgreSQL `CREATE TYPE`, declare an explicit `Enum(..., name="...")` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1536-1600

### B-aba24b

> Answer: A `VARCHAR`, which is a non-native Enum. When the Enum comes from a `typing.Literal`, `native_enum` defaults to `False`, so no name is generated and no `CREATE TYPE` is used. To get a PostgreSQL `CREATE TYPE` enum you have to give an explicit `Enum(..., name="...")`, either in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1580

### B-88b3a5

> Answer: `VARCHAR`. An `Enum` built from a `typing.Literal` defaults to `native_enum=False`, so no type name is generated and no `CREATE TYPE` is used. For a native PostgreSQL enum, give an explicit `sqlalchemy.Enum(..., name="...")` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1598

### B-c6bb73

> Answer: A `typing.Literal` maps to SQLAlchemy `Enum`, but with `native_enum=False` by default. No type name is generated, so on PostgreSQL you get a `VARCHAR` column, not `CREATE TYPE`. To get a native PostgreSQL enum, give an explicit `Enum(..., name="...")` in `type_annotation_map` or `mapped_column`. The Literal must contain only strings, otherwise an error is raised.
> Sources: orm/declarative_tables.rst:1534-1598, orm/declarative_tables.rst:1503-1510

### B-4c1c3e

> Answer: An SQLAlchemy `Enum` type. A `typing.Literal` made of strings links to `Enum` automatically. However, using a Literal with a PostgreSQL `CREATE TYPE` requires an explicit `sqlalchemy.Enum("new", "done", name=...)`, either in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1415-1421, orm/declarative_tables.rst:1464-1490, orm/declarative_tables.rst:1559-1598

### B-4163b9

> Answer: It is mapped to `Enum`, but for a `typing.Literal` `native_enum` defaults to False. No type name is generated and `VARCHAR` is used, not `CREATE TYPE`. To get a native PostgreSQL enum type, give an explicit `Enum(..., name=...)` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1580

### B-fdbc47

> Answer: You get a SQLAlchemy `Enum` with `native_enum=False`. No name is generated and the column is created as `VARCHAR`, not a PostgreSQL `CREATE TYPE` enum. To get a native PostgreSQL enum, give an explicit `Enum(..., name=...)`, either in the type_annotation_map or in mapped_column().
> Sources: orm/declarative_tables.rst:1407-1421, orm/declarative_tables.rst:1534-1598

### B-d2547c

> Answer: A non-native `Enum`, which means VARCHAR. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `sqlalchemy.Enum(..., name=...)` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1598

### B-4849d9

> Answer: A `typing.Literal` maps to `Enum` with `native_enum=False` by default. No type name is generated, so on PostgreSQL you get `VARCHAR`, not `CREATE TYPE`. To get a native PostgreSQL enum, give an explicit `sqlalchemy.Enum(..., name="...")`, either in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1598, orm/declarative_tables.rst:1415-1425

### B-053554

> Answer: A non-native `Enum`, stored as `VARCHAR`. For `typing.Literal`, `native_enum` defaults to False and no name is generated. To get a PostgreSQL `CREATE TYPE` enum, you must give an explicit `sqlalchemy.Enum(..., name=...)`, either in `type_annotation_map` or in the mapping.
> Sources: orm/declarative_tables.rst:1415-1425, orm/declarative_tables.rst:1534-1574

## sqlalchemy sa-16

**Question:** In our tests the Session is bound to a connection whose outer transaction gets rolled back at the end. How do I set up the Session so that the tested code can call commit() and rollback() without touching that outer transaction?

**Reference answer:** Pass join_transaction_mode="create_savepoint" together with bind=connection. The Session then works with SAVEPOINTs for its own commit and rollback and leaves the external transaction as it was.

**Expected sources:** orm/session_transaction.rst

### B-52306b

> Answer: Open a Connection and begin the outer transaction on it. Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so the outer transaction is left as it was. At teardown, call `session.close()` and then roll back the outer transaction, which undoes everything, including the commits.
> Sources: orm/session_transaction.rst:636-707

### B-48e970

> Answer: Bind the Session to the test connection and set `join_transaction_mode="create_savepoint"`, as in `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The tested code's `commit()` and `rollback()` then work on SAVEPOINTs. At teardown, roll back the outer transaction to undo everything.
> Sources: orm/session_transaction.rst:636-699

### B-b98165

> Answer: Bind the Session to the connection with `join_transaction_mode="create_savepoint"`, for example `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The tested code can then call `commit()` and `rollback()`. In teardown, close the session and roll back the outer transaction with `self.trans.rollback()`, which undoes everything, including commits.
> Sources: orm/session_transaction.rst:636-707

### B-c8ca5f

> Answer: 
> 1. Open a Connection and begin a transaction on it (`self.trans = self.connection.begin()`).
> 2. Create the Session with `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so the tested code can call `commit()` and `rollback()` and the outer transaction stays as it was.
> 3. At teardown, call `session.close()` and then `self.trans.rollback()`. This reverts everything, including commits.
> 
> Since 2.0, no event handlers are needed to reset the nested transaction.
> Sources: orm/session_transaction.rst:636-707

### B-c6af9c

> Answer:
> 1. Open a connection and begin the outer transaction with `connection.begin()`.
> 2. Create the Session as `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, and the outer transaction stays as it was.
> 3. At teardown, roll back the outer transaction.
> 
> Since 2.0, no event handlers are needed to reset the nested transaction.
> Sources: orm/session_transaction.rst:636-699

### B-9c6032

> Answer: Open a Connection, begin a non-ORM transaction on it, and bind the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK and leaves the outer transaction as it found it. At teardown, close the Session, roll back the outer transaction and close the connection. Since 2.0, no event handlers are needed to reset the nested transaction.
> Sources: orm/session_transaction.rst:636-691

### B-ebb31f

> Answer: Open a connection, call `connection.begin()`, then create `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN, COMMIT and ROLLBACK, and leaves the outer transaction as it was. At teardown, close the session, roll back the outer transaction and close the connection.
> Sources: orm/session_transaction.rst:636-713

### B-5fd55e

> Answer: Open a connection and call `connection.begin()` to start the outer transaction. Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its own BEGIN/COMMIT/ROLLBACK and leaves the outer transaction as it was. At teardown, close the Session and roll back the outer transaction, which also undoes anything the test committed.
> Sources: orm/session_transaction.rst:636-707

### B-740a61

> Answer: Bind the Session to the connection and pass `join_transaction_mode="create_savepoint"`, e.g. `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK and leaves the outer transaction as it was. In tearDown, close the session, roll back the outer transaction, and close the connection.
> Sources: orm/session_transaction.rst:636-713

### B-6146f1

> Answer: Open a Connection, start the outer transaction with `connection.begin()`, and create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK and leaves the outer transaction as it was, so you can roll it back at the end. Since 2.0 no event handlers are needed to reset the nested transaction.
> Sources: orm/session_transaction.rst:636-691

## sqlalchemy sa-18

**Question:** I added ?mode=ro to the file URL of my SQLite database, but the option seems to be ignored. What is missing?

**Reference answer:** uri=true has to be in the URL as well, for example sqlite:///file:mydb?mode=ro&uri=true. Without it the name is treated as an ordinary filename and options such as mode have no effect.

**Expected sources:** errors.rst

### B-ea9f28

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. Without it, the database name is treated as an ordinary filename and the extra arguments do nothing. Arguments meant for the `sqlite3` driver itself can also go in `connect_args`.
> Sources: errors.rst:310-331

### B-b4ff98

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite only reads URI filename options like `mode` when URI filenames are enabled. Without `uri=true`, SQLAlchemy doesn't add unrecognised arguments to the URI filename.
> Sources: errors.rst:310-331

### B-8f7682

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI-filename options only when URI filenames are enabled. Without `uri=true`, query arguments the driver doesn't recognize are not added to the SQLite URI filename, and SQLAlchemy warns about them.
> Sources: errors.rst:310-331

### B-b78c56

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads options in the filename only when URI filenames are enabled. Without `uri=true`, query arguments the driver doesn't recognize are ignored and a warning is issued.
> Sources: errors.rst:307-332

### B-764e3e

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads such options only when URI filenames are enabled. SQLAlchemy appends query arguments the driver doesn't recognize to the SQLite URI filename only when `uri=true` is set.
> Sources: errors.rst:310-331

### B-4e2096

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. Without it the database name is treated as an ordinary filename and the query arguments have no effect. Arguments meant for the sqlite3 driver itself can also go through `connect_args`.
> Sources: errors.rst:307-338

### B-c0f2e6

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. Without it, the database name is treated as an ordinary filename and the extra query arguments have no effect. Options meant for the sqlite3 driver itself can be passed with `connect_args` instead.
> Sources: errors.rst:307-338

### B-5ddcb0

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. Without it the database name is treated as an ordinary filename and the other query arguments have no effect. Options meant for the `sqlite3` driver itself can instead go in `connect_args`.
> Sources: errors.rst:307-336

### B-3acdf6

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads options in a URI filename only when URI filenames are enabled. SQLAlchemy appends query arguments that the driver doesn't recognize to the SQLite URI filename only when `uri=true` is present.
> Sources: errors.rst:310-331

### B-20d36c

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads these options only when URI filenames are enabled. Without `uri=true`, query arguments the driver doesn't recognise are not added to the SQLite URI filename.
> Sources: errors.rst:310-331

## sqlalchemy sa-19

**Question:** We run several asyncio event loops in separate threads. Can they all share a single AsyncEngine?

**Reference answer:** Not with the default pool. To share it anyway, create it with poolclass=NullPool, so that no connection is used more than once.

**Expected sources:** orm/extensions/asyncio.rst

### B-7e44be

> Answer: Not with the default pool. Don't share one AsyncEngine across different event loops. If you move an engine to another loop, call `AsyncEngine.dispose()` before using it there; otherwise you may get a "Future attached to a different loop" RuntimeError. If it really must be shared, turn pooling off with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-5b3fa0

> Answer: Not with the default pool: the loops should not share one AsyncEngine. If you move an engine to another loop, call `AsyncEngine.dispose()` before using it there, or you may get "got Future attached to a different loop". If the engine really must be shared across loops, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-84a65c

> Answer: Not with the default pool. Call `AsyncEngine.dispose()` before reusing an engine on a different loop, otherwise you can get "Future attached to a different loop" errors. If one engine really must be shared across loops, configure it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-540f15

> Answer: Not with the default pool. If an AsyncEngine moves from one loop to another, call `AsyncEngine.dispose()` before using it on the new loop; otherwise you may get a "Future attached to a different loop" `RuntimeError`. If several loops really must share one engine, turn pooling off with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-eaea1c

> Answer: Not with the default pool. To move an engine to another event loop, call `AsyncEngine.dispose()` before reusing it there; otherwise you may get a "Future attached to a different loop" RuntimeError. If one engine has to be shared between loops, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-ca15d8

> Answer: Not with the default pool. An AsyncEngine should not be shared across event loops. If you move it to another loop, call `AsyncEngine.dispose()` before reusing it; otherwise you may get a "got Future attached to a different loop" RuntimeError. If the engine must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-fb1ed0

> Answer: Not with the default pool. If an AsyncEngine moves to another event loop, call `AsyncEngine.dispose()` before using it there. Otherwise you may get a RuntimeError ("…attached to a different loop"). If one engine really must be shared between loops, turn off pooling with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-7a6f3a

> Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If an engine moves to another loop, call `AsyncEngine.dispose()` before reusing it, or you may get a `RuntimeError` saying a "Future [is] attached to a different loop". If it really must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-f0eb06

> Answer: Not with the default pool. Different event loops shouldn't share an AsyncEngine. If the engine moves to another loop, call `AsyncEngine.dispose()` before reusing it, or you may get "Future attached to a different loop" errors. If several loops must share one engine, turn pooling off with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-1beaaa

> Answer: Not with the default pool. Call `AsyncEngine.dispose()` before reusing an engine on a different loop; otherwise you may get a "Future attached to a different loop" RuntimeError. If one engine really must be shared across loops, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

## sqlalchemy sa-20

**Question:** If I update rows with session.execute(update(User).where(...)) instead of changing loaded objects, is my version_id_col still checked, and do my before_update listeners run?

**Reference answer:** Neither happens. The version counter is only checked when the Session flushes individual objects, and mapper events such as before_update also run only during a flush.

**Expected sources:** orm/versioning.rst, orm/session_events.rst

### B-dd4995

> Answer: No to both. The version counter applies only to the `Session.flush()` process. It doesn't take effect for multirow UPDATE/DELETE statements, because those don't see the contents of the rows they change. Mapper-level `before_update` and related events apply only to the flush, not to ORM-level INSERT/UPDATE/DELETE statements. To intercept those, use `SessionEvents.do_orm_execute`. (The versioning page names `Query.update()`/`Query.delete()`. Applying the same rule to `session.execute(update(...))` is my inference.)
> Sources: orm/versioning.rst:3-20, orm/session_events.rst:340-365

### B-a778ee

> Answer: No to both. ORM-enabled UPDATE bypasses the unit of work and sends a single UPDATE statement. The versioning feature only applies to `Session.flush()` and does not apply to multi-row UPDATEs, which cannot see the in-memory row contents. The versioning page names `Query.update()`; that this also covers `session.execute(update(...))` is my inference from the unit-of-work note. To hook into ORM-enabled UPDATE/DELETE, the documents say to use `SessionEvents.do_orm_execute`. That `before_update` does not fire is my inference: it is a unit-of-work flush event.
> Sources: orm/queryguide/dml.rst:1005-1050, orm/versioning.rst:12-21

### B-3b8bcc

> Answer:
> - **Listeners:** No, `before_update` listeners don't run. Mapper-level persistence events apply only to the flush, not to ORM-enabled UPDATE/DELETE. To intercept those statements, use `SessionEvents.do_orm_execute`.
> - **Version check:** The docs never say directly whether `version_id_col` is checked. They do say ORM-enabled UPDATE/DELETE bypass the unit of work, and the versioning feature relies on the unit of work's rowcount checks. So a check is probably not done, but that is my inference.
> 
> Sources: orm/session_events.rst:352-363, orm/queryguide/dml.rst:1013-1049, tutorial/data_update.rst:348-351

### B-378de0

> Answer: The documents only partly answer this. ORM-enabled UPDATE and DELETE skip the unit-of-work automation and emit a single statement. To catch these operations with event handlers, the documents say to use `SessionEvents.do_orm_execute`. My inference, not stated in the documents: `before_update` mapper events don't run for these statements. The documents don't say whether `version_id_col` is checked.
> Sources: orm/queryguide/dml.rst:1016-1049

### B-15666b

> Answer: Neither. The version counter only works in the `Session.flush()` process. It doesn't apply to multirow UPDATE/DELETE statements, which can't see the in-memory rows. Mapper events like `before_update` also only run during flush, not for ORM-enabled UPDATE/DELETE statements. To intercept those, use `SessionEvents.do_orm_execute`.
> Sources: orm/versioning.rst:14-20, orm/session_events.rst:350-363, orm/queryguide/dml.rst:1048-1049

### B-5d712a

> Answer: No to both. The version counter works only in the `Session.flush` process because it compares the in-memory row; the documents say it does not apply to a multirow UPDATE/DELETE. Mapper-level events such as `before_update` apply only to flush and not to ORM-level INSERT/UPDATE/DELETE statements. To intercept those, use `SessionEvents.do_orm_execute`. (The versioning page names `Query.update()`; applying it to `session.execute(update(...))` is my inference from the events note, which covers ORM-level DML in general.)
> Sources: orm/versioning.rst:12-20, orm/session_events.rst:350-363

### B-42916c

> Answer: Neither applies. Versioning works only during `Session.flush()`, because it compares against the in-memory object, and does not apply to multi-row UPDATE or DELETE statements. Flush events such as `before_update` also don't run for ORM-enabled UPDATE and DELETE statements; to intercept those, use `SessionEvents.do_orm_execute`.
> Sources: orm/versioning.rst:14-20, orm/session_events.rst:359-363, orm/queryguide/dml.rst:1013-1050

### B-fa3f98

> Answer: The version counter is not checked. Versioning relies on the in-memory copy of each object and only applies during `Session.flush()`, not to multi-row UPDATE statements. ORM-enabled UPDATEs skip the unit of work, and to intercept them the docs say to use `SessionEvents.do_orm_execute`. My inference: the per-object `before_update` mapper events don't run either, but the docs don't say this outright.
> Sources: orm/versioning.rst:14-20, orm/queryguide/dml.rst:1013-1017, orm/queryguide/dml.rst:1048-1049

### B-05c07e

> Answer: Neither, as far as the documents show. ORM-enabled UPDATE/DELETE skips the unit of work and emits a single statement. To hook into these operations with events, the docs point to `SessionEvents.do_orm_execute`. They describe version_id_col as being updated and checked inside the unit of work flush process. That it isn't checked for `session.execute(update(...))`, and that before_update doesn't run, is my inference; the documents don't say it directly.
> Sources: orm/queryguide/dml.rst:1013-1052, orm/declarative_config.rst:199-203

### B-c8810d

> Answer: No to both:
> - **Version counter:** it works only in the flush process, which compares in-memory rows. It does not apply to multi-row UPDATE/DELETE statements.
> - **Mapper events:** `before_update` and the other mapper flush events apply only to the flush, not to ORM-enabled INSERT/UPDATE/DELETE statements. To intercept those, use `SessionEvents.do_orm_execute`.
> 
> Sources: orm/versioning.rst:12-20, orm/session_events.rst:350-363

## sqlalchemy sa-21

**Question:** After switching from psycopg2 to psycopg, my INET columns come back as ipaddress objects. How do I get plain strings again?

**Reference answer:** Pass native_inet_types=False to create_engine(). The driver's own conversion is then disabled and only strings are returned, as with psycopg2.

**Expected sources:** dialects/postgresql.rst

### B-1203ff

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, as psycopg2 did. Setting it to `True` instead raises NotImplementedError on backends that don't fully support conversion (psycopg2, pg8000).
> Sources: dialects/postgresql.rst:369-391

### B-53126c

> Answer: Pass `native_inet_types=False` to `create_engine()`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return plain strings, as psycopg2 did. This parameter was added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-731c4e

> Answer: Pass `native_inet_types=False` to create_engine, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, like psycopg2 did. Added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-fefc64

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The parameter was added in 2.0.18. It then returns only strings, like psycopg2 did.
> Sources: dialects/postgresql.rst:369-393

### B-0e1990

> Answer: Pass `native_inet_types=False` to `create_engine` (e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`). The psycopg, asyncpg and pg8000 dialects then return only strings, as psycopg2 did.
> Sources: dialects/postgresql.rst:355-391

### B-92fec2

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return strings, as psycopg2 did. Requires 2.0.18 or later.
> Sources: dialects/postgresql.rst:369-393

### B-bda84e

> Answer: Pass `native_inet_types=False` to `create_engine()`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return plain strings, as psycopg2 did. This parameter was added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-47ca5c

> Answer: Pass `native_inet_types=False` to `create_engine`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. This makes psycopg, asyncpg and pg8000 return only strings, as psycopg2 did. The parameter was added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-c0c85f

> Answer: Pass `native_inet_types=False` to `create_engine()`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return plain strings, like psycopg2 did. Added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-ef4a42

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, like psycopg2 did. The parameter was added in 2.0.18.
> Sources: dialects/postgresql.rst:355-393

## sqlalchemy sa-23

**Question:** My relationship has cascade="all, delete" and passive_deletes=True, and the foreign key is ON DELETE CASCADE. When I delete a parent, for which children does the ORM still send its own DELETE?

**Reference answer:** Only for those that are already loaded in the parent's collection. If the collection is not loaded, the ORM emits no DELETE for the children and the database cascade removes their rows.

**Expected sources:** orm/cascades.rst

### B-1be06d

> Answer: Only for children that are already loaded in `parent.children`. The ORM sends a DELETE for each loaded child. If the collection isn't loaded, it sends no DELETE and, because of passive_deletes=True, doesn't SELECT them either. It then deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
> Sources: orm/cascades.rst:439-462

### B-7a407a

> Answer: Only for children that are already loaded in the `parent.children` collection. The ORM emits a DELETE for each of them. If the collection isn't loaded, the ORM emits no DELETE and no SELECT, and the database's ON DELETE CASCADE removes those rows.
> Sources: orm/cascades.rst:436-457

### B-4f89c0

> Answer: Only for children that are **currently loaded** in the parent's `children` collection; the ORM sends a DELETE for each of them. If the collection isn't loaded, no DELETE is sent for the children and no SELECT either, because of passive_deletes. The ORM deletes the parent row, and the database's ON DELETE CASCADE removes the child rows.
> Sources: orm/cascades.rst:428-456

### B-935724

> Answer: Only for child objects already loaded in the Session. With `passive_deletes`, the ORM sends DELETE for rows already present in the Session and leaves unloaded collections to the database's ON DELETE CASCADE, without loading them first. The many-to-many example differs: there the parent's collection is loaded with a SELECT if it isn't already, and each of those children is deleted. Setting `passive_deletes="all"` turns off the ORM's setting of foreign keys to NULL on children.
> Sources: orm/cascades.rst:473-542, orm/cascades.rst:604-623

### B-d03ff3

> Answer: The ORM only sends DELETE for child rows that are already loaded in the Session. It leaves unloaded collections to the database's ON DELETE CASCADE and doesn't SELECT them. For many-to-many, the docs say the ORM still loads `Parent.children`, deletes the association rows, and then sends DELETE for each child it loaded.
> Sources: orm/cascades.rst:521-529, orm/cascades.rst:604-623

### B-4ac975

> Answer: Only for children that are already loaded in the `parent.children` collection. The ORM sends a DELETE for each of them. If the collection is not loaded, it sends no DELETE and no SELECT for the children (because of passive_deletes). It then deletes the parent row, and the database's ON DELETE CASCADE removes the other child rows.
> Sources: orm/cascades.rst:414-470

### B-1f1514

> Answer: Only for the children that are **currently loaded** in the parent's collection: the ORM sends a DELETE for each of them. If the collection isn't loaded, the ORM sends no child DELETEs (and with `passive_deletes`, no SELECT either). It deletes the parent row and the database's ON DELETE CASCADE removes the children.
> Sources: orm/cascades.rst:437-455

### B-e9cbac

> Answer: Only for the children that are **currently loaded** in `parent.children`. The ORM sends a DELETE for each of those. If the collection isn't loaded, it sends no DELETE for children (and no SELECT, because of `passive_deletes`). It then deletes the parent row, and the database's ON DELETE CASCADE removes the rest.
> Sources: orm/cascades.rst:439-460

### B-78d820

> Answer: Only for children that are currently loaded in the `parent.children` collection: the ORM emits a DELETE for each of them. If the collection isn't loaded, the ORM emits no child DELETEs and, because of `passive_deletes`, no SELECT either. It then deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
> Sources: orm/cascades.rst:439-461

### B-39c2bd

> Answer: Only for children that are **currently loaded** in `parent.children`; the ORM sends a DELETE for each of them. If the collection is not loaded, the ORM sends no DELETE and no SELECT for the children. It deletes the parent row, and the database's ON DELETE CASCADE removes the child rows.
> Sources: orm/cascades.rst:439-455

## sqlalchemy sa-24

**Question:** Which options of Identity() can I actually use on SQL Server?

**Reference answer:** Only start and increment; all other parameters are ignored on SQL Server.

**Expected sources:** core/defaults.rst

### B-5f07c8

> Answer: Only `start` and `increment`. SQL Server uses its own syntax, and every other `Identity()` option is ignored.
> Sources: core/defaults.rst:784-793

### B-aef14d

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
> Sources: core/defaults.rst:784-804

### B-95dfa7

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
> Sources: core/defaults.rst:784-793

### B-26bb8e

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
> Sources: core/defaults.rst:784-795

### B-18bbd0

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
> Sources: core/defaults.rst:784-793

### B-07737c

> Answer: Only `start` and `increment`. MSSQL uses a custom syntax and ignores all other Identity options.
> Sources: core/defaults.rst:784-797

### B-5d1f4a

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
> Sources: core/defaults.rst:784-796

### B-858442

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
> Sources: core/defaults.rst:784-794

### B-10e93f

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
> Sources: core/defaults.rst:784-797

### B-0a2ee3

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
> Sources: core/defaults.rst:784-795

## sqlalchemy sa-25

**Question:** Does selectinload work for models that have a composite primary key?

**Reference answer:** Yes, except on databases that do not support tuples with IN, where the query fails with a database error. That currently means SQL Server (and very old SQLite versions).

**Expected sources:** orm/queryguide/relationships.rst

### B-b12431

> Answer: Yes, but only on databases that support the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so an unsupported database simply returns an error.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:835-846

### B-dcbce9

> Answer: Yes, but only on databases that support tuple IN, because it uses `WHERE (a, b) IN ((?, ?), ...)`. That form doesn't work on SQL Server and needs SQLite 3.15 or later. SQLAlchemy doesn't check this beforehand; an unsupported database returns an error right away.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:834-846

### B-247697

> Answer: Yes, but only where the database supports the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs at least version 3.15. SQLAlchemy doesn't check this in advance; an unsupported database just returns an error.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:834-846, orm/queryguide/relationships.rst:973-980

### B-9b2a4d

> Answer: Yes, but only on databases that support "tuple IN": composite keys need `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support this, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance; on a backend without support the database returns an error right away.
> Sources: orm/queryguide/relationships.rst:825-836, orm/queryguide/relationships.rst:747-751

### B-d9cf37

> Answer: Yes, but it needs a backend that supports the tuple form of IN (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server does not support it, and on SQLite only very old versions lack it. On those backends selectinload does not work with composite primary keys. All other included backends support it.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:835-839, orm/queryguide/relationships.rst:973-980

### B-aa2088

> Answer: Yes, but only on backends that support the "tuple IN" form, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance; an unsupported database returns an error right away.
> Sources: orm/queryguide/relationships.rst:834-846, orm/queryguide/relationships.rst:973-980

### B-a22206

> Answer: Yes, but with composite primary keys it uses the tuple form of IN: `WHERE (a, b) IN ((?, ?), ...)`. SQL Server does not currently support this, and SQLite needs version 3.15 or later. SQLAlchemy does not check this ahead of time, so on a platform without support the database returns an error.
> Sources: orm/queryguide/relationships.rst:834-846, orm/queryguide/relationships.rst:973-980

### B-db8ab7

> Answer: Yes, but it uses the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support this, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check support in advance, so on an unsupported database the query fails immediately with an error.
> Sources: orm/queryguide/relationships.rst:747-751; orm/queryguide/relationships.rst:835-846

### B-6930b3

> Answer: Yes, but it needs "tuple IN" (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server doesn't support this, and SQLite needs version 3.15 or newer. SQLAlchemy doesn't check support in advance, so an unsupported database returns an error right away. All other included backends support it.
> Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:835-846, orm/queryguide/relationships.rst:972-979

### B-4f41f0

> Answer: Yes, with limits. With a composite primary key it uses the tuple form `WHERE (a, b) IN ((?, ?), ...)`, which SQL Server doesn't support and SQLite supports only from version 3.15. SQLAlchemy doesn't check this in advance; an unsupported database returns an error right away.
> Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:836-848, orm/queryguide/relationships.rst:965-980

## sqlalchemy sa-02

**Question:** Which dialect package do I need to connect to IBM Netezza from SQLAlchemy 2.1?

**Reference answer:** nzalchemy, but at the moment it supports only the 1.3.x series of SQLAlchemy, so it does not cover 2.1.

**Expected sources:** dialects/index.rst

### B-fbb6a1

> Answer: Use the external dialect `nzalchemy` for IBM Netezza Performance Server. It is not one of the dialects included with SQLAlchemy.
> Sources: dialects/index.rst:111-113

### B-108e01

> Answer: Use the external dialect `nzalchemy`. It is listed as "IBM Netezza Performance Server [1]" in the external dialects table. I didn't read what footnote [1] says.
> Sources: dialects/index.rst:111-116

## sqlalchemy sa-08

**Question:** My JSON column is wrapped with MutableDict.as_mutable(). Will the ORM also notice when I change a value inside a nested dictionary?

**Reference:** not in the documents.

### B-ea9640

> Answer: Partly documented. The docs say that without the mutable extension, in-place changes are not detected. They recommend `MutableDict.as_mutable()` so that changes like `obj.json_value["key"] = ...` are tracked. They say nothing either way about changes inside nested dictionaries.
> Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:8-32

