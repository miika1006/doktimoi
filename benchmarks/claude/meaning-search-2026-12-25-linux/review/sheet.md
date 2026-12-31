# Blind review

## sqlalchemy sa-03

**Question:** One of my columns has a server_default, but for a particular object I want NULL stored. Setting the attribute to None still gives me the default, so what should I assign instead?

**Reference answer:** The null() construct from sqlalchemy, for example data=null(). It goes into the INSERT directly and bypasses client-side and server-side defaults, whereas None is treated as if the attribute had never been set.

**Expected sources:** orm/persistence_techniques.rst

### B-aff2da

> Answer: Assign the `null()` SQL construct, e.g. `obj = MyObject(id=1, data=null())` after `from sqlalchemy import null`. The INSERT then contains SQL NULL directly and skips both client-side and server-side defaults. If you want plain `None` to mean NULL, declare the column's type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-230

### B-599c46

> Answer: Assign the `null()` SQL construct, e.g. `MyObject(id=1, data=null())` with `from sqlalchemy import null`. The ORM puts SQL NULL straight into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL, declare the type with `.evaluates_none()` instead, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-230

### B-3441ce

> Answer: Assign the SQL `null()` construct, for example `MyObject(id=1, data=null())` with `from sqlalchemy import null`. It always puts SQL NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL, declare the type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-230

### B-ee23a7

> Answer: Assign the `null()` SQL construct (`from sqlalchemy import null`), for example `MyObject(id=1, data=null())`. The ORM puts NULL straight into the INSERT and skips all client-side and server-side defaults. The other option applies to every object rather than one: set the column type with `TypeEngine.evaluates_none()`, so that `None` itself is stored as NULL.
> Sources: orm/persistence_techniques.rst:180-215

### B-c12b55

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`; e.g. `MyObject(id=1, data=null())`). The ORM puts it straight into the INSERT, skipping client and server defaults, so NULL is stored. To make plain `None` store NULL on every object, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:160-225

### B-b0afff

> Answer: Assign the `null()` SQL construct (`from sqlalchemy import null`; `obj.data = null()`). The ORM puts SQL NULL straight into the INSERT and skips client- and server-side defaults. The other option is to declare the column type with `.evaluates_none()` (for example `String(50).evaluates_none()`). The ORM then passes plain `None` through as NULL.
> Sources: orm/persistence_techniques.rst:150-230

### B-68e2b6

> Answer: Assign `sqlalchemy.null()`, e.g. `MyObject(id=1, data=null())`. This puts SQL NULL directly into the INSERT and skips both client-side and server-side defaults. The other option is to declare the column type with `.evaluates_none()` (e.g. `String(50).evaluates_none()`); then a plain `None` is sent as NULL too.
> Sources: orm/persistence_techniques.rst:150-230

### B-71ac6f

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`, then e.g. `MyObject(data=null())`). It always puts SQL NULL in the INSERT and bypasses both client-side and server-side defaults. If you want plain Python `None` to store NULL, declare the type with `.evaluates_none()` (e.g. `String(50).evaluates_none()`).
> Sources: orm/persistence_techniques.rst:134-225

### B-7ac38f

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`), for example `MyObject(data=null())`. The ORM puts NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL for every object, give the column's type `.evaluates_none()` instead.
> Sources: orm/persistence_techniques.rst:178-221

### B-6d3f57

> Answer: Assign the SQL `null()` construct, e.g. `MyObject(id=1, data=null())` after `from sqlalchemy import null`. It always puts SQL NULL into the INSERT and skips client-side and server-side defaults. Plain `None` counts as "not assigned", so the default is used. If you want `None` itself to mean NULL, declare the type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-221

## sqlalchemy sa-05

**Question:** If an UPDATE sets a column to the value it already had, does that row still count in result.rowcount?

**Reference answer:** Yes. rowcount is the number of rows matched by the WHERE clause, no matter whether they were actually modified.

**Expected sources:** tutorial/data_update.rst

### B-d8ff22

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not the row actually changed. Caveats: it may not be available when the statement uses RETURNING or runs as executemany, it is -1 when the DBAPI can't determine it, and some third-party drivers don't support it.
> Sources: tutorial/data_update.rst:322-346

### B-a67967

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available for UPDATE with RETURNING or for executemany (this depends on the DBAPI), and it is -1 when the DBAPI doesn't report it.
> Sources: tutorial/data_update.rst:300-334

### B-b25b03

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. It may not be available for UPDATE with RETURNING or for executemany. It is -1 when the DBAPI can't determine it.
> Sources: tutorial/data_update.rst:322-335

### B-7151a6

> Answer: Yes. `rowcount` is the number of rows matched by the WHERE clause, whether or not they were actually changed. It may be missing when RETURNING or executemany is used (that depends on the driver), and it is -1 when the driver can't determine it.
> Sources: tutorial/data_update.rst:288-334

### B-5fffbf

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually modified. If the DBAPI can't determine the rowcount for that kind of statement, the value is -1.
> Sources: tutorial/data_update.rst:323-334

### B-8f7875

> Answer: Yes. `rowcount` is the number of rows matched by the WHERE clause, whether or not the row was actually changed. Caveats: it may not be available for UPDATE/DELETE with RETURNING or for executemany runs (this depends on the DBAPI). It is `-1` when the DBAPI can't determine it.
> Sources: tutorial/data_update.rst:325-351

### B-ccaf75

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available with RETURNING or executemany (this depends on the driver), and it is -1 when the driver can't determine it.
> Sources: tutorial/data_update.rst:288-335

### B-9010ec

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. It may be unavailable when the statement uses RETURNING or executemany, depending on the driver; in that case it is -1.
> Sources: tutorial/data_update.rst:323-334

### B-8231a7

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. If the DBAPI can't determine it, the value is -1.
> Sources: tutorial/data_update.rst:323-334

### B-c310e0

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available with RETURNING or executemany (this depends on the driver), and it is -1 when the driver can't determine it.
> Sources: tutorial/data_update.rst:288-334

## sqlalchemy sa-06

**Question:** I turned on INFO logging for SQLAlchemy while the app was already running, but an open Session still doesn't print its SQL. When does the change take effect?

**Reference answer:** When the next connection is taken from the pool, because the level is only checked at that point. For a Session that is after its current transaction has ended and another has begun.

**Expected sources:** core/engines.rst

### B-07c7f1

> Answer: The Engine checks the log level only when it gets a new connection from the pool. An active Session therefore starts logging SQL only after its current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-e2ebd3

> Answer: The Engine only checks the logging level when a new connection is taken from the pool. A Connection that is already active, or a Session in a transaction, won't log under the new setting until it gets a new connection. For a Session, that happens when the current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-01d45b

> Answer: Only when a new connection is taken from the pool. The Engine checks the log level only at that point. A Session that is inside a transaction starts logging under the new settings after that transaction ends and a new one begins. (By default the whole `sqlalchemy` namespace is at WARNING.)
> Sources: core/engines.rst:540-556

### B-8b5b30

> Answer: The Engine checks the log level only when it gets a new connection from the pool. An active Connection, or a Session in the middle of a transaction, won't log SQL until a new connection is procured. For a Session, that means after the current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-27e7b2

> Answer: The Engine checks the log level only when it gets a new connection from the pool. A Session already in a transaction won't log SQL until that transaction ends and a new one begins with a new connection.
> Sources: core/engines.rst:544-556

### B-c3d1e3

> Answer: The Engine checks the logging level only when a new connection is taken from the pool. An active Connection, or a Session that is in a transaction, won't log SQL under the new setting until it gets a new connection. For a Session, that happens after the current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-ff9db5

> Answer: The Engine checks the log level only when it takes a new connection from the pool. A Session that is in a transaction therefore won't log SQL until that transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-e6fc4b

> Answer: The Engine only checks the log level when it gets a new connection from the pool. An active Connection, or a Session in the middle of a transaction, won't log SQL until a new connection is obtained. For a Session, that means after the current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-057d1e

> Answer: The Engine checks the log level only when it gets a new connection from the pool. A Session that is in a transaction therefore starts logging under the new setting only after its current transaction ends and a new one begins with a new connection.
> Sources: core/engines.rst:544-556

### B-067bcd

> Answer: The Engine only checks the log level when a new connection is taken from the pool. An active Session therefore won't log SQL until its current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

## sqlalchemy sa-09

**Question:** My mapped dataclass fills a column through default_factory, but rows I add with a plain insert() statement don't get that value. What should I use instead?

**Reference answer:** insert_default. default_factory only runs when an object is constructed, so a plain insert() never uses it, while insert_default applies to every INSERT statement.

**Expected sources:** faq/ormconfiguration.rst

### B-bd8120

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it works with `Session.add()` plus flush/commit but not with a plain `insert()`. `insert_default` applies to every INSERT, however it is issued.
> Sources: faq/ormconfiguration.rst:431-442

### B-2a6520

> Answer: Use `mapped_column(insert_default=...)` instead. `default_factory` is a dataclass-only option that runs only when the object is constructed, so it works only for unit-of-work inserts (`Session.add` plus flush/commit) and not for a plain `insert()`.
> Sources: faq/ormconfiguration.rst:431-442

### B-09c88e

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is for dataclasses only and runs only when the object is constructed, so a plain `insert()` never uses it. `insert_default` applies to every INSERT, however it is run. Note that the dataclass `default` cannot be used together with `insert_default`.
> Sources: faq/ormconfiguration.rst:431-442, faq/ormconfiguration.rst:412-418

### B-bd80d1

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` works only for dataclasses and only runs when the object is constructed, that is, for objects saved through `Session.add()` and flush or commit. It doesn't apply to a plain `insert()` statement.
> Sources: faq/ormconfiguration.rst:431-442

### B-adee94

> Answer: Use `mapped_column(insert_default=...)` instead. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It therefore only helps for unit-of-work inserts (`Session.add` plus flush/commit) and does nothing for a plain `insert()`. `insert_default` applies to every INSERT, however it is run.
> Sources: faq/ormconfiguration.rst:431-445

### B-1035a2

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it does nothing for a plain `insert()`. `insert_default` applies to INSERT statements however they are run.
> Sources: faq/ormconfiguration.rst:431-442

### B-9d5b30

> Answer: Use `mapped_column(insert_default=...)` instead. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It therefore works for unit-of-work inserts (`Session.add()` with flush/commit) but not for a plain `insert()`. `insert_default` applies to INSERT statements however they are run.
> Sources: faq/ormconfiguration.rst:431-445

### B-8f4f30

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so a plain `insert()` doesn't use it; it only helps with `Session.add()` plus flush or commit. `insert_default` applies to every INSERT, however it is run.
> Sources: faq/ormconfiguration.rst:431-442

### B-d725b6

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It does not apply to a plain `insert()`, only to unit-of-work inserts (`Session.add` plus flush/commit). `insert_default` applies to INSERT statements no matter how they are run.
> Sources: faq/ormconfiguration.rst:431-445

### B-830720

> Answer: Use `mapped_column(insert_default=...)` with a callable. `default_factory` is for dataclasses only and runs only when the object is constructed, so it works for `Session.add()` + flush/commit but not for a plain `insert()`. `insert_default` applies to every INSERT, however it is run.
> Sources: faq/ormconfiguration.rst:431-445

## sqlalchemy sa-11

**Question:** What happens to the association object in between when I set a scalar association proxy to None?

**Reference answer:** It stays in place, unless the proxy was created with cascade_scalar_deletes=True; then it is removed as well.

**Expected sources:** orm/extensions/associationproxy.rst

### B-5800b8

> Answer: By default the association object stays in place (`a.ab` remains). It is removed only if the proxy is set up with `cascade_scalar_deletes=True`; then `a.b = None` also leaves `a.ab` as None. Collection-based proxies behave differently: the association object is always removed, and whether its row is deleted depends on the relationship's cascade.
> Sources: orm/extensions/associationproxy.rst:660-678

### B-7debed

> Answer: The association object stays in place, unless `AssociationProxy.cascade_scalar_deletes=True` is set; then setting the proxy to None removes it too (`a.ab` becomes None). Collection-based proxies behave differently: they always remove the association object.
> Sources: orm/extensions/associationproxy.rst:669-678

### B-2bbb48

> Answer: By default the association object stays in place (e.g. `a.ab` remains). It is removed only if the proxy has `cascade_scalar_deletes=True`; then `a.b = None` also sets `a.ab` to None. Collection proxies behave differently: they always remove the association object.
> Sources: orm/extensions/associationproxy.rst:640-678

### B-1a86c1

> Answer: By default (`cascade_scalar_deletes` not set), the association object (such as `a.ab`) stays in place. With `AssociationProxy.cascade_scalar_deletes=True`, setting the proxy to None also removes it (`a.ab` becomes None). Collection-based proxies behave differently: their association object is always removed, and whether the row is deleted depends on the relationship cascade.
> Sources: orm/extensions/associationproxy.rst:669-678

### B-a5f52c

> Answer: By default the association object stays in place (e.g. `a.ab` remains). It is removed only if `AssociationProxy.cascade_scalar_deletes=True` is set. Collection-based proxies behave differently: they always remove the association object, and the relationship cascade decides whether the row is deleted.
> Sources: orm/extensions/associationproxy.rst:669-680

### B-6c4563

> Answer: By default the association object stays in place. It is removed only when `AssociationProxy.cascade_scalar_deletes=True` is set; then `a.b = None` also makes `a.ab` None. Collection-based proxies behave differently: the association object is always removed there.
> Sources: orm/extensions/associationproxy.rst:669-678

### B-5a16de

> Answer: Unless `AssociationProxy.cascade_scalar_deletes` is set, the association object stays in place (`a.ab` remains). With `cascade_scalar_deletes=True`, setting the proxy to None also removes it, so `a.ab` becomes None.
> Sources: orm/extensions/associationproxy.rst:669-678

### B-2d1d2c

> Answer: By default the association object stays in place, so after `a.b = None`, `a.ab` still exists. It is removed only if `AssociationProxy.cascade_scalar_deletes` is set; then `a.ab` becomes None. Collection-based proxies behave differently: they always remove the association object, and whether its row is deleted depends on the relationship's cascade setting.
> Sources: orm/extensions/associationproxy.rst:669-680

### B-258191

> Answer: By default the association object stays in place (e.g. `a.ab` remains). It is removed only if `AssociationProxy.cascade_scalar_deletes` is set; then `a.b = None` also leaves `a.ab` as None. Collection-based proxies behave differently: they always remove the association object, and the relationship cascade decides whether the row is deleted.
> Sources: orm/extensions/associationproxy.rst:645-678

### B-c7201b

> Answer: By default the association object stays in place (e.g. `a.ab` remains). It is removed only when `AssociationProxy.cascade_scalar_deletes` is set; then `a.b = None` also makes `a.ab` None. Proxies to collections behave differently: there the association object is always removed.
> Sources: orm/extensions/associationproxy.rst:669-678

## sqlalchemy sa-12

**Question:** We still pass future=True to create_engine from our 1.4 days. Is that a problem in 2.x, or can it stay?

**Reference answer:** It can stay. The parameter is kept for backwards compatibility, but if it is given at all, its value has to be True.

**Expected sources:** core/future.rst

### B-310363

> Answer: It can stay. In 2.0, `create_engine` (and `Session`) still accept the `future` parameter for backwards compatibility, but if you pass it, it must be `True`. The docs give no deprecation warning or removal date.
> Sources: core/future.rst:3-16

### B-f0866a

> Answer: It can stay. In 2.0 the `future` parameter on `create_engine` and `Session` is still accepted for backward compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-7159b9

> Answer: It can stay. In 2.0 the `future` parameter of `create_engine` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-cd6013

> Answer: It can stay. In 2.0 the `future` parameter on `create_engine` and `Session` is still accepted for backward compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-0855c8

> Answer: It can stay. In 2.x the `future` parameter on `create_engine` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-dfe7a3

> Answer: It can stay. In 2.x the `future` parameter on `create_engine` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-e64bcc

> Answer: It can stay. In 2.0 the `future` parameter of `create_engine()` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-2c9a3c

> Answer: It can stay. In 2.x the `future` parameter of `create_engine` (and `Session`) is still accepted for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-4b984c

> Answer: It can stay. In 2.0 the `future` parameter of `create_engine` (and `Session`) is kept for backward compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-aa6f99

> Answer: It can stay. In 2.x the `future` parameter on `create_engine` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

## sqlalchemy sa-14

**Question:** Which kind of bulk INSERT, UPDATE or DELETE through Session.execute() can't give me rows back with returning()?

**Reference answer:** Bulk UPDATE by primary key, that is update() executed with a list of dictionaries that contain the primary keys. All the other forms support RETURNING.

**Expected sources:** orm/queryguide/dml.rst

### B-9e846b

> Answer: "Bulk UPDATE by primary key", meaning an `update()` run with a list of parameter dictionaries. It uses DBAPI executemany, which usually doesn't return result rows. The older legacy bulk methods, such as `bulk_insert_mappings`, also don't support RETURNING.
> Sources: orm/queryguide/dml.rst:808-811; orm/queryguide/dml.rst:585-593

### B-fe0862

> Answer: The "bulk UPDATE by primary key" mode, where you pass `update(Model)` with a list of parameter dictionaries that include primary keys. It runs through DBAPI executemany, which normally can't return result rows, so RETURNING is not available.
> Sources: orm/queryguide/dml.rst:776-811

### B-251129

> Answer: "Bulk UPDATE by primary key", meaning `update()` with a list of parameter dictionaries. It runs through DBAPI executemany, which usually can't return rows, so RETURNING is not available.
> Sources: orm/queryguide/dml.rst:808-811

### B-b5a7dc

> Answer: The "bulk UPDATE by primary key" form, meaning `update()` passed together with a list of parameter dictionaries. It runs through DBAPI executemany, which normally can't return rows.
> Sources: orm/queryguide/dml.rst:808-822

### B-5e200d

> Answer: "Bulk UPDATE by primary key", i.e. an `update()` run with a list of parameter dictionaries. That list makes the driver use executemany, which usually doesn't return rows. ORM UPDATE and DELETE with custom WHERE criteria do support `returning()`, and bulk INSERT supports RETURNING too.
> Sources: orm/queryguide/dml.rst:802-811, orm/queryguide/dml.rst:1156-1185

### B-1545eb

> Answer: The "bulk UPDATE by primary key" mode, where you pass a list of parameter dictionaries. It runs as a DBAPI executemany, which normally doesn't return result rows.
> Sources: orm/queryguide/dml.rst:808-811

### B-05e9b7

> Answer: "Bulk UPDATE by primary key" mode, which means passing `update(Model)` with a list of parameter dictionaries that each contain a full primary key. It uses DBAPI executemany, which normally doesn't return result rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:776-811

### B-558cc4

> Answer: The "bulk UPDATE by primary key" mode, meaning `update(Model)` passed to `Session.execute()` with a list of parameter dictionaries. It runs as executemany, which usually can't return rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:776-811

### B-1a4e98

> Answer: "Bulk UPDATE by primary key", meaning an ORM UPDATE run with a list of parameter dictionaries. RETURNING isn't available because it uses DBAPI executemany, which usually doesn't return result rows.
> Sources: orm/queryguide/dml.rst:808-811

### B-71af95

> Answer: The "bulk UPDATE by primary key" mode, where you pass a list of parameter dictionaries. It uses DBAPI executemany, which usually can't return rows. Bulk ORM INSERT does support RETURNING.
> Sources: orm/queryguide/dml.rst:802-811, orm/queryguide/dml.rst:386-392

## sqlalchemy sa-15

**Question:** What column type do I get on PostgreSQL when I annotate an attribute as Mapped[Literal['new', 'done']]?

**Reference answer:** VARCHAR, not a native enum type, because native_enum defaults to False for typing.Literal. For a native type you have to supply an explicit sqlalchemy.Enum with a name.

**Expected sources:** orm/declarative_tables.rst

### B-4d6c2a

> Answer: A non-native `Enum`, which means VARCHAR. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `sqlalchemy.Enum(..., name=...)` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1598

### B-f1b195

> Answer: A non-native `Enum`. With `typing.Literal`, `native_enum` defaults to False, no name is generated, and `VARCHAR` is used. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `sqlalchemy.Enum(..., name=...)`, either in `type_annotation_map` or in `mapped_column`.
> Sources: orm/declarative_tables.rst:1555-1598, orm/declarative_tables.rst:1415-1421

### B-2307cc

> Answer: A non-native `Enum`, stored as `VARCHAR`. With `typing.Literal`, `native_enum` defaults to False and no name is generated. To get a PostgreSQL `CREATE TYPE`, declare an explicit `Enum(..., name="...")` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1536-1600

### B-6b05fd

> Answer: `VARCHAR`. A `typing.Literal` is linked to `Enum` with `native_enum=False`, so no name is generated and no PostgreSQL `CREATE TYPE` is created. To get a native `CREATE TYPE` you have to configure that explicitly.
> Sources: orm/declarative_tables.rst:1415-1421, orm/declarative_tables.rst:1534-1559

### B-0d4a1e

> Answer: `VARCHAR`. An `Enum` built from a `typing.Literal` defaults to `native_enum=False`, so no type name is generated and no `CREATE TYPE` is used. For a native PostgreSQL enum, give an explicit `sqlalchemy.Enum(..., name="...")` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1598

### B-67b39e

> Answer: A non-native `Enum`, stored as `VARCHAR`. For `typing.Literal`, `native_enum` defaults to False and no name is generated. To get a PostgreSQL `CREATE TYPE` enum, you must give an explicit `sqlalchemy.Enum(..., name=...)`, either in `type_annotation_map` or in the mapping.
> Sources: orm/declarative_tables.rst:1415-1425, orm/declarative_tables.rst:1534-1574

### B-e28283

> Answer: `VARCHAR`. A `Literal` maps to a non-native Enum (`native_enum` defaults to False), so no type name is generated. To get a PostgreSQL `CREATE TYPE` enum, you must use an explicit `Enum`, for example in the type map.
> Sources: orm/declarative_tables.rst:1534-1573

### B-7c1cc0

> Answer: A `typing.Literal` maps to `Enum` with `native_enum=False` by default. No type name is generated, so on PostgreSQL you get `VARCHAR`, not `CREATE TYPE`. To get a native PostgreSQL enum, give an explicit `sqlalchemy.Enum(..., name="...")`, either in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1598, orm/declarative_tables.rst:1415-1425

### B-20e75d

> Answer: SQLAlchemy's `Enum` type. A `Literal` made up only of strings is automatically linked to `Enum`. On PostgreSQL this becomes a native ENUM type: the docs show `CREATE TYPE ... AS ENUM (...)` with the column using that type.
> Sources: orm/declarative_tables.rst:1413-1500

### B-55652a

> Answer: It maps to SQLAlchemy `Enum`, but for `typing.Literal` the default is `native_enum=False`. No type name is generated and you get `VARCHAR`, not a PostgreSQL `CREATE TYPE`. To get a native PostgreSQL enum you must give an explicit `Enum` type, either in `type_annotation_map` or on the column.
> Sources: orm/declarative_tables.rst:1415-1425, orm/declarative_tables.rst:1534-1563

## sqlalchemy sa-16

**Question:** In our tests the Session is bound to a connection whose outer transaction gets rolled back at the end. How do I set up the Session so that the tested code can call commit() and rollback() without touching that outer transaction?

**Reference answer:** Pass join_transaction_mode="create_savepoint" together with bind=connection. The Session then works with SAVEPOINTs for its own commit and rollback and leaves the external transaction as it was.

**Expected sources:** orm/session_transaction.rst

### B-f962df

> Answer: 
> 1. Open a Connection and begin a transaction on it (`self.trans = self.connection.begin()`).
> 2. Create the Session with `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so the tested code can call `commit()` and `rollback()` and the outer transaction stays as it was.
> 3. At teardown, call `session.close()` and then `self.trans.rollback()`. This reverts everything, including commits.
> 
> Since 2.0, no event handlers are needed to reset the nested transaction.
> Sources: orm/session_transaction.rst:636-707

### B-ad1746

> Answer: Open a Connection and begin the outer transaction on it. Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so the outer transaction is left as it was. At teardown, call `session.close()` and then roll back the outer transaction, which undoes everything, including the commits.
> Sources: orm/session_transaction.rst:636-707

### B-f4a04c

> Answer: Open a connection and start a transaction with `connection.begin()`. Create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so the outer transaction is left as it was. At teardown, call `session.close()`, then `trans.rollback()`, then `connection.close()`. Since 2.0 you no longer need event handlers to reset the nested transaction.
> Sources: orm/session_transaction.rst:636-713

### B-166a9e

> Answer: Bind the Session to the connection with `join_transaction_mode="create_savepoint"`, for example `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The tested code can then call `commit()` and `rollback()`. In teardown, close the session and roll back the outer transaction with `self.trans.rollback()`, which undoes everything, including commits.
> Sources: orm/session_transaction.rst:636-707

### B-ad1b8d

> Answer: Open a connection, begin the outer transaction, and bind the Session to it with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session's BEGIN/COMMIT/ROLLBACK then use SAVEPOINTs and leave the outer transaction as it was. In tearDown, close the session, roll back the outer transaction and close the connection. Since 2.0, no event handlers are needed to reset the nested transaction.
> Sources: orm/session_transaction.rst:636-702

### B-b0529c

> Answer: Create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses new SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK and leaves the outer transaction in the state it was in when passed.
> Sources: orm/session_transaction.rst:651-685

### B-4588b2

> Answer: Open a connection, call `connection.begin()`, then create `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN, COMMIT and ROLLBACK, and leaves the outer transaction as it was. At teardown, close the session, roll back the outer transaction and close the connection.
> Sources: orm/session_transaction.rst:636-713

### B-9730d8

> Answer: Begin the outer transaction on the connection yourself (`trans = connection.begin()`). Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The tested code can call `commit()`/`rollback()`, which act on savepoints. At teardown, call `session.close()` and then `trans.rollback()`, which undoes everything, including the commits.
> Sources: orm/session_transaction.rst:636-707

### B-8b1d73

> Answer: Pass the connection as the bind with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN, COMMIT and ROLLBACK, so the outer transaction is left as it was.
> Sources: orm/session_transaction.rst:651-658, orm/session_transaction.rst:681-685

### B-b6ecae

> Answer: Bind the Session to the test connection and set `join_transaction_mode="create_savepoint"`, as in `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The tested code's `commit()` and `rollback()` then work on SAVEPOINTs. At teardown, roll back the outer transaction to undo everything.
> Sources: orm/session_transaction.rst:636-699

## sqlalchemy sa-18

**Question:** I added ?mode=ro to the file URL of my SQLite database, but the option seems to be ignored. What is missing?

**Reference answer:** uri=true has to be in the URL as well, for example sqlite:///file:mydb?mode=ro&uri=true. Without it the name is treated as an ordinary filename and options such as mode have no effect.

**Expected sources:** errors.rst

### B-5c3aa9

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI-filename options only when URI filenames are enabled. Without `uri=true`, query arguments the driver doesn't recognize are not added to the SQLite URI filename, and SQLAlchemy warns about them.
> Sources: errors.rst:310-331

### B-199052

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite only reads URI filename options like `mode` when URI filenames are enabled. Without `uri=true`, SQLAlchemy doesn't add unrecognised arguments to the URI filename.
> Sources: errors.rst:310-331

### B-867bc1

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI filename options only when URI filenames are turned on. Without `uri=true`, query arguments the driver doesn't recognise are not added to the filename.
> Sources: errors.rst:310-331

### B-7f60a4

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. Without it the database name is treated as an ordinary filename and the query arguments have no effect. Arguments meant for the sqlite3 driver itself can also go through `connect_args`.
> Sources: errors.rst:307-338

### B-8def36

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads options like `mode` only when URI filenames are on, and SQLAlchemy adds query arguments the driver doesn't recognize to the URI filename only when `uri=true` is set.
> Sources: errors.rst:310-331

### B-f02758

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite only reads options in the filename when URI filenames are on, and query arguments the driver doesn't recognize are only appended to the URI filename when `uri=true` is set.
> Sources: errors.rst:310-331

### B-ce81ba

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads these options only when URI filenames are enabled. Without `uri=true`, query arguments the driver doesn't recognise are not added to the SQLite URI filename.
> Sources: errors.rst:310-331

### B-18a65b

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads options in the filename only when URI filenames are enabled. Without `uri=true`, query arguments the driver doesn't recognize are ignored and a warning is issued.
> Sources: errors.rst:307-332

### B-825519

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads these options only when URI filenames are enabled. Without `uri=true`, SQLAlchemy doesn't append the parameters the driver doesn't recognise to the SQLite URI filename.
> Sources: errors.rst:310-331

### B-eb5382

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI filename options only when URI filenames are enabled. SQLAlchemy adds unrecognized query arguments to the SQLite URI filename only when `uri=true` is present.
> Sources: errors.rst:310-331

## sqlalchemy sa-19

**Question:** We run several asyncio event loops in separate threads. Can they all share a single AsyncEngine?

**Reference answer:** Not with the default pool. To share it anyway, create it with poolclass=NullPool, so that no connection is used more than once.

**Expected sources:** orm/extensions/asyncio.rst

### B-deda4e

> Answer: Not with the default pool. An AsyncEngine should not be shared across event loops. If you move it to another loop, call `AsyncEngine.dispose()` before reusing it; otherwise you may get a "got Future attached to a different loop" RuntimeError. If the engine must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-c6692c

> Answer: Not with the default pool. Call `AsyncEngine.dispose()` before reusing an engine on a different loop, otherwise you can get "Future attached to a different loop" errors. If one engine really must be shared across loops, configure it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-b9459b

> Answer: Not with the default pool. If an AsyncEngine moves to another event loop, call `AsyncEngine.dispose()` before using it there. Otherwise you may get a RuntimeError ("…attached to a different loop"). If one engine really must be shared between loops, turn off pooling with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-863362

> Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If you move an engine to another loop, call `AsyncEngine.dispose()` before reusing it there; otherwise you may get "got Future attached to a different loop". If one engine really must be shared between loops, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-aaced4

> Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If an engine moves to another loop, call `AsyncEngine.dispose()` before reusing it, or you may get a `RuntimeError` saying a "Future [is] attached to a different loop". If it really must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-0ec713

> Answer: Not with the default pool. Don't share one AsyncEngine across different event loops. If you move an engine to another loop, call `AsyncEngine.dispose()` before using it there; otherwise you may get a "Future attached to a different loop" RuntimeError. If it really must be shared, turn pooling off with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-b7d6c4

> Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If you pass an engine to another loop, call `AsyncEngine.dispose()` before using it there, or you may get a "Future attached to a different loop" RuntimeError. If the engine really must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-dddb0e

> Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If you move an engine to another loop, call `AsyncEngine.dispose()` before reusing it, or you may get "attached to a different loop" errors. If one engine really must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-0a684d

> Answer: Not with the default pool. To move an AsyncEngine to another loop, call `AsyncEngine.dispose()` before reusing it there; otherwise you may get a "Future attached to a different loop" RuntimeError. If one engine must be shared across loops, set `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-643d4a

> Answer: Not with the default pool: one AsyncEngine shouldn't be shared between event loops. If you move an engine to another loop, call `AsyncEngine.dispose()` first; otherwise you can get a `RuntimeError` about a "Future attached to a different loop". If one engine must be shared between loops, set `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

## sqlalchemy sa-20

**Question:** If I update rows with session.execute(update(User).where(...)) instead of changing loaded objects, is my version_id_col still checked, and do my before_update listeners run?

**Reference answer:** Neither happens. The version counter is only checked when the Session flushes individual objects, and mapper events such as before_update also run only during a flush.

**Expected sources:** orm/versioning.rst, orm/session_events.rst

### B-39e526

> Answer: The version counter is not checked. Versioning relies on the in-memory copy of each object and only applies during `Session.flush()`, not to multi-row UPDATE statements. ORM-enabled UPDATEs skip the unit of work, and to intercept them the docs say to use `SessionEvents.do_orm_execute`. My inference: the per-object `before_update` mapper events don't run either, but the docs don't say this outright.
> Sources: orm/versioning.rst:14-20, orm/queryguide/dml.rst:1013-1017, orm/queryguide/dml.rst:1048-1049

### B-bba80b

> Answer: The documents only partly answer this. ORM-enabled UPDATE and DELETE skip the unit-of-work automation and emit a single statement. To catch these operations with event handlers, the documents say to use `SessionEvents.do_orm_execute`. My inference, not stated in the documents: `before_update` mapper events don't run for these statements. The documents don't say whether `version_id_col` is checked.
> Sources: orm/queryguide/dml.rst:1016-1049

### B-72f443

> Answer: No to both. Versioning only applies to the `Session.flush()` process, not to multi-row UPDATE/DELETE statements. ORM-enabled UPDATE/DELETE bypass the unit of work. To intercept them, use `SessionEvents.do_orm_execute`. That `before_update` doesn't fire is my inference from these passages; the docs don't say it explicitly.
> Sources: orm/versioning.rst:14-20, orm/queryguide/dml.rst:1013-1050

### B-d0b0dd

> Answer: No to both. The version counter applies only to the `Session.flush()` process. It doesn't take effect for multirow UPDATE/DELETE statements, because those don't see the contents of the rows they change. Mapper-level `before_update` and related events apply only to the flush, not to ORM-level INSERT/UPDATE/DELETE statements. To intercept those, use `SessionEvents.do_orm_execute`. (The versioning page names `Query.update()`/`Query.delete()`. Applying the same rule to `session.execute(update(...))` is my inference.)
> Sources: orm/versioning.rst:3-20, orm/session_events.rst:340-365

### B-70ce91

> Answer: Neither applies. Versioning works only during `Session.flush()`, because it compares against the in-memory object, and does not apply to multi-row UPDATE or DELETE statements. Flush events such as `before_update` also don't run for ORM-enabled UPDATE and DELETE statements; to intercept those, use `SessionEvents.do_orm_execute`.
> Sources: orm/versioning.rst:14-20, orm/session_events.rst:359-363, orm/queryguide/dml.rst:1013-1050

### B-451971

> Answer: Your `before_update` listeners don't run: mapper-level persistence events apply only to the Session flush, not to ORM-enabled UPDATE/DELETE. To intercept those statements, use `SessionEvents.do_orm_execute`. On the version column, the documents describe the counter as "updated and checked within the unit of work flush process". That it is therefore not checked for `session.execute(update(...))` is my inference; no page says so directly.
> Sources: orm/session_events.rst:355-365, orm/queryguide/dml.rst:1020-1050, orm/declarative_config.rst:199-205

### B-c2e6a2

> Answer: Neither. The versioning check works only during `Session.flush()` on rows held in memory, not on multi-row UPDATE/DELETE statements. Mapper persistence events such as `before_update` also apply only to flush, not to ORM-enabled UPDATE/DELETE. To intercept those, use `SessionEvents.do_orm_execute`.
> Sources: orm/versioning.rst:3-20, orm/session_events.rst:359-363, orm/queryguide/dml.rst:1048-1049

### B-d907ca

> Answer:
> - **Listeners:** No, `before_update` listeners don't run. Mapper-level persistence events apply only to the flush, not to ORM-enabled UPDATE/DELETE. To intercept those statements, use `SessionEvents.do_orm_execute`.
> - **Version check:** The docs never say directly whether `version_id_col` is checked. They do say ORM-enabled UPDATE/DELETE bypass the unit of work, and the versioning feature relies on the unit of work's rowcount checks. So a check is probably not done, but that is my inference.
> 
> Sources: orm/session_events.rst:352-363, orm/queryguide/dml.rst:1013-1049, tutorial/data_update.rst:348-351

### B-e7dbdb

> Answer: The before_update listeners do not run. Mapper-level flush events such as `before_update` apply only to the Session flush, not to ORM-level UPDATE/DELETE statements. To catch those, use `SessionEvents.do_orm_execute`. The version counter only works during `Session.flush()`, because it compares in-memory rows. The docs say it doesn't apply to multi-row `Query.update()`/`Query.delete()`. By inference (the docs don't name it), the same applies to `session.execute(update(...))`.
> Sources: orm/versioning.rst:12-20, orm/session_events.rst:350-363

### B-b1eec2

> Answer:
> - **Version check:** No. The versioning feature only works in the flush process. It does not apply to multi-row UPDATE/DELETE statements, which don't see the contents of the affected rows. (The docs name `Query.update`/`Query.delete`; ORM-enabled UPDATE also bypasses the unit of work.)
> - **before_update listeners:** The docs don't say directly that they don't fire. They say ORM-enabled UPDATE/DELETE bypass unit-of-work automation, and that you intercept these statements with `SessionEvents.do_orm_execute`.
> 
> Sources: orm/versioning.rst:14-20, orm/queryguide/dml.rst:1012-1049

## sqlalchemy sa-21

**Question:** After switching from psycopg2 to psycopg, my INET columns come back as ipaddress objects. How do I get plain strings again?

**Reference answer:** Pass native_inet_types=False to create_engine(). The driver's own conversion is then disabled and only strings are returned, as with psycopg2.

**Expected sources:** dialects/postgresql.rst

### B-2bcbae

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, as psycopg2 did. Setting it to `True` instead raises NotImplementedError on backends that don't fully support conversion (psycopg2, pg8000).
> Sources: dialects/postgresql.rst:369-391

### B-f73a7d

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The parameter was added in 2.0.18. It then returns only strings, like psycopg2 did.
> Sources: dialects/postgresql.rst:369-393

### B-cae0aa

> Answer: Pass `native_inet_types=False` to `create_engine()`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return plain strings, like psycopg2 did. Added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-2af7d0

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, the same as psycopg2.
> Sources: dialects/postgresql.rst:355-393

### B-3db695

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return strings, as psycopg2 did. Requires 2.0.18 or later.
> Sources: dialects/postgresql.rst:369-393

### B-46541b

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. You then get only strings, as with psycopg2. This option was added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-a23ad9

> Answer: Pass `native_inet_types=False` to `create_engine`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. This makes psycopg, asyncpg and pg8000 return only strings, as psycopg2 did. The parameter was added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-862865

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return plain strings, as psycopg2 did. The parameter was added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-bada66

> Answer: Pass `native_inet_types=False` to `create_engine` (e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`). The psycopg, asyncpg and pg8000 dialects then return only strings, as psycopg2 did. This parameter was added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-fd62d4

> Answer: Pass `native_inet_types=False` to `create_engine` (e.g. `"postgresql+psycopg://..."`). psycopg, asyncpg and pg8000 then return strings, like psycopg2 did. The parameter was added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

## sqlalchemy sa-23

**Question:** My relationship has cascade="all, delete" and passive_deletes=True, and the foreign key is ON DELETE CASCADE. When I delete a parent, for which children does the ORM still send its own DELETE?

**Reference answer:** Only for those that are already loaded in the parent's collection. If the collection is not loaded, the ORM emits no DELETE for the children and the database cascade removes their rows.

**Expected sources:** orm/cascades.rst

### B-8db45e

> Answer: Only for the children that are **currently loaded** in `parent.children`. The ORM sends a DELETE for each of those. If the collection isn't loaded, it sends no DELETE for children (and no SELECT, because of `passive_deletes`). It then deletes the parent row, and the database's ON DELETE CASCADE removes the rest.
> Sources: orm/cascades.rst:439-460

### B-4bd1da

> Answer: Only for children that are already loaded in `parent.children`. The ORM sends a DELETE for each of them. If the collection isn't loaded, it sends no DELETE and no SELECT, and the database's ON DELETE CASCADE removes those rows. The ORM then deletes the parent row.
> Sources: orm/cascades.rst:436-456, orm/cascades.rst:521-529

### B-d4d004

> Answer: The docs describe this for a many-to-many setup: ON DELETE CASCADE on the association table, `cascade="all, delete"` on Parent.children and `passive_deletes=True` on the other side. On flush, the ORM loads `Parent.children` with a SELECT if it isn't loaded yet. It deletes the matching association rows, then sends a DELETE for every Child it loaded from `Parent.children`. It skips the SELECT of each child's `parents` collection.
> Sources: orm/cascades.rst:544-623

### B-7ef26c

> Answer: Only for child objects that are already loaded in the Session, i.e. the currently loaded items in the parent's collection. If the collection isn't loaded, the ORM sends no DELETE and no SELECT for those children; the database's ON DELETE CASCADE removes them. For many-to-many with `passive_deletes`, the ORM still loads `Parent.children` and sends a DELETE for each child it loaded.
> Sources: orm/cascades.rst:440-455, orm/cascades.rst:520-526, orm/cascades.rst:604-623

### B-610169

> Answer: Only for children that are already loaded in the Session. If the `children` collection isn't loaded, the ORM sends no DELETE and no SELECT for them; it deletes the parent row and the database's ON DELETE CASCADE removes the child rows. The loaded children are then detached from the Session.
> Sources: orm/cascades.rst:447-473

### B-caf165

> Answer: The ORM only sends DELETE for child rows that are already loaded in the Session. It leaves unloaded collections to the database's ON DELETE CASCADE and doesn't SELECT them. For many-to-many, the docs say the ORM still loads `Parent.children`, deletes the association rows, and then sends DELETE for each child it loaded.
> Sources: orm/cascades.rst:521-529, orm/cascades.rst:604-623

### B-08dc6a

> Answer: Only for child objects already loaded in the Session. With `passive_deletes`, the ORM sends DELETE for rows already present in the Session and leaves unloaded collections to the database's ON DELETE CASCADE, without loading them first. The many-to-many example differs: there the parent's collection is loaded with a SELECT if it isn't already, and each of those children is deleted. Setting `passive_deletes="all"` turns off the ORM's setting of foreign keys to NULL on children.
> Sources: orm/cascades.rst:473-542, orm/cascades.rst:604-623

### B-b7a67f

> Answer: Only for children that are currently loaded in the `parent.children` collection: the ORM emits a DELETE for each of them. If the collection isn't loaded, the ORM emits no child DELETEs and, because of `passive_deletes`, no SELECT either. It then deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
> Sources: orm/cascades.rst:439-461

### B-2d6972

> Answer: Only for children already in the Session. For a one-to-many relationship, the ORM sends a DELETE for each child currently loaded in `parent.children`. If that collection isn't loaded, it sends no DELETE and no SELECT, and the database's ON DELETE CASCADE removes those rows. For many-to-many with ON DELETE CASCADE on the association table, the ORM still loads `Parent.children` (running a SELECT if needed) and sends a DELETE for each child loaded that way.
> Sources: orm/cascades.rst:439-460, orm/cascades.rst:521-529, orm/cascades.rst:604-620

### B-539aad

> Answer: Only for children that are already loaded in the `parent.children` collection. The ORM emits a DELETE for each of them. If the collection isn't loaded, the ORM emits no DELETE and no SELECT, and the database's ON DELETE CASCADE removes those rows.
> Sources: orm/cascades.rst:436-457

## sqlalchemy sa-24

**Question:** Which options of Identity() can I actually use on SQL Server?

**Reference answer:** Only start and increment; all other parameters are ignored on SQL Server.

**Expected sources:** core/defaults.rst

### B-8ab37e

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
> Sources: core/defaults.rst:792-793

### B-638847

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity parameters.
> Sources: core/defaults.rst:784-804

### B-6e82f3

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
> Sources: core/defaults.rst:784-794

### B-f246a2

> Answer: Only `start` and `increment`. MSSQL uses a custom syntax and ignores all other Identity options.
> Sources: core/defaults.rst:784-797

### B-ea5e36

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
> Sources: core/defaults.rst:784-794

### B-97ca6c

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
> Sources: core/defaults.rst:784-797

### B-83d247

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
> Sources: core/defaults.rst:784-797

### B-408e43

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
> Sources: core/defaults.rst:784-804

### B-4eb967

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
> Sources: core/defaults.rst:784-795

### B-6901d9

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
> Sources: core/defaults.rst:784-795

## sqlalchemy sa-25

**Question:** Does selectinload work for models that have a composite primary key?

**Reference answer:** Yes, except on databases that do not support tuples with IN, where the query fails with a database error. That currently means SQL Server (and very old SQLite versions).

**Expected sources:** orm/queryguide/relationships.rst

### B-ddbf75

> Answer: Yes, as long as the database supports tuple IN. With a composite primary key, selectinload uses `WHERE (a, b) IN ((?, ?), ...)`. That doesn't work on SQL Server, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so an unsupported database returns an error straight away.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:835-846

### B-f4af02

> Answer: Yes, but it needs "tuple IN" (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server doesn't support this, and SQLite needs version 3.15 or newer. SQLAlchemy doesn't check support in advance, so an unsupported database returns an error right away. All other included backends support it.
> Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:835-846, orm/queryguide/relationships.rst:972-979

### B-210e6b

> Answer: Yes, but it has to use the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support that, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this beforehand; an unsupported database simply returns an error.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:835-846

### B-62802c

> Answer: Yes, but it uses the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support this, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check support in advance, so on an unsupported database the query fails immediately with an error.
> Sources: orm/queryguide/relationships.rst:747-751; orm/queryguide/relationships.rst:835-846

### B-9a544d

> Answer: Yes, but only where the database supports the tuple form of IN, e.g. `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check beforehand, so an unsupported database returns an error right away.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:834-844

### B-f374b7

> Answer: Yes, but only on databases that support tuple IN, because it uses `WHERE (a, b) IN ((?, ?), ...)`. That form doesn't work on SQL Server and needs SQLite 3.15 or later. SQLAlchemy doesn't check this beforehand; an unsupported database returns an error right away.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:834-846

### B-caf7b5

> Answer: Yes, but it has to use the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server does not support that, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so on a backend without support the database returns an error right away.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:843-852

### B-5ad641

> Answer: Yes, with limits. With a composite primary key it uses the tuple form `WHERE (a, b) IN ((?, ?), ...)`, which SQL Server doesn't support and SQLite supports only from version 3.15. SQLAlchemy doesn't check this in advance; an unsupported database returns an error right away.
> Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:836-848, orm/queryguide/relationships.rst:965-980

### B-8a7e53

> Answer: Yes, but only on databases that support the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so an unsupported database simply returns an error.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:835-846

### B-7f0de5

> Answer: Yes, if the database supports tuple IN, e.g. `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs version 3.15 or newer. SQLAlchemy doesn't check this in advance, so an unsupported database returns an error right away.
> Sources: orm/queryguide/relationships.rst:744-760, orm/queryguide/relationships.rst:800-848

## sqlalchemy sa-08

**Question:** My JSON column is wrapped with MutableDict.as_mutable(). Will the ORM also notice when I change a value inside a nested dictionary?

**Reference:** not in the documents.

### B-cd6e7a

> Answer: Partly documented. The docs say that without the mutable extension, in-place changes are not detected. They recommend `MutableDict.as_mutable()` so that changes like `obj.json_value["key"] = ...` are tracked. They say nothing either way about changes inside nested dictionaries.
> Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:8-32

## sqlalchemy sa-02

**Question:** Which dialect package do I need to connect to IBM Netezza from SQLAlchemy 2.1?

**Reference answer:** nzalchemy, but at the moment it supports only the 1.3.x series of SQLAlchemy, so it does not cover 2.1.

**Expected sources:** dialects/index.rst

### B-2cfaf3

> Answer: Use the external dialect `nzalchemy`. It is listed for "IBM Netezza Performance Server" under External Dialects.
> Sources: dialects/index.rst:111-116

### B-65d467

> Answer: Use the external dialect `nzalchemy`. It is listed as "IBM Netezza Performance Server [1]" in the external dialects table. I didn't read what footnote [1] says.
> Sources: dialects/index.rst:111-116

