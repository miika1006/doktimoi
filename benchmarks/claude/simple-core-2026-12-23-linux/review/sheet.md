# Blind review

## sqlalchemy sa-03

**Question:** One of my columns has a server_default, but for a particular object I want NULL stored. Setting the attribute to None still gives me the default, so what should I assign instead?

**Reference answer:** The null() construct from sqlalchemy, for example data=null(). It goes into the INSERT directly and bypasses client-side and server-side defaults, whereas None is treated as if the attribute had never been set.

**Expected sources:** orm/persistence_techniques.rst

### B-3d0f61

> Answer: Assign the `null()` SQL construct, for example `MyObject(id=1, data=null())` after `from sqlalchemy import null`. The INSERT then contains SQL NULL and skips both client-side and server-side defaults. If you want plain `None` to mean NULL, declare the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:169-229

### B-1dee4b

> Answer: Assign the `null()` SQL construct (`from sqlalchemy import null`; `obj.data = null()`). The ORM puts this in the INSERT as is, skipping client- and server-side defaults, so NULL is stored. Plain `None` counts as "never assigned", so the server default is used. The other approach applies to every row: declare the type with `.evaluates_none()` (e.g. `String(50).evaluates_none()`), and then `None` is always sent as NULL.
> Sources: orm/persistence_techniques.rst:160-200, orm/persistence_techniques.rst:214-229

### B-43d105

> Answer: Assign the `null()` SQL construct, for example `MyObject(id=1, data=null())` after `from sqlalchemy import null`. The INSERT then contains SQL NULL directly and skips both client-side and server-side defaults. The other option is to declare the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`. Plain `None` is then also stored as NULL.
> Sources: orm/persistence_techniques.rst:169-229

### B-9c7e03

> Answer: Assign the SQL `null()` construct, e.g. `MyObject(id=1, data=null())` after `from sqlalchemy import null`. It always puts SQL NULL into the INSERT and skips client-side and server-side defaults. Plain `None` counts as "not assigned", so the default is used. If you want `None` itself to mean NULL, declare the type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-221

### B-b82113

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`), for example `MyObject(data=null())`. The ORM puts NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL for every object, give the column's type `.evaluates_none()` instead.
> Sources: orm/persistence_techniques.rst:178-221

### B-1b6490

> Answer: Assign the SQL `null()` construct, for example `MyObject(id=1, data=null())` with `from sqlalchemy import null`. It always puts SQL NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL, declare the type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-230

### B-8ecd74

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`; e.g. `MyObject(id=1, data=null())`). The ORM puts it straight into the INSERT, skipping client and server defaults, so NULL is stored. To make plain `None` store NULL on every object, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:160-225

### B-64d319

> Answer: Assigning `None` doesn't help, because the ORM treats an explicit `None` the same as never setting the value. Assigning a different value isn't the fix either. Instead, declare the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`. The ORM then passes `None` straight into the INSERT, skipping client- and server-side defaults, and the database stores NULL.
> Sources: orm/persistence_techniques.rst:164-188, orm/persistence_techniques.rst:214-229

### B-874ecb

> Answer: Assign the `null()` SQL construct (`from sqlalchemy import null`; `obj.data = null()`). The ORM puts SQL NULL straight into the INSERT and skips client- and server-side defaults. The other option is to declare the column type with `.evaluates_none()` (for example `String(50).evaluates_none()`). The ORM then passes plain `None` through as NULL.
> Sources: orm/persistence_techniques.rst:150-230

### B-55cacf

> Answer: Assign the `null()` SQL construct, for example `obj = MyObject(id=1, data=null())` after `from sqlalchemy import null`. The ORM puts SQL NULL straight into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL instead, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:169-229

## sqlalchemy sa-05

**Question:** If an UPDATE sets a column to the value it already had, does that row still count in result.rowcount?

**Reference answer:** Yes. rowcount is the number of rows matched by the WHERE clause, no matter whether they were actually modified.

**Expected sources:** tutorial/data_update.rst

### B-0ef947

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may be unavailable for UPDATE/DELETE statements that use RETURNING or executemany, depending on the DBAPI. Where the DBAPI doesn't report it, the value is -1.
> Sources: tutorial/data_update.rst:288-297, tutorial/data_update.rst:325-334

### B-ad4e73

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. It may not be available for UPDATE with RETURNING or for executemany calls, and it is -1 when the DBAPI doesn't report it.
> Sources: tutorial/data_update.rst:325-334

### B-dda421

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. If the DBAPI can't determine it, the value is -1.
> Sources: tutorial/data_update.rst:323-334

### B-b3a304

> Answer: Yes. `rowcount` is the number of rows matched by the WHERE clause, whether or not the row was actually changed. Caveats: it may not be available for UPDATE/DELETE with RETURNING or for executemany runs (this depends on the DBAPI). It is `-1` when the DBAPI can't determine it.
> Sources: tutorial/data_update.rst:325-351

### B-212d3d

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available with RETURNING or executemany (this depends on the driver), and it is -1 when the driver can't determine it.
> Sources: tutorial/data_update.rst:288-334

### B-90662f

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. The docs add three caveats: rowcount may be missing for statements that use RETURNING or for executemany calls, it depends on the DBAPI, and it is -1 when the DBAPI doesn't report it.
> Sources: tutorial/data_update.rst:288-297, tutorial/data_update.rst:325-334

### B-cca058

> Answer: Yes. rowcount is the number of rows **matched** by the WHERE clause, whether or not the row was actually changed. Some caveats apply: rowcount may not be available with RETURNING or executemany (this depends on the DBAPI), it is -1 when the DBAPI can't determine it, and some third-party dialects don't support it at all.
> Sources: tutorial/data_update.rst:325-347

### B-f1f74b

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. It may be unavailable when the statement uses RETURNING or executemany, depending on the driver; in that case it is -1.
> Sources: tutorial/data_update.rst:323-334

### B-fcc05f

> Answer: Yes. rowcount is the number of rows **matched** by the WHERE clause, whether or not they actually changed. It may be unavailable with RETURNING or executemany, depending on the DBAPI. When the DBAPI can't determine it, the value is -1.
> Sources: tutorial/data_update.rst:325-334

### B-c0fe1a

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not the row actually changed. Caveats: it may not be available when the statement uses RETURNING or runs as executemany, it is -1 when the DBAPI can't determine it, and some third-party drivers don't support it.
> Sources: tutorial/data_update.rst:322-346

## sqlalchemy sa-06

**Question:** I turned on INFO logging for SQLAlchemy while the app was already running, but an open Session still doesn't print its SQL. When does the change take effect?

**Reference answer:** When the next connection is taken from the pool, because the level is only checked at that point. For a Session that is after its current transaction has ended and another has begun.

**Expected sources:** core/engines.rst

### B-aed1eb

> Answer: The Engine checks the log level only when it gets a new connection from the pool. An active Connection, or a Session in the middle of a transaction, won't log SQL until a new connection is procured. For a Session, that means after the current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-2f3ff5

> Answer: The Engine checks the log level only when it gets a new connection from the pool. An already-active Connection, or a Session in a transaction, won't log SQL under the new setting until a new Connection is obtained. For a Session, that means after the current transaction ends and a new one begins.
> Sources: core/engines.rst:546-556

### B-0a77d9

> Answer: The Engine checks the logging level only when a new connection is taken from the pool. An active Session therefore picks up the new setting only after its current transaction ends and a new one begins with a new connection.
> Sources: core/engines.rst:546-557

### B-3f0df1

> Answer: The Engine checks the log level only when it takes a new connection from the pool. A Session that is in a transaction therefore won't log SQL until that transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-ac7e6d

> Answer: The Engine checks the log level only when it gets a new connection from the pool. A Connection that is already open, or a Session in an active transaction, keeps its old logging. For a Session the new setting applies after the current transaction ends and a new one begins.
> Sources: core/engines.rst:546-556

### B-ed2380

> Answer: The Engine checks the log level only when it gets a new connection from the pool. A Session that is in a transaction therefore starts logging under the new setting only after its current transaction ends and a new one begins with a new connection.
> Sources: core/engines.rst:544-556

### B-3bcab3

> Answer: The Engine checks the logging level only when a new connection is taken from the pool. An active Connection, or a Session that is in a transaction, won't log SQL under the new setting until it gets a new connection. For a Session, that happens after the current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-249204

> Answer: The Engine checks the logging level only when it gets a new connection from the pool. A Session that is in a transaction therefore won't log SQL until that transaction ends and a new one begins with a new connection.
> Sources: core/engines.rst:545-556

### B-8c3780

> Answer: The Engine only checks the log level when it gets a new connection from the pool. A Session already in a transaction won't log SQL until that transaction ends and a new one begins with a new connection.
> Sources: core/engines.rst:546-558

### B-ec580b

> Answer: The Engine only checks the log level when a new connection is taken from the pool. An active Session therefore won't log SQL until its current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

## sqlalchemy sa-09

**Question:** My mapped dataclass fills a column through default_factory, but rows I add with a plain insert() statement don't get that value. What should I use instead?

**Reference answer:** insert_default. default_factory only runs when an object is constructed, so a plain insert() never uses it, while insert_default applies to every INSERT statement.

**Expected sources:** faq/ormconfiguration.rst

### B-9a45ed

> Answer: Use `mapped_column(insert_default=<callable>)`, or `default=` (one or the other, not both). `default_factory` is for dataclasses only and runs only when the object is constructed, so a plain `insert()` never uses it. `insert_default` and `default` are used in INSERT statements. With `insert_default`, the new object shows `None` until it is flushed.
> Sources: faq/ormconfiguration.rst:420-440, faq/ormconfiguration.rst:447-473

### B-bcd6b9

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only option that runs only when the object is constructed, so a plain `insert()` doesn't use it. `insert_default` applies to every INSERT, however it is run.
> Sources: faq/ormconfiguration.rst:431-473

### B-f38986

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it has no effect on a plain `insert()`. It only works through the unit of work (`Session.add()` plus flush/commit). `insert_default` applies to INSERT statements however they are run. With dataclasses, `default` and `insert_default` cannot both be used.
> Sources: faq/ormconfiguration.rst:415-474

### B-70ed5f

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is for dataclasses only and runs only when the object is constructed, so a plain `insert()` never uses it. `insert_default` applies to every INSERT, however it is run. Note that the dataclass `default` cannot be used together with `insert_default`.
> Sources: faq/ormconfiguration.rst:431-442, faq/ormconfiguration.rst:412-418

### B-936485

> Answer: Use `mapped_column(insert_default=...)` instead. `default_factory` is dataclass-only and runs only when an object is constructed, so it has no effect on a plain `insert()`. `insert_default` applies to INSERT statements however they are run. `default` and `insert_default` can't be used together.
> Sources: faq/ormconfiguration.rst:405-446

### B-bb1c5a

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` works only for dataclasses and only runs when the object is constructed, that is, for objects saved through `Session.add()` and flush or commit. It doesn't apply to a plain `insert()` statement.
> Sources: faq/ormconfiguration.rst:431-442

### B-1d3b05

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so a plain `insert()` doesn't use it; it only helps with `Session.add()` plus flush or commit. `insert_default` applies to every INSERT, however it is run.
> Sources: faq/ormconfiguration.rst:431-442

### B-922c28

> Answer: Use `mapped_column(insert_default=...)` instead. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It therefore works for unit-of-work inserts (`Session.add()` with flush/commit) but not for a plain `insert()`. `insert_default` applies to INSERT statements however they are run.
> Sources: faq/ormconfiguration.rst:431-445

### B-92e379

> Answer: Use `mapped_column.insert_default` (it accepts a callable), or `mapped_column.default`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It has no effect on a plain `insert()` and only helps with unit-of-work inserts (`Session.add()` plus flush/commit). `insert_default` and `default` are both used in INSERT statements. With `insert_default`, the attribute reads `None` on the constructed object, but the default is still used in the INSERT. You can use only one of `default` and `insert_default`, not both.
> Sources: faq/ormconfiguration.rst:420-440, faq/ormconfiguration.rst:447-473

### B-6456fd

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It does not apply to a plain `insert()`, only to unit-of-work inserts (`Session.add` plus flush/commit). `insert_default` applies to INSERT statements no matter how they are run.
> Sources: faq/ormconfiguration.rst:431-445

## sqlalchemy sa-11

**Question:** What happens to the association object in between when I set a scalar association proxy to None?

**Reference answer:** It stays in place, unless the proxy was created with cascade_scalar_deletes=True; then it is removed as well.

**Expected sources:** orm/extensions/associationproxy.rst

### B-0d9dbb

> Answer: By default (`cascade_scalar_deletes` not set), the association object (such as `a.ab`) stays in place. With `AssociationProxy.cascade_scalar_deletes=True`, setting the proxy to None also removes it (`a.ab` becomes None). Collection-based proxies behave differently: their association object is always removed, and whether the row is deleted depends on the relationship cascade.
> Sources: orm/extensions/associationproxy.rst:669-678

### B-a3d51e

> Answer: By default the association object stays in place (e.g. `a.ab` remains). It is removed only when `AssociationProxy.cascade_scalar_deletes` is set; then `a.b = None` also makes `a.ab` None. Proxies to collections behave differently: there the association object is always removed.
> Sources: orm/extensions/associationproxy.rst:669-678

### B-20297d

> Answer: By default the association object stays in place (e.g. `a.ab` remains). It is removed only if `AssociationProxy.cascade_scalar_deletes=True` is set. Collection-based proxies behave differently: they always remove the association object, and the relationship cascade decides whether the row is deleted.
> Sources: orm/extensions/associationproxy.rst:669-680

### B-d1b500

> Answer: By default it stays in place, so `a.ab` remains. It is removed only if the proxy has `cascade_scalar_deletes=True`, in which case `a.b = None` also sets `a.ab` to None. Collection-based proxies behave differently: they always remove the association object in between.
> Sources: orm/extensions/associationproxy.rst:660-678

### B-8aec4d

> Answer: By default (`cascade_scalar_deletes` not set), the association object, e.g. `a.ab`, stays in place. With `AssociationProxy.cascade_scalar_deletes=True`, setting the proxy to None also removes it (`a.ab is None`). Collection-based proxies behave differently: they always remove the association object.
> Sources: orm/extensions/associationproxy.rst:653-682

### B-509dac

> Answer: By default the association object stays in place (`a.ab` remains). It is removed only if `cascade_scalar_deletes=True` is set on the proxy. Collection-based proxies behave differently: their association object is always removed.
> Sources: orm/extensions/associationproxy.rst:653-678

### B-f6eadf

> Answer: By default (`cascade_scalar_deletes` not set), the association object stays in place. With `AssociationProxy.cascade_scalar_deletes` turned on, setting the proxy to None also removes the association object (`a.ab` becomes None). Collection-based proxies behave differently: the association object is always removed, and whether the row is deleted depends on the relationship's cascade setting.
> Sources: orm/extensions/associationproxy.rst:653-682

### B-6b6d4a

> Answer: By default the association object stays in place, so after `a.b = None`, `a.ab` still exists. It is removed only if `AssociationProxy.cascade_scalar_deletes` is set; then `a.ab` becomes None. Collection-based proxies behave differently: they always remove the association object, and whether its row is deleted depends on the relationship's cascade setting.
> Sources: orm/extensions/associationproxy.rst:669-680

### B-71562f

> Answer: By default (no `cascade_scalar_deletes`), the association object (`a.ab`) stays in place. Only with `cascade_scalar_deletes=True` does setting the proxy to None also remove the association object, so `a.ab` becomes None.
> Sources: orm/extensions/associationproxy.rst:663-676

### B-7dae3b

> Answer: The association object stays in place, unless `AssociationProxy.cascade_scalar_deletes=True` is set; then setting the proxy to None removes it too (`a.ab` becomes None). Collection-based proxies behave differently: they always remove the association object.
> Sources: orm/extensions/associationproxy.rst:669-678

## sqlalchemy sa-12

**Question:** We still pass future=True to create_engine from our 1.4 days. Is that a problem in 2.x, or can it stay?

**Reference answer:** It can stay. The parameter is kept for backwards compatibility, but if it is given at all, its value has to be True.

**Expected sources:** core/future.rst

### B-3be7a3

> Answer: It can stay. The `future` parameter on `create_engine` and `Session` is still accepted in 2.x for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-ada83e

> Answer: It can stay. In 2.0 the `future` parameter of `create_engine()` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-f7e512

> Answer: It can stay. In 2.x the `future` parameter of create_engine and Session is still accepted for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-b995a7

> Answer: It can stay. In 2.x the `future` parameter on `create_engine` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-6e7d9b

> Answer: It can stay. In 2.0, `future` on `create_engine()` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-84e785

> Answer: It can stay. In 2.0 the `future` parameter on `create_engine` and `Session` is still accepted for backward compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-987549

> Answer: It can stay. In 2.x the `future` parameter on `create_engine` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-43387d

> Answer: It can stay. In 2.0 the `future` parameter of `create_engine` (and `Session`) is kept for backward compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-423735

> Answer: It can stay. In 2.0 the `future` parameter on create_engine and Session is still accepted for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-12

### B-10a06e

> Answer: It can stay. In 2.0 the `future` parameter on `create_engine` and `Session` is still accepted for backward compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

## sqlalchemy sa-14

**Question:** Which kind of bulk INSERT, UPDATE or DELETE through Session.execute() can't give me rows back with returning()?

**Reference answer:** Bulk UPDATE by primary key, that is update() executed with a list of dictionaries that contain the primary keys. All the other forms support RETURNING.

**Expected sources:** orm/queryguide/dml.rst

### B-639c18

> Answer: "Bulk UPDATE by primary key", meaning `update(Model)` passed with a list of parameter dictionaries. It runs through DBAPI executemany, which usually doesn't return result rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:780-811

### B-e1b8ed

> Answer: "Bulk UPDATE by primary key", i.e. an `update()` run with a list of parameter dictionaries. That list makes the driver use executemany, which usually doesn't return rows. ORM UPDATE and DELETE with custom WHERE criteria do support `returning()`, and bulk INSERT supports RETURNING too.
> Sources: orm/queryguide/dml.rst:802-811, orm/queryguide/dml.rst:1156-1185

### B-0bda48

> Answer: "Bulk UPDATE by primary key", meaning an `update()` run with a list of parameter dictionaries. It uses DBAPI executemany, which usually doesn't return result rows. The older legacy bulk methods, such as `bulk_insert_mappings`, also don't support RETURNING.
> Sources: orm/queryguide/dml.rst:808-811; orm/queryguide/dml.rst:585-593

### B-1ab38c

> Answer: The ORM bulk UPDATE by primary key, where you pass a list of parameter dictionaries. It runs through DBAPI executemany, which normally can't return rows. (The legacy `bulk_insert_mappings` and `bulk_update_mappings` methods also lack RETURNING.)
> Sources: orm/queryguide/dml.rst:808-811, orm/queryguide/dml.rst:585-593

### B-bc7807

> Answer: "Bulk UPDATE by primary key" mode, which means passing `update(Model)` with a list of parameter dictionaries that each contain a full primary key. It uses DBAPI executemany, which normally doesn't return result rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:776-811

### B-eaaf02

> Answer: "Bulk UPDATE by primary key", meaning `update(Entity)` passed to `Session.execute()` together with a list of parameter dictionaries. It uses DBAPI executemany, which normally doesn't return rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:808-811

### B-c3577c

> Answer: The ORM "bulk UPDATE by primary key", meaning `update()` run with a list of parameter dictionaries. It uses DBAPI executemany, which usually doesn't return rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:808-811

### B-401b73

> Answer: The "bulk UPDATE by primary key" mode, where you pass a list of parameter dictionaries. It runs as a DBAPI executemany, which normally doesn't return result rows.
> Sources: orm/queryguide/dml.rst:808-811

### B-b758d5

> Answer: The "bulk UPDATE by primary key" mode, meaning `update(Model)` passed to `Session.execute()` with a list of parameter dictionaries. It runs as executemany, which usually can't return rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:776-811

### B-3b5980

> Answer: The "bulk UPDATE by primary key", i.e. `update()` with a list of parameter dictionaries. It runs through DBAPI executemany, which usually can't return rows. Bulk INSERT and ORM UPDATE/DELETE with custom WHERE criteria do support RETURNING.
> Sources: orm/queryguide/dml.rst:808-811, orm/queryguide/dml.rst:1179-1189

## sqlalchemy sa-15

**Question:** What column type do I get on PostgreSQL when I annotate an attribute as Mapped[Literal['new', 'done']]?

**Reference answer:** VARCHAR, not a native enum type, because native_enum defaults to False for typing.Literal. For a native type you have to supply an explicit sqlalchemy.Enum with a name.

**Expected sources:** orm/declarative_tables.rst

### B-b19561

> Answer: A non-native `Enum`, stored as `VARCHAR`. With `typing.Literal`, `native_enum` defaults to False and no name is generated. To get a PostgreSQL `CREATE TYPE`, declare an explicit `Enum(..., name="...")` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1536-1600

### B-d48add

> Answer: `VARCHAR`. An `Enum` built from a `typing.Literal` defaults to `native_enum=False`, so no type name is generated and no `CREATE TYPE` is used. For a native PostgreSQL enum, give an explicit `sqlalchemy.Enum(..., name="...")` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1598

### B-dbf95a

> Answer: A `Literal` maps to SQLAlchemy `Enum` with `native_enum=False`. No type name is generated, so on PostgreSQL it becomes `VARCHAR`, not a `CREATE TYPE` enum. To get a native PostgreSQL enum, give an explicit `Enum(..., name="...")` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1407-1421, orm/declarative_tables.rst:1536-1580

### B-4aad6c

> Answer: A non-native `Enum`. For `Literal`, `native_enum` defaults to False, so no type name is generated and the column is VARCHAR; there is no CREATE TYPE. A Python `enum.Enum` would get a native PostgreSQL ENUM type instead.
> Sources: orm/declarative_tables.rst:1534-1557

### B-a845c1

> Answer: A non-native `Enum`, which means VARCHAR. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `sqlalchemy.Enum(..., name=...)` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1598

### B-fb7fc4

> Answer: An SQLAlchemy `Enum` with `native_enum=False` by default. No name is generated, so on PostgreSQL the column is `VARCHAR`, not a `CREATE TYPE` enum. To get a native PostgreSQL enum, give an explicit `Enum(..., name=...)`, either in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1460-1580

### B-98764f

> Answer: SQLAlchemy's `Enum` type with `native_enum=False`, so no type name is generated and the column is `VARCHAR`. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `sqlalchemy.Enum(..., name=...)`, either in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1407-1421, orm/declarative_tables.rst:1555-1585

### B-2cdb20

> Answer: A `typing.Literal` maps to `Enum` with `native_enum=False` by default. No type name is generated, so on PostgreSQL you get `VARCHAR`, not `CREATE TYPE`. To get a native PostgreSQL enum, give an explicit `sqlalchemy.Enum(..., name="...")`, either in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1598, orm/declarative_tables.rst:1415-1425

### B-27e67f

> Answer: A non-native `Enum`, stored as `VARCHAR`. For `typing.Literal`, `native_enum` defaults to False and no name is generated. To get a PostgreSQL `CREATE TYPE` enum, you must give an explicit `sqlalchemy.Enum(..., name=...)`, either in `type_annotation_map` or in the mapping.
> Sources: orm/declarative_tables.rst:1415-1425, orm/declarative_tables.rst:1534-1574

### B-510f6d

> Answer: A non-native `Enum`, stored as VARCHAR. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated. If you want a PostgreSQL `CREATE TYPE` enum, put an explicit `Enum(..., name=...)` in the type_annotation_map or in mapped_column.
> Sources: orm/declarative_tables.rst:1534-1561

## sqlalchemy sa-16

**Question:** In our tests the Session is bound to a connection whose outer transaction gets rolled back at the end. How do I set up the Session so that the tested code can call commit() and rollback() without touching that outer transaction?

**Reference answer:** Pass join_transaction_mode="create_savepoint" together with bind=connection. The Session then works with SAVEPOINTs for its own commit and rollback and leaves the external transaction as it was.

**Expected sources:** orm/session_transaction.rst

### B-3fdd98

> Answer: 
> 1. Open a Connection and begin a transaction on it (`self.trans = self.connection.begin()`).
> 2. Create the Session with `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so the tested code can call `commit()` and `rollback()` and the outer transaction stays as it was.
> 3. At teardown, call `session.close()` and then `self.trans.rollback()`. This reverts everything, including commits.
> 
> Since 2.0, no event handlers are needed to reset the nested transaction.
> Sources: orm/session_transaction.rst:636-707

### B-d67c4a

> Answer: Open a Connection, call `connection.begin()`, and create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, and the outer transaction is left as it was, so you can roll it back at the end.
> Sources: orm/session_transaction.rst:651-691

### B-8d2dfd

> Answer: Open a connection, call `connection.begin()`, then create `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN, COMMIT and ROLLBACK, and leaves the outer transaction as it was. At teardown, close the session, roll back the outer transaction and close the connection.
> Sources: orm/session_transaction.rst:636-713

### B-e93d97

> Answer: Open a Connection and begin the outer transaction on it. Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so the outer transaction is left as it was. At teardown, call `session.close()` and then roll back the outer transaction, which undoes everything, including the commits.
> Sources: orm/session_transaction.rst:636-707

### B-774e3d

> Answer:
> 1. Open a connection and start the outer transaction: `trans = connection.begin()`.
> 2. Bind the Session to that connection: `Session(bind=connection, join_transaction_mode="create_savepoint")`.
> 3. The Session's BEGIN/COMMIT/ROLLBACK then use SAVEPOINTs, so the outer transaction is left as it was.
> 4. At teardown, roll back the outer transaction.
> 
> In 2.0 and later you don't need event handlers to reset the nested transaction.
> Sources: orm/session_transaction.rst:640-660, orm/session_transaction.rst:678-691

### B-994278

> Answer: Begin a transaction on the connection, then create the Session with `bind=connection` and `join_transaction_mode="create_savepoint"`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so the outer transaction is left as it was. Roll back the outer transaction in teardown.
> Sources: orm/session_transaction.rst:640-700

### B-33f424

> Answer:
> 1. Open a Connection and call `connection.begin()` to start the outer transaction.
> 2. Create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN, COMMIT and ROLLBACK, so the outer transaction stays as it was.
> 3. At teardown, roll back the outer transaction.
> 
> Since 2.0, no "reset" event handlers are needed.
> Sources: orm/session_transaction.rst:640-700

### B-76e296

> Answer: Bind the Session to the test connection and set `join_transaction_mode="create_savepoint"`, as in `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The tested code's `commit()` and `rollback()` then work on SAVEPOINTs. At teardown, roll back the outer transaction to undo everything.
> Sources: orm/session_transaction.rst:636-699

### B-c611c9

> Answer: Bind the Session to the connection with `join_transaction_mode="create_savepoint"`, for example `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The tested code can then call `commit()` and `rollback()`. In teardown, close the session and roll back the outer transaction with `self.trans.rollback()`, which undoes everything, including commits.
> Sources: orm/session_transaction.rst:636-707

### B-36f03b

> Answer:
> 1. Open a connection and begin the outer transaction: `connection = engine.connect()`, then `trans = connection.begin()`.
> 2. Create the Session bound to that connection with `join_transaction_mode="create_savepoint"`: `Session(bind=connection, join_transaction_mode="create_savepoint")`.
> 
> The Session then uses SAVEPOINTs for its own BEGIN/COMMIT/ROLLBACK, so the code under test can call `commit()` and `rollback()` and the outer transaction stays as it was. At teardown, roll back the outer transaction. Since 2.0, no event handlers are needed to reset the nested transaction.
> Sources: orm/session_transaction.rst:640-691

## sqlalchemy sa-18

**Question:** I added ?mode=ro to the file URL of my SQLite database, but the option seems to be ignored. What is missing?

**Reference answer:** uri=true has to be in the URL as well, for example sqlite:///file:mydb?mode=ro&uri=true. Without it the name is treated as an ordinary filename and options such as mode have no effect.

**Expected sources:** errors.rst

### B-c16b87

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. Without it, the database name is treated as an ordinary filename and the other query arguments have no effect. Options meant for the sqlite3 driver itself can go in `connect_args` instead.
> Sources: errors.rst:307-334

### B-9aa4b9

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI-filename options only when URI filenames are enabled. Without `uri=true`, query arguments the driver doesn't recognize are not added to the SQLite URI filename, and SQLAlchemy warns about them.
> Sources: errors.rst:310-331

### B-22fc44

> Answer: SQLite reads options in the file name only when URI filenames are turned on. With the `sqlite3` driver that means passing `uri=true` to its `connect()` function. Otherwise the pysqlite driver warns that the query string arguments aren't accepted and are ignored.
> Sources: errors.rst:307-338

### B-92845e

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. Without it the database name is treated as an ordinary filename and the extra arguments do nothing. Options meant for the `sqlite3` driver itself can instead go in `connect_args`.
> Sources: errors.rst:307-338

### B-acdab4

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads options in the filename only when URI filenames are enabled. Without `uri=true`, query arguments the driver doesn't recognize are ignored and a warning is issued.
> Sources: errors.rst:307-332

### B-f1338b

> Answer: URI filenames must be turned on. SQLite reads options like `file:mydb?mode=ro` only when URI filenames are enabled, and the `sqlite3` driver needs `uri=true` passed to `connect()` for that. Otherwise pysqlite ignores the query arguments and warns that they "are not accepted … and are being ignored".
> Sources: errors.rst:307-338

### B-bcddb8

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. Without it the database name is treated as an ordinary filename and the query arguments have no effect. Arguments meant for the sqlite3 driver itself can also go through `connect_args`.
> Sources: errors.rst:307-338

### B-cdbbac

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite only reads URI filename options like `mode` when URI filenames are enabled. Without `uri=true`, SQLAlchemy doesn't add unrecognised arguments to the URI filename.
> Sources: errors.rst:310-331

### B-abff20

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads these options only when URI filenames are enabled. Without `uri=true`, query arguments the driver doesn't recognise are not added to the SQLite URI filename.
> Sources: errors.rst:310-331

### B-7ea77f

> Answer: SQLite reads options like `file:mydb?mode=ro` only when URI filenames are enabled. With the `sqlite3` driver, that means `uri=true` must be passed to its `connect()` function. If it isn't, the pysqlite driver ignores those query arguments and warns about it.
> Sources: errors.rst:307-314

## sqlalchemy sa-19

**Question:** We run several asyncio event loops in separate threads. Can they all share a single AsyncEngine?

**Reference answer:** Not with the default pool. To share it anyway, create it with poolclass=NullPool, so that no connection is used more than once.

**Expected sources:** orm/extensions/asyncio.rst

### B-8a3f1f

> Answer: Not with the default pool. If you move an AsyncEngine to another loop, call `AsyncEngine.dispose()` before using it there; otherwise you may get "got Future attached to a different loop" errors. If several loops must share one engine, create it with `poolclass=NullPool` so no connection is used more than once.
> Sources: orm/extensions/asyncio.rst:973-999

### B-b0aa42

> Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If an engine moves from one loop to another, call `AsyncEngine.dispose()` before reusing it, or you may get a "Future attached to a different loop" RuntimeError. If it really must be shared, turn pooling off with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-5a2203

> Answer: Not with the default pool implementation. Don't share one AsyncEngine across event loops. If you move an engine to another loop, call `AsyncEngine.dispose()` before reusing it there; otherwise you can get a `RuntimeError` ("...attached to a different loop"). If the engine really must be shared across loops, disable pooling with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-992

### B-550e49

> Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If an engine moves to another loop, call `AsyncEngine.dispose()` first, or you may get a "Future attached to a different loop" RuntimeError. If the engine really must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-995

### B-1edf07

> Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If an engine moves to another loop, call `AsyncEngine.dispose()` before reusing it, or you may get a `RuntimeError` saying a "Future [is] attached to a different loop". If it really must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-cb68ce

> Answer: Not with the default pool. If an AsyncEngine moves to another event loop, call `AsyncEngine.dispose()` before using it there. Otherwise you may get a RuntimeError ("…attached to a different loop"). If one engine really must be shared between loops, turn off pooling with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-74c443

> Answer: Not with the default pool. To share one engine across event loops, create it with `poolclass=NullPool` so no connection is reused. If you move an engine from one loop to another, call `AsyncEngine.dispose()` before reusing it. Otherwise you may get a `RuntimeError` ("...attached to a different loop").
> Sources: orm/extensions/asyncio.rst:973-995

### B-863de7

> Answer: Not with the default pool. An AsyncEngine should not be shared across event loops. If you move it to another loop, call `AsyncEngine.dispose()` before reusing it; otherwise you may get a "got Future attached to a different loop" RuntimeError. If the engine must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-fd3d1d

> Answer: Not with the default pool. Don't share one AsyncEngine across different event loops. If you move an engine to another loop, call `AsyncEngine.dispose()` before using it there; otherwise you may get a "Future attached to a different loop" RuntimeError. If it really must be shared, turn pooling off with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-380488

> Answer: Not with the default pool. Call `AsyncEngine.dispose()` before reusing an engine on a different loop, otherwise you can get "Future attached to a different loop" errors. If one engine really must be shared across loops, configure it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

## sqlalchemy sa-20

**Question:** If I update rows with session.execute(update(User).where(...)) instead of changing loaded objects, is my version_id_col still checked, and do my before_update listeners run?

**Reference answer:** Neither happens. The version counter is only checked when the Session flushes individual objects, and mapper events such as before_update also run only during a flush.

**Expected sources:** orm/versioning.rst, orm/session_events.rst

### B-ee3978

> Answer: The `before_update` listeners don't run. Mapper persistence events apply only to the Session flush, not to ORM-enabled INSERT/UPDATE/DELETE statements, and the docs say to use `SessionEvents.do_orm_execute` to intercept those.
> 
> For the version counter, the docs don't say directly. My inference: it is probably not checked. The docs describe version_id_col as being updated and checked inside the unit-of-work flush, and ORM-enabled UPDATE/DELETE bypasses the unit of work.
> Sources: orm/session_events.rst:350-363, orm/queryguide/dml.rst:1013-1018, orm/queryguide/dml.rst:1048-1049, orm/declarative_config.rst:199-203

### B-0aacc3

> Answer: Partly documented. Mapper flush events such as `before_update` do **not** run for ORM UPDATE/DELETE with WHERE criteria; they apply only to the Session flush. To intercept these statements, use `SessionEvents.do_orm_execute`. The documents only describe the version_id_col check during unit-of-work flushes and say nothing about it for update() with WHERE.
> Sources: orm/session_events.rst:350-363, orm/declarative_config.rst:199-203

### B-7b0943

> Answer: Neither applies. Versioning works only during `Session.flush()`, because it compares against the in-memory object, and does not apply to multi-row UPDATE or DELETE statements. Flush events such as `before_update` also don't run for ORM-enabled UPDATE and DELETE statements; to intercept those, use `SessionEvents.do_orm_execute`.
> Sources: orm/versioning.rst:14-20, orm/session_events.rst:359-363, orm/queryguide/dml.rst:1013-1050

### B-9cfdc0

> Answer: The documents only partly answer this. ORM-enabled UPDATE and DELETE skip the unit-of-work automation and emit a single statement. To catch these operations with event handlers, the documents say to use `SessionEvents.do_orm_execute`. My inference, not stated in the documents: `before_update` mapper events don't run for these statements. The documents don't say whether `version_id_col` is checked.
> Sources: orm/queryguide/dml.rst:1016-1049

### B-8f841e

> Answer:
> - **Listeners:** No, `before_update` listeners don't run. Mapper-level persistence events apply only to the flush, not to ORM-enabled UPDATE/DELETE. To intercept those statements, use `SessionEvents.do_orm_execute`.
> - **Version check:** The docs never say directly whether `version_id_col` is checked. They do say ORM-enabled UPDATE/DELETE bypass the unit of work, and the versioning feature relies on the unit of work's rowcount checks. So a check is probably not done, but that is my inference.
> 
> Sources: orm/session_events.rst:352-363, orm/queryguide/dml.rst:1013-1049, tutorial/data_update.rst:348-351

### B-ca5145

> Answer: No to both. The version counter applies only to the `Session.flush()` process. It doesn't take effect for multirow UPDATE/DELETE statements, because those don't see the contents of the rows they change. Mapper-level `before_update` and related events apply only to the flush, not to ORM-level INSERT/UPDATE/DELETE statements. To intercept those, use `SessionEvents.do_orm_execute`. (The versioning page names `Query.update()`/`Query.delete()`. Applying the same rule to `session.execute(update(...))` is my inference.)
> Sources: orm/versioning.rst:3-20, orm/session_events.rst:340-365

### B-b952e8

> Answer:
> - **Listeners:** No. `before_update` and the other mapper events only fire during a Session flush, not for ORM-enabled `update()`. To catch those statements, use `SessionEvents.do_orm_execute`.
> - **Version check:** My inference is that `version_id_col` is not checked either. The version counter is updated and checked during the unit-of-work flush, and ORM-enabled UPDATE bypasses the unit of work.
> Sources: orm/session_events.rst:350-363, orm/queryguide/dml.rst:1017-1049, orm/declarative_config.rst:199-212

### B-90ccac

> Answer: The version counter is not checked. Versioning relies on the in-memory copy of each object and only applies during `Session.flush()`, not to multi-row UPDATE statements. ORM-enabled UPDATEs skip the unit of work, and to intercept them the docs say to use `SessionEvents.do_orm_execute`. My inference: the per-object `before_update` mapper events don't run either, but the docs don't say this outright.
> Sources: orm/versioning.rst:14-20, orm/queryguide/dml.rst:1013-1017, orm/queryguide/dml.rst:1048-1049

### B-d86eb0

> Answer: The before_update listeners do not run. Mapper flush events apply only to the Session flush, not to ORM-enabled UPDATE/DELETE. To intercept those statements, use `SessionEvents.do_orm_execute`. On version_id_col, the docs say the counter is updated and checked within the unit-of-work flush, and that ORM-enabled UPDATE bypasses the unit of work. My inference from those two statements is that the version check does not happen; the docs don't say this directly.
> Sources: orm/session_events.rst:350-363, orm/queryguide/dml.rst:1013-1050, orm/declarative_config.rst:199-203

### B-1a075d

> Answer: The docs give no direct statement on either. They say ORM-enabled UPDATE/DELETE bypasses the unit of work automation, and that the version counter is checked inside the unit of work flush. My inference is that neither the version check nor `before_update` happens. To intercept these statements, the docs say to use `SessionEvents.do_orm_execute`.
> Sources: orm/queryguide/dml.rst:1013-1052, orm/declarative_config.rst:199-203

## sqlalchemy sa-21

**Question:** After switching from psycopg2 to psycopg, my INET columns come back as ipaddress objects. How do I get plain strings again?

**Reference answer:** Pass native_inet_types=False to create_engine(). The driver's own conversion is then disabled and only strings are returned, as with psycopg2.

**Expected sources:** dialects/postgresql.rst

### B-7d707c

> Answer: Pass `native_inet_types=False` to `create_engine`. The psycopg, asyncpg and pg8000 dialects then return only strings, as psycopg2 did.
> Sources: dialects/postgresql.rst:369-391

### B-ed5cfe

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return strings, as psycopg2 did. Requires 2.0.18 or later.
> Sources: dialects/postgresql.rst:369-393

### B-e770de

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The parameter was added in 2.0.18. It then returns only strings, like psycopg2 did.
> Sources: dialects/postgresql.rst:369-393

### B-3c6321

> Answer: Pass `native_inet_types=False` to the dialect (as a `create_engine()` parameter). All the supported DBAPIs then return only strings. psycopg and asyncpg return `ipaddress` objects by default, while psycopg2 only sends and receives strings.
> Sources: dialects/postgresql.rst:369-391

### B-abf267

> Answer: Pass `native_inet_types=False` to `create_engine`. All the PostgreSQL DBAPIs then return network types as strings. psycopg and asyncpg return `ipaddress` objects by default.
> Sources: dialects/postgresql.rst:369-391

### B-b74e46

> Answer: Pass `native_inet_types=False` to create_engine. This makes all the PostgreSQL DBAPIs return strings for these network types.
> Sources: dialects/postgresql.rst:369-391

### B-13f004

> Answer: Pass `native_inet_types=False` to `create_engine()`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return plain strings, like psycopg2 did. Added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-1d6f41

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, as psycopg2 did. Setting it to `True` instead raises NotImplementedError on backends that don't fully support conversion (psycopg2, pg8000).
> Sources: dialects/postgresql.rst:369-391

### B-d67c9d

> Answer: Pass `native_inet_types=False` to create_engine, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return strings only, as psycopg2 did.
> Sources: dialects/postgresql.rst:369-386

### B-55f199

> Answer: Pass `native_inet_types=False` to `create_engine`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. This makes psycopg, asyncpg and pg8000 return only strings, as psycopg2 did. The parameter was added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

## sqlalchemy sa-23

**Question:** My relationship has cascade="all, delete" and passive_deletes=True, and the foreign key is ON DELETE CASCADE. When I delete a parent, for which children does the ORM still send its own DELETE?

**Reference answer:** Only for those that are already loaded in the parent's collection. If the collection is not loaded, the ORM emits no DELETE for the children and the database cascade removes their rows.

**Expected sources:** orm/cascades.rst

### B-6d7395

> Answer: Only for children that are currently loaded in the `parent.children` collection. The ORM sends a DELETE for each of those. If the collection is not loaded, no SELECT or DELETE is sent for the children. The database's ON DELETE CASCADE deletes those rows after the parent's DELETE.
> Sources: orm/cascades.rst:436-461

### B-cccb55

> Answer: The ORM only sends DELETE for child rows that are already loaded in the Session. It leaves unloaded collections to the database's ON DELETE CASCADE and doesn't SELECT them. For many-to-many, the docs say the ORM still loads `Parent.children`, deletes the association rows, and then sends DELETE for each child it loaded.
> Sources: orm/cascades.rst:521-529, orm/cascades.rst:604-623

### B-be1344

> Answer: Only for children that are **already loaded** in the `parent.children` collection. The ORM sends a DELETE for each of them. Unloaded children aren't selected or deleted by the ORM; the database's ON DELETE CASCADE removes them. For the many-to-many version, the ORM loads `Parent.children` if needed and sends a DELETE for each of those children.
> Sources: orm/cascades.rst:436-455, orm/cascades.rst:600-620

### B-4cb947

> Answer: Only for the children already loaded in `parent.children`. If the collection isn't loaded, the ORM sends no DELETEs and no SELECT for the children. It then deletes the parent, and the database's ON DELETE CASCADE removes the remaining child rows.
> Sources: orm/cascades.rst:436-461

### B-6be892

> Answer: Only for children that are already loaded in the `parent.children` collection. The ORM emits a DELETE for each of them. If the collection isn't loaded, the ORM emits no DELETE and no SELECT, and the database's ON DELETE CASCADE removes those rows.
> Sources: orm/cascades.rst:436-457

### B-657272

> Answer: Only for child objects already loaded in the Session. With `passive_deletes`, the ORM sends DELETE for rows already present in the Session and leaves unloaded collections to the database's ON DELETE CASCADE, without loading them first. The many-to-many example differs: there the parent's collection is loaded with a SELECT if it isn't already, and each of those children is deleted. Setting `passive_deletes="all"` turns off the ORM's setting of foreign keys to NULL on children.
> Sources: orm/cascades.rst:473-542, orm/cascades.rst:604-623

### B-251f36

> Answer: Only for children that are currently loaded in `parent.children`; the ORM emits a DELETE for each of them. If the collection isn't loaded, no DELETEs are sent for children and no SELECT is run to load them. The database's ON DELETE CASCADE removes the remaining child rows after the parent's DELETE.
> Sources: orm/cascades.rst:415-461

### B-7e7618

> Answer: Only for children that are currently loaded in the `parent.children` collection: the ORM emits a DELETE for each of them. If the collection isn't loaded, the ORM emits no child DELETEs and, because of `passive_deletes`, no SELECT either. It then deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
> Sources: orm/cascades.rst:439-461

### B-7ab387

> Answer: Only for the children that are **currently loaded** in `parent.children`. The ORM sends a DELETE for each of those. If the collection isn't loaded, it sends no DELETE for children (and no SELECT, because of `passive_deletes`). It then deletes the parent row, and the database's ON DELETE CASCADE removes the rest.
> Sources: orm/cascades.rst:439-460

### B-673b98

> Answer: In the many-to-many example, the ORM still sends DELETEs for each `Child` loaded from `Parent.children`. If that collection isn't loaded, it first SELECTs it. It also deletes the parent's rows in the association table. Because of `passive_deletes=True`, it skips the SELECTs on each child's `Child.parents` collection.
> Sources: orm/cascades.rst:600-623

## sqlalchemy sa-24

**Question:** Which options of Identity() can I actually use on SQL Server?

**Reference answer:** Only start and increment; all other parameters are ignored on SQL Server.

**Expected sources:** core/defaults.rst

### B-737522

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
> Sources: core/defaults.rst:784-795

### B-f4c62e

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
> Sources: core/defaults.rst:784-804

### B-6c223f

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
> Sources: core/defaults.rst:784-797

### B-0d4cde

> Answer: Only `start` and `increment`. SQL Server uses its own syntax, and all other Identity options are ignored.
> Sources: core/defaults.rst:784-793

### B-c3f41e

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
> Sources: core/defaults.rst:784-793

### B-6fd5d4

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
> Sources: core/defaults.rst:784-793

### B-32f0e9

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
> Sources: core/defaults.rst:784-793

### B-87a93d

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other `Identity()` parameters.
> Sources: core/defaults.rst:784-793

### B-b40dd6

> Answer: Only `start` and `increment`. MSSQL uses a custom syntax and ignores all other Identity options.
> Sources: core/defaults.rst:784-797

### B-c42799

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
> Sources: core/defaults.rst:784-794

## sqlalchemy sa-25

**Question:** Does selectinload work for models that have a composite primary key?

**Reference answer:** Yes, except on databases that do not support tuples with IN, where the query fails with a database error. That currently means SQL Server (and very old SQLite versions).

**Expected sources:** orm/queryguide/relationships.rst

### B-a377ab

> Answer: Yes, but with composite keys it uses the tuple form of IN (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server doesn't support that, and SQLite needs version 3.15 or newer. SQLAlchemy doesn't check this in advance: on a backend without tuple IN, the database returns an error straight away.
> Sources: orm/queryguide/relationships.rst:836-846, orm/queryguide/relationships.rst:973-980

### B-84ed76

> Answer: Yes, but only on databases that support the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so an unsupported database simply returns an error.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:835-846

### B-04b86e

> Answer: Yes, but it needs "tuple IN" (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server doesn't support this, and SQLite needs version 3.15 or newer. SQLAlchemy doesn't check support in advance, so an unsupported database returns an error right away. All other included backends support it.
> Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:835-846, orm/queryguide/relationships.rst:972-979

### B-a85468

> Answer: Yes, with limits. With a composite primary key it uses the tuple form `WHERE (a, b) IN ((?, ?), ...)`, which SQL Server doesn't support and SQLite supports only from version 3.15. SQLAlchemy doesn't check this in advance; an unsupported database returns an error right away.
> Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:836-848, orm/queryguide/relationships.rst:965-980

### B-8dea10

> Answer: Yes, if the backend supports "tuple IN" syntax, for example `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs at least version 3.15. SQLAlchemy doesn't check this in advance, so an unsupported backend raises an error straight away. On SQL Server, subqueryload can still be used for this case.
> Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:836-843, orm/queryguide/relationships.rst:861-864

### B-eed58e

> Answer: Yes, but it uses the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support this, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check support in advance, so on an unsupported database the query fails immediately with an error.
> Sources: orm/queryguide/relationships.rst:747-751; orm/queryguide/relationships.rst:835-846

### B-8c4952

> Answer: Yes, but with a composite primary key selectinload uses the "tuple IN" form. That isn't supported on SQL Server and needs SQLite 3.15 or later. SQLAlchemy doesn't check this ahead of time, so on an unsupported database you get an error immediately.
> Sources: orm/queryguide/relationships.rst:836-845, orm/queryguide/relationships.rst:973-980

### B-0dd036

> Answer: Yes, but only where the database supports "tuple IN" (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server doesn't support it, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so on an unsupported database the query fails immediately with an error.
> Sources: orm/queryguide/relationships.rst:836-845, orm/queryguide/relationships.rst:973-980

### B-72fe35

> Answer: Yes, with one exception: on backends without "tuple IN" support, currently SQL Server and very old SQLite versions, composite primary keys are its main limitation. All other included backends support it.
> Sources: orm/queryguide/relationships.rst:973-980

### B-3f6324

> Answer: Yes, but only on databases that support tuple IN, because it uses `WHERE (a, b) IN ((?, ?), ...)`. That form doesn't work on SQL Server and needs SQLite 3.15 or later. SQLAlchemy doesn't check this beforehand; an unsupported database returns an error right away.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:834-846

## sqlalchemy sa-08

**Question:** My JSON column is wrapped with MutableDict.as_mutable(). Will the ORM also notice when I change a value inside a nested dictionary?

**Reference:** not in the documents.

### B-00eb96

> Answer: Partly documented. The docs say that without the mutable extension, in-place changes are not detected. They recommend `MutableDict.as_mutable()` so that changes like `obj.json_value["key"] = ...` are tracked. They say nothing either way about changes inside nested dictionaries.
> Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:8-32

## sqlalchemy sa-02

**Question:** Which dialect package do I need to connect to IBM Netezza from SQLAlchemy 2.1?

**Reference answer:** nzalchemy, but at the moment it supports only the 1.3.x series of SQLAlchemy, so it does not cover 2.1.

**Expected sources:** dialects/index.rst

### B-56fe65

> Answer: Use the external dialect `nzalchemy`. It is listed as "IBM Netezza Performance Server [1]" in the external dialects table. I didn't read what footnote [1] says.
> Sources: dialects/index.rst:111-116

### B-1d8d6e

> Answer: An external dialect: `nzalchemy` (https://pypi.org/project/nzalchemy/), listed for "IBM Netezza Performance Server".
> Sources: dialects/index.rst:110-115, dialects/index.rst:160-168

## node-api na-09

**Question:** How does the cluster module distribute incoming connections by default, and is it the same on every OS?

**Reference answer:** Round-robin (SCHED_RR) everywhere except Windows, where scheduling is left to the OS.

**Expected sources:** cluster.md

### B-f4c4ff

> Answer: By default it uses round-robin: the primary process accepts connections and spreads them across the workers. It is not the same on every OS. Round-robin (`SCHED_RR`) is the default everywhere except Windows. The alternative, `SCHED_NONE`, leaves distribution to the operating system. The policy is a global setting and is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
> Sources: cluster.md:90-105, cluster.md:879-892

### B-52bbcf

> Answer: By default the cluster module uses round-robin (`SCHED_RR`): the primary process accepts connections and hands them to the workers in turn, with some built-in logic to avoid overloading a worker. It is not the same on every OS. Windows is the exception, and it will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
> Sources: cluster.md:90-105; cluster.md:879-892

### B-6cba5d

> Answer: By default the cluster module uses round-robin (`SCHED_RR`): the primary process listens on the port, accepts connections and spreads them across the workers. This is the default on every OS except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The other policy, `SCHED_NONE`, leaves distribution to the OS. The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
> Sources: cluster.md:879-892, cluster.md:90-105

### B-0607a8

> Answer: The default is round-robin (`SCHED_RR`) on every OS except Windows, where distribution is left to the OS (`SCHED_NONE`). Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
> Sources: cluster.md:885-896

### B-c0802f

> Answer: By default it uses round-robin (`SCHED_RR`) on every OS except Windows. On Windows the operating system distributes connections (`SCHED_NONE`). Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
> Sources: cluster.md:879-896

### B-cfab61

> Answer: The default is round-robin (`SCHED_RR`) on all operating systems except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance hit. The alternative is `SCHED_NONE`, which leaves distribution to the OS. You can also set the policy with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
> Sources: cluster.md:879-896

### B-ffc3c0

> Answer: By default, cluster uses round-robin: the primary process accepts connections and spreads them across workers, with some logic to avoid overloading a worker. This is the default on every platform except Windows. The other method is for the primary to create the listen socket and send it to workers, which then accept connections directly. In practice that method can be very unbalanced.
> Sources: cluster.md:98-115

### B-8ce090

> Answer: The default is round-robin (`SCHED_RR`) on all operating systems except Windows, so it is not the same everywhere. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance cost. The other option is `SCHED_NONE`, which leaves distribution to the OS. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `.setupPrimary()` is called, whichever comes first.
> Sources: cluster.md:879-896

### B-bb691f

> Answer: By default it uses round-robin. The primary process accepts connections and hands them to the workers in turn, with some built-in logic to avoid overloading a worker. This (`SCHED_RR`) is the default on every OS except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The other policy, `SCHED_NONE`, leaves distribution to the operating system. `cluster.schedulingPolicy` is effectively frozen once the first worker is spawned or `.setupPrimary()` is called.
> Sources: cluster.md:90-105, cluster.md:879-892

### B-1f596e

> Answer: By default it uses round-robin (`cluster.SCHED_RR`). The primary process accepts connections and spreads them across the workers, with some built-in logic to avoid overloading a worker. It is not the same on every OS: round-robin is the default everywhere except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance cost. The other policy is `SCHED_NONE`: the primary sends the listen socket to the workers, which accept connections directly. In practice this tends to spread load unevenly. The policy is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
> Sources: cluster.md:879-892, cluster.md:90-116

## node-api na-10

**Question:** Does util.parseArgs fail when it sees an option I did not declare?

**Reference answer:** Yes by default: strict defaults to true, so unknown arguments or wrong types throw.

**Expected sources:** util.md

### B-d7fdc9

> Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument that is not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
> Sources: util.md:1508-1516, errors.md:2418-2429

### B-9ba6da

> Answer: Yes, by default. `strict` defaults to `true`, so an undeclared argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
> Sources: util.md:1509-1512, errors.md:2426-2429

### B-3481a9

> Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
> Sources: util.md:1509-1512; errors.md:2418-2429

### B-58334f

> Answer: Yes, by default. `strict` defaults to `true`, and with strict on, an argument that isn't configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when a value doesn't match the configured `type`. Set `strict: false` to avoid the error.
> Sources: util.md:1509-1516, errors.md:2418-2429

### B-cb4192

> Answer: Yes, by default. `strict` defaults to `true`, and it then throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` for any argument not configured in `options`. With `strict: false` it does not throw. Positionals are allowed by default only when `strict` is `false`.
> Sources: util.md:1509-1516, errors.md:2418-2429

### B-3cce8c

> Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when an argument does not match its configured `type`. Setting `strict: false` turns these errors off.
> Sources: util.md:1509-1512, errors.md:2418-2429

### B-6f308f

> Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws for values that don't match the configured `type`. Set `strict: false` to stop these errors.
> Sources: util.md:1509-1512; errors.md:2426-2427

### B-0c11ad

> Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when an argument does not match the `type` configured in `options`. With `strict: false`, it does not throw.
> Sources: util.md:1509-1512, errors.md:2418-2429

### B-5f2940

> Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
> Sources: util.md:1509-1515, errors.md:2418-2429

### B-a1c636

> Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. It also throws when a value doesn't match the configured `type`. With `strict: false` it does not throw.
> Sources: util.md:1509-1516; errors.md:2418-2427

## node-api na-11

**Question:** Which file open flag appends but refuses to open an existing path?

**Reference answer:** 'ax' (append) and 'ax+' (read and append) fail if the path exists.

**Expected sources:** fs.md

### B-f1a8ce

> Answer: Use `'ax'`, which is like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending.
> Sources: fs.md:8281-8300

### B-eac976

> Answer: `'ax'`, which is like `'a'` but fails if the path exists. There is also `'ax+'`, which is like `'a+'` but fails if the path exists. The exclusive flag may not work on network file systems.
> Sources: fs.md:8286-8294, fs.md:8337-8340

### B-95ba11

> Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending.
> Sources: fs.md:8281-8295

### B-9a5691

> Answer: `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` is the read-and-append version, and it also fails if the path exists.
> Sources: fs.md:8281-8300

### B-348758

> Answer: `'ax'`: like `'a'` (append), but it fails if the path exists. `'ax+'` is the same but also opens for reading.
> Sources: fs.md:8281-8294

### B-65123b

> Answer: `'ax'` is like `'a'` (append) but fails if the path exists. `'ax+'` is the same for reading and appending.
> Sources: fs.md:8281-8300

### B-8f6c4c

> Answer: `'ax'` is like `'a'` (append) but fails if the path exists. `'ax+'` is the same for reading and appending.
> Sources: fs.md:8281-8300

### B-2eb600

> Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag may not work on network file systems.
> Sources: fs.md:8283-8297; fs.md:8337-8340

### B-9bec08

> Answer: `'ax'` works like `'a'` (append, creating the file if needed) but fails if the path exists. `'ax+'` is the same for reading and appending.
> Sources: fs.md:8286-8295

### B-640b93

> Answer: `'ax'`: like `'a'` (append, create if missing) but fails if the path exists. `'ax+'` does the same for read and append. The exclusive flag may not work on network file systems.
> Sources: fs.md:8283-8295; fs.md:8337-8340

## node-api na-13

**Question:** Which dns convenience function returns certificate authority authorization records?

**Reference answer:** dns.resolveCaa() (rrtype CAA).

**Expected sources:** dns.md

### B-8d5819

> Answer: `dns.resolveCaa(hostname, callback)` returns them, and the promise version is `dnsPromises.resolveCaa(hostname)`. Both resolve CAA (certification authority authorization) records.
> Sources: dns.md:606-615; dns.md:1301-1307

### B-48f5a6

> Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve `CAA` records for the hostname.
> Sources: dns.md:592-615, dns.md:1293-1307

### B-ac1dcd

> Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves `CAA` records.
> Sources: dns.md:611-615, dns.md:1293-1307

### B-a1fb61

> Answer: `dns.resolveCaa(hostname, callback)` returns the CAA records. The promise version is `dnsPromises.resolveCaa(hostname)`. The same records are available with `dns.resolve(hostname, 'CAA')`.
> Sources: dns.md:592-615, dns.md:1293-1307, dns.md:432-437

### B-83567e

> Answer: `dns.resolveCaa(hostname, callback)`, or the promise version `dnsPromises.resolveCaa(hostname)`. Both resolve `CAA` records into an array of objects such as `{critical: 0, iodef: ...}` or `{critical: 128, issue: ...}`.
> Sources: dns.md:592-615, dns.md:1293-1307

### B-f13358

> Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It returns CAA records such as `{critical, iodef|issue}`.
> Sources: dns.md:592-615; dns.md:1293-1307

### B-74dff7

> Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves `CAA` records.
> Sources: dns.md:606-615, dns.md:1301-1307

### B-a950b2

> Answer: `dns.resolveCaa()`. The promises API version is `dnsPromises.resolveCaa()`. Both match rrtype `'CAA'`.
> Sources: dns.md:432-437, dns.md:1194-1199

### B-805507

> Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
> Sources: dns.md:611-615; dns.md:1293-1307

### B-b0cbe9

> Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves CAA records for the hostname.
> Sources: dns.md:611-615, dns.md:1293-1307

## node-api na-17

**Question:** If I set the old-generation heap limit for a Worker and also pass --max-old-space-size, which one wins?

**Reference answer:** The command-line flag --max-old-space-size overrides resourceLimits.maxOldGenerationSizeMb.

**Expected sources:** worker_threads.md

### B-7e4366

> Answer: The command-line `--max-old-space-size` wins: if it is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in a Worker's `execArgv`.
> Sources: worker_threads.md:1143-1150, worker_threads.md:1177-1184

### B-a6e1f5

> Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
> Sources: worker_threads.md:1177-1182

### B-324fb5

> Answer: `--max-old-space-size` wins. If it is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
> Sources: worker_threads.md:1180-1182

### B-dcb632

> Answer: `--max-old-space-size` wins: if it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note also that V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
> Sources: worker_threads.md:1148-1152; worker_threads.md:1175-1187

### B-c2288e

> Answer: The command-line `--max-old-space-size` wins. It overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
> Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1189

### B-c4b9ad

> Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
> Sources: worker_threads.md:1177-1184, worker_threads.md:1143-1150

### B-832fa9

> Answer: The command-line `--max-old-space-size` wins: if it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported in a Worker's own `execArgv`.
> Sources: worker_threads.md:1175-1185, worker_threads.md:1148-1152

### B-c4b5e0

> Answer: `--max-old-space-size` wins. If that command-line option is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
> Sources: worker_threads.md:1177-1184

### B-5212b9

> Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
> Sources: worker_threads.md:1148-1152, worker_threads.md:1180-1182

### B-2ca3c4

> Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options like `--max-old-space-size` are not supported in a Worker's `execArgv`.
> Sources: worker_threads.md:1180-1182; worker_threads.md:1148-1152

## node-api na-18

**Question:** Why is checking with fs.exists before opening a file discouraged?

**Reference answer:** It introduces a race condition between check and use; open directly and handle the error. fs.access() is preferred for existence checks.

**Expected sources:** fs.md

### B-96d7b5

> Answer: It creates a race condition, because another process may change the file between the check and the `open`/`readFile`/`writeFile` call. Open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; use `fs.stat()` or `fs.access()` instead.
> Sources: fs.md:2728; fs.md:2754-2782

### B-545c1d

> Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. Also, `fs.exists` is deprecated (use `fs.stat()` or `fs.access()`), and its callback is inconsistent with other Node callbacks because it gets only a boolean.
> Sources: fs.md:2728-2760

### B-e18039

> Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists()` is also deprecated; use `fs.stat()` or `fs.access()` instead.
> Sources: fs.md:2711-2728, fs.md:2754-2758

### B-31883a

> Answer: It creates a race condition, because other processes may change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it doesn't exist. The same advice applies to `fs.access()`.
> Sources: fs.md:2754-2770, fs.md:1984-1996

### B-2aed32

> Answer: It creates a race condition, because another process may change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist.
> Sources: fs.md:2754-2770

### B-e0773c

> Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it doesn't exist.
> Sources: fs.md:2754-2758

### B-cef2b1

> Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Open, read or write the file directly and handle the error if it doesn't exist. Also, `fs.exists` is deprecated (use `fs.stat()` or `fs.access()`), and its callback has an unusual signature: one boolean and no `err` argument.
> Sources: fs.md:2728; fs.md:2745-2758

### B-544b7b

> Answer: It creates a race condition, because other processes may change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist.
> Sources: fs.md:2754-2770

### B-df8e7a

> Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist.
> Sources: fs.md:2754-2759

### B-ab5f90

> Answer: It creates a race condition, because another process may change the file between the check and the `open`/`readFile`/`writeFile` call. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated in favour of `fs.stat()` or `fs.access()`.
> Sources: fs.md:2711-2728, fs.md:2754-2758

## node-api na-16

**Question:** When does Buffer.allocUnsafe take memory from the shared pool, and how big is that pool by default?

**Reference answer:** Only for sizes below half of Buffer.poolSize (default 8192 bytes, so below 4 KiB); Buffer.alloc never uses the pool.

**Expected sources:** buffer.md

### B-ff6286

> Answer: `Buffer.allocUnsafe()` takes memory from the pre-allocated internal pool only when `size` is less than `Buffer.poolSize >>> 1` (half of `Buffer.poolSize`, rounded down). The general section puts it as "less than or equal to half" and says such buffers *may* come from the pool. `allocUnsafeSlow()` never uses the pool. The default pool size does not appear in the passages I read.
> Sources: buffer.md:826-838, buffer.md:5477-5483

## go-docs go-01

**Question:** Can I write a conditional expression like cond ? a : b in Go, and what should I use instead?

**Reference answer:** No ?: operator; use an if/else statement assigning the variable.

**Expected sources:** doc/faq.md

### B-5e2329

> Answer: No. Go has no `?:` ternary operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left it out because they had seen it used too often to build hard-to-read expressions, and a language needs only one conditional control flow construct.
> Sources: doc/faq.md:1520-1540

### B-0336aa

> Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left it out because they had seen it used too often to build impenetrably complex expressions, and the `if-else` form, though longer, is clearer.
> Sources: doc/faq.md:1520-1540

### B-1c6f85

> Answer: No. Go has no ternary (`?:`) operator. Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
> Sources: doc/faq.md:1524-1540

### B-6b268f

> Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because it was often used to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
> Sources: doc/faq.md:1524-1540

### B-c1b968

> Answer: No. Go has no ternary (`?:`) operator. Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
> Sources: doc/faq.md:1524-1540

### B-572fe3

> Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build impenetrably complex expressions, and a language needs only one conditional control-flow construct.
> Sources: doc/faq.md:1520-1540

### B-c12afc

> Answer: No. Go has no `?:` ternary operator. Write an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build very hard-to-read expressions, and a language needs only one conditional control-flow construct.
> Sources: doc/faq.md:1520-1540

### B-86f59d

> Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer.
> Sources: doc/faq.md:1524-1540

### B-a67a6b

> Answer: No. Go has no `?:` ternary operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left it out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer.
> Sources: doc/faq.md:1520-1540

### B-3a87b1

> Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer.
> Sources: doc/faq.md:1524-1540

## go-docs go-02

**Question:** What is the guideline for sharing data between goroutines?

**Reference answer:** Do not communicate by sharing memory; share memory by communicating (use channels).

**Expected sources:** doc/effective_go.html, doc/faq.md

### B-3f4af9

> Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
> Sources: doc/effective_go.html:1557; doc/faq.md:1306

### B-6336c0

> Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
> Sources: doc/effective_go.html:1557; doc/faq.md:1306

### B-dd4bc9

> Answer: Follow the Go proverb "Do not communicate by sharing memory. Instead, share memory by communicating." Use goroutines and channels, and structure the program so that only one goroutine at a time is responsible for a particular piece of data.
> Sources: doc/faq.md:1297-1306

### B-dc8712

> Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." The FAQ points to the Share Memory By Communicating code walk and its article for a detailed discussion.
> Sources: doc/faq.md:1306-1310; doc/effective_go.html:1557

### B-92a98d

> Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
> Sources: doc/effective_go.html:1557; doc/faq.md:1306

### B-aa5280

> Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." Pass shared values around on channels, so only one goroutine has access to a value at any given time. For example, you can structure the program so that only one goroutine at a time is responsible for a given piece of data. For simple low-level cases, mutexes and atomics are also available.
> Sources: doc/faq.md:1297-1306; doc/effective_go.html:1549-1555

### B-a2afc8

> Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." Use goroutines and channels, and structure the program so that only one goroutine at a time is responsible for a particular piece of data.
> Sources: doc/faq.md:1297-1306

### B-a52d3f

> Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." For higher-level coordination, use goroutines and channels. For example, you can structure the program so that only one goroutine at a time is responsible for a particular piece of data.
> Sources: doc/faq.md:1297-1306

### B-de5e3b

> Answer: Follow the Go proverb "Do not communicate by sharing memory. Instead, share memory by communicating." Use goroutines and channels, and structure the program so that only one goroutine at a time is responsible for a given piece of data.
> Sources: doc/faq.md:1297-1306

### B-e685cb

> Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any given time. Data races then cannot occur, by design.
> Sources: doc/effective_go.html:1555-1557; doc/faq.md:1306

## go-docs go-10

**Question:** What is the default GOTOOLCHAIN setting and which go.mod directive suggests a minimum toolchain?

**Reference answer:** auto, which enables toolchain switching; the toolchain directive (added in Go 1.21).

**Expected sources:** doc/toolchain.md, doc/go1.21.md

### B-206106

> Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod declares a suggested toolchain. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. The `go` line sets the minimum required Go version.
> Sources: doc/toolchain.md:20-33, 47-60; doc/modules/gomod-ref.md:221-227

### B-1b960b

> Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `go` line in go.mod sets the minimum required Go version. The `toolchain` line sets a preferred toolchain and takes precedence over the `go` line when the go command picks a toolchain. If you want the toolchain switching for minimums, that is the `go` line; if you mean the suggested toolchain, it is the `toolchain` line.
> Sources: doc/toolchain.md:13-50, doc/toolchain.md:52-60

### B-09a21b

> Answer: The default `GOTOOLCHAIN` is `auto`, which turns on toolchain switching. The form `<name>+auto` (e.g. `go1.21.3+auto`) sets the starting default and still allows switching to a newer one. The `toolchain` line in go.mod suggests the toolchain, alongside the `go` line. Setting `GOTOOLCHAIN` explicitly can override both lines.
> Sources: doc/toolchain.md:47-60

## go-docs go-11

**Question:** Is profile-guided optimization on by default, and where does the go command look for the profile?

**Reference answer:** Since Go 1.21 -pgo=auto uses default.pgo in the main package directory; before 1.21 PGO had to be enabled explicitly.

**Expected sources:** doc/pgo.md

### B-189bd3

> Answer: Yes, since Go 1.21. `-pgo` defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if it is there. In Go 1.20, PGO was a preview, and `-pgo=auto` had to be requested explicitly with a single main package.
> Sources: doc/go1.21.md:178-189; doc/go1.21.md:258-267; doc/go1.20.md:151-161

### B-b15295

> Answer: Yes, since Go 1.21 the `-pgo` flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if it is there. In Go 1.20, PGO was a preview and you had to opt in with `-pgo`.
> Sources: doc/go1.21.md:178-189, doc/go1.21.md:258-267, doc/go1.20.md:151-161

### B-36fd3d

> Answer: Yes, since Go 1.21. `-pgo` now defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it for profile-guided optimization. PGO was a preview in Go 1.20. Most programs gain 2–7%.
> Sources: doc/go1.21.md:178-187; doc/go1.21.md:260-268

### B-4f3252

> Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, and the go command uses a file named `default.pgo` in the main package's directory if one is there. Go 1.20 had PGO as a preview, where `-pgo=auto` required a single main package.
> Sources: doc/go1.21.md:178-189, doc/go1.21.md:259-267, doc/go1.20.md:151-161

### B-84ab40

> Answer: Yes, since Go 1.21: `-pgo` now defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if present. In Go 1.20 it was a preview and needed `-pgo=auto` set explicitly with a single main package.
> Sources: doc/go1.21.md:178-189, doc/go1.21.md:258-268, doc/go1.20.md:151-161

### B-0c0f56

> Answer: Yes, from Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it to enable PGO for that program.
> Sources: doc/go1.21.md:181-187, 260-268

### B-319801

> Answer: Yes, since Go 1.21, where the `-pgo` build flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if present. `-pgo=off` turns PGO off. In Go 1.20, PGO was a preview and `-pgo=auto` had to be given explicitly.
> Sources: doc/go1.21.md:180-187, 260-268; doc/go1.20.md:152-162

### B-acb338

> Answer: Yes, since Go 1.21. PGO is on by default for binaries that have a `default.pgo` profile in the main package's directory. PGO was a preview in Go 1.20. Most programs improve by about 2–7%.
> Sources: doc/go1.21.md:260-268

### B-fa48e7

> Answer: Yes, since Go 1.21: the `-pgo` flag defaults to `-pgo=auto`. In that mode the go command uses a file named `default.pgo` in the main package's directory, if one exists. In Go 1.20 you had to ask for `-pgo=auto`, and it required a single main package.
> Sources: doc/go1.21.md:178-187, doc/go1.20.md:151-161

## go-docs go-14

**Question:** Does a beta pre-release version of a module promise backward compatibility?

**Reference answer:** No: pre-release versions carry no stability guarantees.

**Expected sources:** doc/modules/version-numbers.md

### B-c02408

> Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like alpha or beta and carries no stability guarantees.
> Sources: doc/modules/version-numbers.md:70-80

### B-2570d0

> Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a pre-release milestone like alpha or beta and carries no stability guarantees. The module reference adds that versions with a pre-release suffix are unstable and not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
> Sources: doc/modules/version-numbers.md:73-77; ref/mod.md:130-133

### B-4e9f12

> Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees.
> Sources: doc/modules/version-numbers.md:70-80

### B-4b8885

> Answer: No. A version with a pre-release suffix (for example `v1.5.0-beta`) is unstable and is not subject to compatibility requirements, so it may not be compatible with `v1.5.0`. Only a stable major release guarantees backward compatibility.
> Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:70-75

### B-8f7442

> Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees.
> Sources: doc/modules/version-numbers.md:70-80

### B-1a676d

> Answer: No. A pre-release such as `vx.x.x-beta.2` carries no stability guarantees, and unstable versions are not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
> Sources: doc/modules/version-numbers.md:73-79; doc/modules/release-workflow.md:99-104; ref/mod.md:130-133

### B-48ed61

> Answer: No. A version with a pre-release suffix (or major version 0) counts as unstable and has no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
> Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:28-33, 73-75

### B-cc6f7b

> Answer: No. A version with a pre-release suffix (such as `-beta`) is unstable and has no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
> Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:73-75

### B-23a9f2

> Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees.
> Sources: doc/modules/version-numbers.md:70-80

### B-7f8e1b

> Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees.
> Sources: doc/modules/version-numbers.md:70-80

## go-docs go-15

**Question:** Which directive keywords may appear in a go.mod file?

**Reference answer:** module, go, require, replace, exclude, retract (plus toolchain, godebug and others in newer versions).

**Expected sources:** ref/mod.md

### B-655283

> Answer: The "Lexical elements" section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. Other parts of the same reference also describe more directives. The go.mod grammar includes `tool` and `ignore`, and there are separate sections for the `toolchain` and `godebug` directives.
> Sources: ref/mod.md:397-401, 471-485, 629-634, 654-677

### B-608c9e

> Answer: The lexical-elements section of the reference lists the keywords `module`, `go`, `require`, `replace`, `exclude` and `retract`. The grammar in the same document also includes `tool` and `ignore` directives. The document separately describes `toolchain` and `godebug` directives.
> Sources: ref/mod.md:395-401, ref/mod.md:469-488, ref/mod.md:627-637, ref/mod.md:1379-1384

### B-e5e6a9

> Answer: The go.mod lexical section lists these keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also describes a separate `toolchain` directive.
> Sources: ref/mod.md:395-401, ref/mod.md:627-637

### B-06e537

> Answer: The reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. Other pages also describe a `toolchain` line in go.mod.
> Sources: ref/mod.md:395-401, doc/toolchain.md:13-16

### B-ae96c6

> Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`.
> Sources: ref/mod.md:395-401

### B-bb1c6e

> Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`. ref/mod.md also documents a separate `toolchain` directive.
> Sources: ref/mod.md:397-401, 629-650

### B-f8e130

> Answer: The allowed keywords listed are `module`, `go`, `require`, `replace`, `exclude` and `retract`.
> Sources: ref/mod.md:397-398, ref/mod.md:339-353

### B-7db13e

> Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`.
> Sources: ref/mod.md:397-398

### B-5cf387

> Answer: The lexical elements section of the reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a `toolchain` directive in its own section.
> Sources: ref/mod.md:395-398; ref/mod.md:627-637

### B-bcbdac

> Answer: The lexical-elements section of the Go Modules Reference lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same documentation also describes `toolchain`, `godebug` and `ignore` directives for go.mod, so that keyword list is not complete.
> Sources: ref/mod.md:383-416; ref/mod.md:654-677, 756-782; doc/modules/gomod-ref.md:221-227, 673-677

## go-docs go-16

**Question:** What does the go command do when the first module proxy has no module for a package?

**Reference answer:** It tries the next GOPROXY entry; if none are left it reports an error.

**Expected sources:** ref/mod.md

### B-59e416

> Answer: It depends on the separator after that proxy in `GOPROXY`. After a comma, the go command moves to the next source only if the proxy returns 404 (Not Found) or 410 (Gone). After a pipe (`|`), it moves on after any error, including timeouts. Any other error status after a comma stops the fallback. The default is `https://proxy.golang.org,direct`, so after the public proxy the command downloads straight from the module's repository.
> Sources: ref/mod.md:2895-2906, ref/mod.md:3713-3740; doc/modules/managing-dependencies.md:560-568

### B-cfffb4

> Answer: The go command contacts each proxy in the `GOPROXY` list in order. A proxy signals that it does not have the module with a 404 (Not Found) or 410 (Gone) response. If the proxy URL is followed by a comma, the go command moves on to the next URL after a 404 or 410; any other error is terminal. If it is followed by a pipe (`|`), the go command moves on after any error.
> Sources: ref/mod.md:4467-4480

### B-70bbea

> Answer: It depends on the separator after the proxy URL in `GOPROXY`. After a comma, the go command moves on to the next source only on a 404 (Not Found) or 410 (Gone) response. After a pipe, it moves on after any error, including timeouts. The default `https://proxy.golang.org,direct` tries proxy.golang.org first, then a direct connection on 404 or 410.
> Sources: ref/mod.md:2895-2906, ref/mod.md:3755-3760

### B-da77f6

> Answer: `GOPROXY` is a list of proxy URLs, and the separator after each one controls fallback. After a comma, the go command moves to the next source only on a 404 (Not Found) or 410 (Gone) response; any other error stops it. After a pipe (`|`), it moves on after any error, including timeouts. The default `https://proxy.golang.org,direct` falls back to a direct connection to the repository when the proxy returns 404 or 410.
> Sources: ref/mod.md:2895-2901, ref/mod.md:4476-4485, ref/mod.md:3755-3760, doc/modules/managing-dependencies.md:574-589

### B-e274ba

> Answer: If no module is found at a `GOPROXY` entry, the go command tries the next entry in the list. A proxy signals that it doesn't have a module with a 404 (Not Found) or 410 (Gone) response. The go command keeps going down the list until it gets a successful response or a terminal error. If no entries are left, it reports an error. If modules are found but none of them contains the package, it reports an error.
> Sources: ref/mod.md:303-311, 323-328; ref/mod.md:4470-4473

### B-179a3e

> Answer: If the proxy finds no module for the package, the go command tries the next entry in the `GOPROXY` list, and reports an error when no entries are left. If modules are found but none contains the package, it reports an error. How it falls back depends on the separator:
> - After a comma, it moves to the next source only on a 404 or 410 response; any other error is final.
> - After a pipe, it moves on after any error, including timeouts.
> Sources: ref/mod.md:294-312; ref/mod.md:2895-2906; ref/mod.md:4467-4482

### B-3bc8ef

> Answer: The go command tries each proxy in `GOPROXY` in order, until one succeeds or returns a terminal error. A proxy that doesn't have the module returns 404 (Not Found) or 410 (Gone). What happens next depends on the separator after that proxy's URL:
> - **Comma:** it moves to the next source only after a 404 or 410; any other error is terminal.
> - **Pipe:** it moves to the next source after any error, including timeouts.
> Sources: ref/mod.md:4467-4482, ref/mod.md:2895-2906

### B-27f1fd

> Answer: If no modules are found at a `GOPROXY` entry, the go command tries the next entry in the list, and reports an error when no entries are left. If modules are found but none contain the package, it reports an error. If several modules contain the package, it uses the one with the longest path.
> Sources: ref/mod.md:303-312

### B-f92b51

> Answer: If no modules are found at that proxy, the go command tries the next entry in the `GOPROXY` list. If no entries are left, it reports an error. If modules are found but none contains the package, it reports an error without trying the next proxy. A 404 or 410 response means the module is not available there but may be found elsewhere.
> Sources: ref/mod.md:296-312, ref/mod.md:2888-2893, ref/mod.md:3726-3729

### B-63ee5f

> Answer: If no modules are found at the first `GOPROXY` entry, the go command tries the next entry in the `GOPROXY` list. If no entries are left, it reports an error. If modules are found but none of them contains the package, it reports an error. If several modules contain the package, it uses the one with the longest path.
> Sources: ref/mod.md:303-316

## go-docs go-18

**Question:** Which command creates the go.mod file in the getting started tutorial?

**Reference answer:** go mod init example/hello.

**Expected sources:** doc/tutorial/getting-started.html

### B-16a523

> Answer: `go mod init` with the module path, for example `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
> Sources: doc/tutorial/getting-started.html:50-59

### B-1f508d

> Answer: `go mod init`, followed by the module name, e.g. `go mod init example/hello`.
> Sources: doc/tutorial/getting-started.html:48-58

### B-e724e4

> Answer: `go mod init`, given the module path, for example `go mod init example/hello`.
> Sources: doc/tutorial/getting-started.html:48-58

### B-b35423

> Answer: `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
> Sources: doc/tutorial/getting-started.html:48-58

### B-a024f5

> Answer: `go mod init` with the module path. In the tutorial it is `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
> Sources: doc/tutorial/getting-started.html:48-60

### B-6f85c5

> Answer: `go mod init` followed by the module path, for example `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
> Sources: doc/tutorial/getting-started.html:48-59

### B-def8e2

> Answer: `go mod init` with the module name, for example `go mod init example/hello`. The output is "go: creating new go.mod: module example/hello".
> Sources: doc/tutorial/getting-started.html:50-59

### B-369165

> Answer: `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
> Sources: doc/tutorial/getting-started.html:48-58

### B-74966e

> Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
> Sources: doc/tutorial/getting-started.html:50-60

### B-05a3da

> Answer: `go mod init <module path>`, for example `go mod init example/hello`.
> Sources: doc/tutorial/getting-started.html:50-59

## go-docs go-19

**Question:** How do I run a fuzz test from the command line?

**Reference answer:** go test -fuzz=FuzzTestName.

**Expected sources:** doc/security/fuzz/index.md

### B-ecb87b

> Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz=Fuzz` in the tutorial. The default settings work for most cases.
> Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-306

### B-9b5938

> Answer: Run `go test -fuzz=Fuzz`. Plain `go test`, or `go test -run=FuzzReverse`, runs the fuzz test only on its seed inputs without fuzzing. When fuzzing finds a failure, the input is saved under `testdata/fuzz/...` and can be re-run with `go test -run=FuzzReverse/<id>`. More flags are listed in the fuzzing documentation.
> Sources: doc/tutorial/fuzz.md:291-336, doc/tutorial/fuzz.md:719-727

### B-43aec7

> Answer: Use `go test -fuzz={FuzzTestName}`; the tutorial uses `go test -fuzz=Fuzz`. Without `-fuzztime` it runs until a failing input is found, otherwise forever, and you can stop it with Ctrl-C. To limit the run, add something like `-fuzztime 30s`.
> Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-310, 677-680, 695-699

### B-33a007

> Answer: Run `go test` with the `-fuzz` flag, as in `go test -fuzz={FuzzTestName}`. The tutorial sets it to `Fuzz`. The default go command settings work for most fuzzing use cases.
> Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-306

### B-1dfd63

> Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz=Fuzz` in the tutorial. The default settings work for most fuzzing.
> Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-306

### B-b3a642

> Answer: Run `go test -fuzz=Fuzz`. Plain `go test`, or `go test -run=FuzzReverse`, runs only the seed inputs without fuzzing. Fuzzing runs until it finds a failing input unless you pass `-fuzztime`; by default it runs forever and you stop it with Ctrl-C. A failure can be re-run with `go test -run=FuzzReverse/<id>`.
> Sources: doc/tutorial/fuzz.md:291-336, doc/tutorial/fuzz.md:666-679

### B-33b74d

> Answer: Run `go test -fuzz=Fuzz` in the package directory. Without fuzzing, `go test` or `go test -run=FuzzReverse` only runs the seed inputs. Fuzzing runs until it finds a failing input unless you pass `-fuzztime`, and you can stop it with Ctrl-C. A failing input is written to `testdata/fuzz/...` and can be re-run with `go test -run=FuzzReverse/<id>`.
> Sources: doc/tutorial/fuzz.md:291-310, doc/tutorial/fuzz.md:666-679, doc/tutorial/fuzz.md:719-727

### B-e5b747

> Answer: Run `go test -fuzz={FuzzTestName}` (in the tutorial, `go test -fuzz=Fuzz`). The default settings work for most cases. Other options are `-fuzztime` and `-fuzzminimizetime` (see `go help testflag`), and `go clean -fuzzcache` clears the fuzz cache.
> Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:308-310; doc/go1.18.md:368-381

### B-30152b

> Answer: Run `go test -fuzz=Fuzz` to fuzz with random inputs. Plain `go test`, or `go test -run=FuzzReverse`, runs the fuzz test against the seed inputs without fuzzing. After a failure you can re-run the failing input with `go test -run=FuzzReverse/<id>`.
> Sources: doc/tutorial/fuzz.md:291-336

### B-d1dd48

> Answer: Run `go test -fuzz=Fuzz` in the package directory. Plain `go test` (or `go test -run=FuzzReverse`) only runs the seed inputs, without fuzzing. A failing input is written to `testdata/fuzz/...`, and you can re-run it with `go test -run=FuzzReverse/<id>`.
> Sources: doc/tutorial/fuzz.md:291-336

## go-docs go-13

**Question:** Do query placeholders look the same for every database driver?

**Reference answer:** No: ? for many drivers, $1 for Postgres; never build SQL with Sprintf.

**Expected sources:** doc/database/sql-injection.md

### B-47defa

> Answer: No. Placeholders in prepared statements depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
> Sources: doc/database/querying.md:59-62, doc/database/querying.md:164-167

### B-7ebe9b

> Answer: No. Placeholders vary by DBMS and driver. For example, the pq driver for Postgres needs `$1` instead of `?`.
> Sources: doc/database/querying.md:59-62

### B-bcf501

> Answer: No. Placeholders in prepared statements depend on the DBMS and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
> Sources: doc/database/querying.md:59-62

## mixed-notes mn-19

**Question:** What should I not put in the Digitraffic-User header?

**Reference answer:** No personal information such as a name or email address; use an application or nickname identifier.

**Expected sources:** pages/ohjeita-en.md

### B-1c465e

> Answer: Do not put any personal information (PII) in the header, such as a person's name or email address. If you want several apps linked to you, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
> Sources: pages/ohjeita-en.md:31-48

### B-be9a8c

> Answer: Do not put any personal information in the header, such as a person's name or email address. If you have several applications you want linked to you, use a nickname instead, for example `Junamies/FoobarApp 1.0`.
> Sources: pages/ohjeita-en.md:54-57; pages/ohjeita.md:47-52

### B-5eabac

> Answer: No personal information, such as a person's name or email address. The header should identify the user party and/or application, for example `Fintraffic/Liikennetilanne`.
> Sources: pages/ohjeita-en.md:44-58

### B-0b7a8b

> Answer: Do not put any personal information in it, such as a person's name or email address. The header should identify the user party and/or the application, for example `Fintraffic/Liikennetilanne`.
> Sources: pages/ohjeita-en.md:44-58

### B-23a5e1

> Answer: No personal information (PII), such as a person's name or email address. If you want to be identified as the owner of several apps, use a nickname, e.g. `Trainguy/FoobarApp 1.0`.
> Sources: pages/ohjeita-en.md:34-57

### B-cdd514

> Answer: Do not put any personal information in it, such as a person's name or email address. The header should identify the user party and/or the application.
> Sources: pages/ohjeita-en.md:44-58

### B-480768

> Answer: Do not send any personal information in the header, such as a person's name or email address. The header should identify the user party and/or application, for example `Fintraffic/Liikennetilanne`.
> Sources: pages/ohjeita-en.md:44-58

### B-68c0ab

> Answer: Do not put any personally identifiable information, such as your name or email address, in the header. If you want several apps linked to you, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
> Sources: pages/ohjeita-en.md:34-38, pages/ohjeita.md:49-52

### B-a75c2f

> Answer: Do not send any personal information (PII), such as a person's name or email address, in the header. If you want to be identified as the owner of several apps, use a nickname, for example `Digitraffic-User: Trainguy/FoobarApp 1.0`.
> Sources: pages/ohjeita-en.md:36-58

### B-2712a9

> Answer: No personal information, such as a person's name or email address, and no PII in general. To identify yourself as the owner of several apps, use a nickname, for example `Trainguy/FoobarApp 1.0`.
> Sources: pages/ohjeita-en.md:34-58

## mixed-notes mn-24

**Question:** How are API users told about deprecations and sunset dates?

**Reference answer:** Via the status page (and API changes page), plus Deprecation and Sunset HTTP headers returned by deprecated APIs.

**Expected sources:** pages/ohjeita-en.md, pages/tukikanavat-en.md

### B-dbe944

> Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the page Support → API changes. New API versions are announced on the website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:87-98; pages/ohjeita.md:78-95

### B-d136e9

> Answer: Users are told in three ways:
> - Deprecation notices are given via the Digitraffic status service (status.digitraffic.fi).
> - Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
> - Deprecated APIs and their sunset dates are listed on the Support → API changes page.
> 
> New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:67-98

### B-5ba294

> Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are listed on the Support → API changes page. New API versions are announced on the website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:82-98; pages/tukikanavat-en.md:18-21

### B-69c7f7

> Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, which give the deprecation and the planned removal date (e.g. `Sunset: Tue,1 Nov 2022 00:00:00 GMT`). Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:82-98, pages/tukikanavat-en.md:18-21

### B-98b10d

> Answer: Users are told in three ways:
> - Deprecations are announced through the Digitraffic status service (status.digitraffic.fi).
> - Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
> - Deprecated APIs and their sunset dates are listed on the Support → API changes page.
> 
> New API versions are also announced on the website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:87-98; pages/ohjeita.md:78-95; pages/tukikanavat.md:18-21

### B-8a7df1

> Answer: Through three channels:
> - Notices on the Digitraffic status service (status.digitraffic.fi).
> - HTTP headers returned by deprecated APIs: `Deprecation` and `Sunset`, e.g. `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
> - The Support → API changes page, which lists deprecated APIs and their sunset dates.
> 
> New API versions are also announced on the website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:87-98; pages/ohjeita.md:76-95

### B-756b23

> Answer: In three ways:
> - Deprecation notices are published through the Digitraffic status service (status.digitraffic.fi).
> - Deprecated APIs return the HTTP headers `Deprecation` and `Sunset` (for example `Deprecation: true`, `Sunset: Tue,1 Nov 2022 00:00:00 GMT`).
> - Deprecated APIs and their sunset dates are listed on the Support → API changes page.
> 
> New API versions are announced on the website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:82-95; pages/tukikanavat.md:18-21

### B-82bf73

> Answer: Users are told in three ways:
> - Notices via the Digitraffic status service (status.digitraffic.fi).
> - Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
> - Deprecated APIs and their sunset dates are listed on the Support → API changes page.
> 
> New API versions are announced on the website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:82-98; pages/tukikanavat-en.md:18-21

### B-f07897

> Answer: Deprecations are announced through the Digitraffic status service (status.digitraffic.fi). Deprecated APIs also return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`. Deprecated APIs and their sunset dates are also listed on the Support → API changes page. New API versions are announced on the Digitraffic website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:69-98

### B-dc83d2

> Answer: Users are told about deprecations in three ways:
> - Notices are given through the Digitraffic status service (status.digitraffic.fi).
> - Deprecated APIs return the HTTP headers `Deprecation` and `Sunset`, for example `Deprecation: true` and `Sunset: Tue,1 Nov 2022 00:00:00 GMT`.
> - Deprecated APIs and their sunset dates are listed on the Support → API changes page.
> 
> New API versions are announced on the website and in the road, marine and rail Google Groups.
> Sources: pages/ohjeita-en.md:82-98; pages/ohjeita.md:78-95

## mixed-notes mn-17

**Question:** Onko SSE-rajapinnalle korvaavaa tietolähdettä?

**Reference answer:** Ei ole; /api/sse/v1/measurements merkitään poistuvaksi 27.10.2026 eikä se vastaanota uutta dataa.

**Expected sources:** _posts/2026-10-21-marine-sse-data-end-of-life.md

### B-e2fb01

> Answer: Ei ole. SSE-datan jakelu päättyi Väyläviraston järjestelmämuutosten vuoksi. Rajapinta `/api/sse/v1/measurements` merkitään poistuvaksi 27.10.2026, eikä se enää vastaanota uutta dataa.
> Sources: _posts/2026-10-27-marine-sse-data-end-of-life.md:1-22

## mixed-notes mn-06

**Question:** Which Digitraffic endpoints stopped providing current travel time data when the capital region travel time system was shut down?

**Reference answer:** fluency-current, fluency-current/{id}, fluency-history-previous-day and its {id} variant stopped updating on 29.12.2017; free-flow-speeds kept updating for LAM points.

**Expected sources:** _posts/2017-12-22-pks-matka-aikatieto-paattyy.md

### B-857310

> Answer: The system was shut down on 29 December 2017. These endpoints were affected:
> - `/api/v1/data/fluency-current` and `/api/v1/data/fluency-current/{id}`: data stopped updating.
> - `/api/v1/data/fluency-history-previous-day` and `/api/v1/data/fluency-history-previous-day/{id}`: data stopped updating.
> - `/api/v1/data/fluency-history/{id}`: history ends on 29 December 2017.
> - `/api/v1/data/free-flow-speeds`: its capital region free-flow speeds have not been updated since 2010 and will not be updated. The LAM points in this endpoint continue to update.
> Sources: _posts/2017-12-22-pks-matka-aikatieto-paattyy.md:14-32

## mixed-notes mn-11

**Question:** Mille arvolle tankkeri-alustyyppi muunnetaan Digitrafficin AIS-viesteissä?

**Reference answer:** Arvoon 80 (alkuperäiset 80 - 89).

**Expected sources:** pages/ais-kuvaus.md

### B-5634ae

> Answer: NOT DOCUMENTED. Dokumentit kertovat, että alustyypit muunnetaan taulukon mukaan yleisiksi tyypeiksi (esim. 20–29 → 20, 40–49 → 40). Lukemastani taulukon osasta (riveille 31–37 asti) tankkerien rivi ei löytynyt, eikä taulukon loppua tarkistettu.
> Sources: pages/ais-kuvaus.md:26-37

## fi-law fl-07

**Question:** Kuinka pitkä tauko työntekijälle pitää antaa, jos työpäivä on pitkä?

**Reference answer:** Yli kuuden tunnin työpäivänä vähintään tunnin tauko työvuoron aikana; sopimalla voi olla lyhyempi, vähintään puoli tuntia. Vuoro- ja jaksotyössä vähintään puoli tuntia tai ateriointitilaisuus.

**Expected sources:** lait/2019/872-tyoaikalaki.md

### B-afaa73

> Answer: Kun yhtäjaksoinen vuorokautinen työaika on yli kuusi tuntia eikä työntekijän tarvitse olla työpaikalla, hänelle on annettava vähintään tunnin tauko. Tauon aikana hän saa poistua työpaikalta, eikä taukoa saa sijoittaa työpäivän alkuun tai loppuun.
> - Työnantaja ja työntekijä voivat sopia lyhyemmästä tauosta, joka on kuitenkin vähintään puoli tuntia.
> - Jos työaika ylittää 10 tuntia vuorokaudessa, työntekijällä on oikeus lisäksi enintään puolen tunnin taukoon kahdeksan työtunnin jälkeen.
> - Vuoro- ja jaksotyössä yli kuuden tunnin työajasta annetaan vähintään puolen tunnin tauko tai mahdollisuus aterioida työn aikana.
> - Moottoriajoneuvon kuljettajalle annetaan vähintään 30 minuutin tauko jokaista 5 tunnin 30 minuutin työjaksoa kohti.
> Sources: lait/2019/872-tyoaikalaki.md:295-303

### B-9e2d41

> Answer: Kun vuorokautinen yhtäjaksoinen työaika on yli kuusi tuntia, työntekijälle on annettava vähintään tunnin tauko, jonka aikana hän saa poistua työpaikalta. Tämä koskee tilanteita, joissa työpaikalla olo ei ole välttämätöntä työn jatkumiselle. Taukoa ei saa sijoittaa työpäivän alkuun eikä loppuun. Työnantaja ja työntekijä voivat sopia lyhyemmästä tauosta, mutta sen on oltava vähintään puoli tuntia. Jos työaika ylittää 10 tuntia, työntekijä saa lisäksi pitää enintään puolen tunnin tauon kahdeksan tunnin työskentelyn jälkeen. Vuoro- ja jaksotyössä yli kuuden tunnin työajasta annetaan vähintään puolen tunnin tauko tai tilaisuus aterioida työn aikana.
> Sources: lait/2019/872-tyoaikalaki.md:295-303

### B-e278dd

> Answer:
> - **Yli 6 tunnin yhtäjaksoinen työaika:** säännöllinen vähintään tunnin tauko, jonka aikana työntekijä saa poistua työpaikalta. Tämä koskee tilannetta, jossa työpaikalla olo ei ole työn jatkumisen kannalta välttämätöntä. Taukoa ei saa sijoittaa työpäivän alkuun eikä loppuun. Työnantaja ja työntekijä voivat sopia lyhyemmästä tauosta, mutta sen on oltava vähintään puoli tuntia.
> - **Yli 10 tunnin työaika:** lisäksi oikeus enintään puolen tunnin taukoon kahdeksan työtunnin jälkeen.
> - **Vuoro- tai jaksotyö yli 6 tuntia:** vähintään puolen tunnin tauko tai tilaisuus aterioida työn aikana.
> - **Nuoret työntekijät:** heitä koskee lisäksi oma säännöksensä.
> Sources: lait/2019/872-tyoaikalaki.md:295-303; lait/1993/998-laki-nuorista-tyontekijoista.md:91

### B-f01b2a

> Answer: Jos yhtäjaksoinen työaika on yli 6 tuntia eikä työpaikalla oleminen ole välttämätöntä, työvuoron aikana on annettava vähintään tunnin tauko. Tauon aikana työntekijä saa poistua työpaikalta, eikä taukoa saa sijoittaa työpäivän alkuun tai loppuun.
> - Työnantaja ja työntekijä voivat sopia lyhyemmästä tauosta, mutta sen on oltava vähintään puoli tuntia.
> - Jos työaika ylittää 10 tuntia, työntekijällä on lisäksi oikeus enintään puolen tunnin taukoon 8 tunnin työskentelyn jälkeen.
> - Vuoro- ja jaksotyössä yli 6 tunnin työajasta annetaan vähintään puolen tunnin tauko tai tilaisuus aterioida työn aikana.
> Sources: lait/2019/872-tyoaikalaki.md:297-301

### B-b3240e

> Answer: Jos yhtäjaksoinen työaika vuorokaudessa on yli kuusi tuntia eikä työpaikalla oleminen ole välttämätöntä, työntekijälle on annettava vähintään tunnin tauko. Tauon aikana hän saa poistua työpaikalta, eikä taukoa saa sijoittaa työpäivän alkuun tai loppuun.
> - Työnantaja ja työntekijä voivat sopia lyhyemmästä tauosta, mutta sen on oltava vähintään puoli tuntia.
> - Jos työaika ylittää 10 tuntia vuorokaudessa, työntekijällä on lisäksi oikeus enintään puolen tunnin taukoon kahdeksan tunnin työskentelyn jälkeen.
> - Vuoro- ja jaksotyössä yli kuuden tunnin työajasta annetaan vähintään puolen tunnin tauko tai tilaisuus aterioida.
> - Nuorelle työntekijälle on annettava vähintään 30 minuutin lepoaika, kun työaika ylittää 4 tuntia 30 minuuttia.
> Sources: lait/2019/872-tyoaikalaki.md:297-303; lait/1993/998-laki-nuorista-tyontekijoista.md:85-91

### B-9e0559

> Answer: Jos yhtäjaksoinen työaika on yli 6 tuntia, työntekijälle on annettava vähintään tunnin tauko, jonka aikana hän saa poistua työpaikalta. Tauko ei saa olla työpäivän alussa eikä lopussa. Työnantaja ja työntekijä voivat sopia lyhyemmästä tauosta, mutta sen on oltava vähintään puoli tuntia. Jos työaika ylittää 10 tuntia vuorokaudessa, työntekijällä on lisäksi oikeus enintään puolen tunnin taukoon 8 tunnin työskentelyn jälkeen. Vuoro- ja jaksotyössä yli 6 tunnin työajasta on annettava vähintään puolen tunnin tauko tai tilaisuus aterioida työn aikana.
> Sources: lait/2019/872-tyoaikalaki.md:295-303

### B-27f14d

> Answer: Jos yhtäjaksoinen vuorokautinen työaika on yli 6 tuntia eikä työntekijän tarvitse olla työpaikalla työn jatkumisen vuoksi, hänelle on annettava vähintään tunnin tauko. Tauon aikana työpaikalta saa poistua, eikä taukoa saa sijoittaa työpäivän alkuun tai loppuun. Työnantaja ja työntekijä voivat sopia lyhyemmästä, kuitenkin vähintään puolen tunnin tauosta. Jos työaika ylittää 10 tuntia, työntekijä saa lisäksi pitää enintään puolen tunnin tauon 8 tunnin työskentelyn jälkeen. Vuoro- ja jaksotyössä yli 6 tunnin työajassa annetaan vähintään puolen tunnin tauko tai tilaisuus aterioida työn aikana.
> Sources: lait/2019/872-tyoaikalaki.md:297-301

### B-e7d8fd

> Answer: Jos yhtäjaksoinen työaika on yli 6 tuntia, työntekijälle on annettava vähintään tunnin säännöllinen tauko, jonka aikana hän saa poistua työpaikalta. Ehdot ja poikkeukset:
> - Taukoa ei saa sijoittaa työpäivän alkuun eikä loppuun.
> - Työnantaja ja työntekijä voivat sopia lyhyemmästä tauosta, mutta sen on oltava vähintään puoli tuntia.
> - Jos työaika ylittää 10 tuntia, työntekijällä on lisäksi oikeus enintään puolen tunnin taukoon 8 tunnin työskentelyn jälkeen.
> - Vuoro- ja jaksotyössä yli 6 tunnin työajassa annetaan vähintään puolen tunnin tauko tai tilaisuus aterioida.
> Sources: lait/2019/872-tyoaikalaki.md:295-301

### B-186a24

> Answer: Jos vuorokautinen yhtäjaksoinen työaika on yli 6 tuntia, työntekijälle on annettava vähintään tunnin tauko, jonka aikana hän saa poistua työpaikalta. Tämä koskee tilannetta, jossa hänen läsnäolonsa ei ole työn jatkumisen kannalta välttämätöntä. Taukoa ei saa sijoittaa työpäivän alkuun eikä loppuun.
> - Työnantaja ja työntekijä voivat sopia lyhyemmästä tauosta, mutta sen on oltava vähintään puoli tuntia.
> - Jos työaika ylittää 10 tuntia vuorokaudessa, työntekijä saa lisäksi pitää enintään puolen tunnin tauon 8 tunnin työskentelyn jälkeen.
> - Vuoro- ja jaksotyössä yli 6 tunnin työajasta on annettava vähintään puolen tunnin tauko tai tilaisuus aterioida työn aikana.
> Sources: lait/2019/872-tyoaikalaki.md:296-301

### B-cb20ab

> Answer: Jos yhtäjaksoinen työaika vuorokaudessa on yli 6 tuntia, työntekijälle on annettava vähintään tunnin säännöllinen tauko, jonka aikana hän saa poistua työpaikalta. Tämä pätee, ellei työpaikalla olo ole työn jatkumisen kannalta välttämätöntä. Taukoa ei saa sijoittaa työpäivän alkuun eikä loppuun. Työnantaja ja työntekijä voivat sopia lyhyemmästä tauosta, kuitenkin vähintään puolen tunnin. Jos työaika ylittää 10 tuntia, työntekijällä on lisäksi oikeus enintään puolen tunnin taukoon 8 työtunnin jälkeen. Vuoro- ja jaksotyössä yli 6 tunnin työajasta on annettava vähintään puolen tunnin tauko tai tilaisuus aterioida työn aikana. Alle 18-vuotiaille on lisäksi annettava vähintään 12 tunnin (alle 15-vuotiaille 14 tunnin) keskeytymätön lepoaika vuorokaudessa.
> Sources: lait/2019/872-tyoaikalaki.md:295-303; lait/1993/998-laki-nuorista-tyontekijoista.md:85-89

## fi-law fl-09

**Question:** Milloin vuokranantajan ilmoittama vuokran korotus voi astua voimaan?

**Reference answer:** Aikaisintaan kuukauden kuluttua ilmoituksesta lähinnä seuraavan vuokranmaksukauden alusta; korotusta ei saa periä takautuvasti, ja ilmoitus on tehtävä kirjallisesti.

**Expected sources:** lait/1995/481-laki-asuinhuoneiston-vuokrauksesta.md

### B-94ec86

> Answer: Aikaisintaan kuukauden kuluttua ilmoituksen tekemisestä, lähinnä seuraavan vuokranmaksukauden alusta. Korotettua vuokraa ei saa periä takautuvasti. Korotuksesta, uudesta vuokrasta ja voimaantuloajankohdasta on ilmoitettava vuokralaiselle kirjallisesti. Vuokralaisen pyynnöstä vuokranantajan on maksutta kerrottava korotuksen peruste ja laskutapa.
> Sources: lait/1995/481-laki-asuinhuoneiston-vuokrauksesta.md:261

### B-810368

> Answer: Korotus voi tulla voimaan aikaisintaan sen vuokranmaksukauden alusta, joka lähinnä seuraa kuukauden kuluttua ilmoituksesta. Ilmoitus on tehtävä kirjallisesti, ja siinä on mainittava korotus, uusi vuokra ja voimaantuloajankohta. Korotusta ei saa periä takautuvasti.
> 
> Työsuhdeasunnossa työsuhteen päätyttyä korotus voi tulla voimaan jo ilmoitusta seuraavan vuokranmaksukauden alusta.
> Sources: lait/1995/481-laki-asuinhuoneiston-vuokrauksesta.md:261, 784

### B-85c6c2

> Answer: Aikaisintaan sen vuokranmaksukauden alusta, joka lähinnä seuraa kuukauden kuluttua ilmoituksesta. Korotus on ilmoitettava kirjallisesti, eikä korotettua vuokraa saa periä takautuvasti.
> Sources: lait/1995/481-laki-asuinhuoneiston-vuokrauksesta.md:261

### B-439093

> Answer: Korotettu vuokra tulee voimaan aikaisintaan kuukauden kuluttua ilmoituksesta, sitä lähinnä seuraavan vuokranmaksukauden alusta. Ilmoitus on tehtävä kirjallisesti, ja siinä on mainittava korotus, uusi vuokra ja voimaantuloajankohta. Korotusta ei saa periä takautuvasti.
> Sources: lait/1995/481-laki-asuinhuoneiston-vuokrauksesta.md:255-261

### B-e3e05c

> Answer: Aikaisintaan kuukauden kuluttua ilmoituksen tekemisestä, sitä lähinnä seuraavan vuokranmaksukauden alusta. Korotuksesta, uudesta vuokrasta ja voimaantulopäivästä on ilmoitettava kirjallisesti, eikä korotettua vuokraa saa periä takautuvasti.
> Sources: lait/1995/481-laki-asuinhuoneiston-vuokrauksesta.md:259-261

### B-c6962e

> Answer: Aikaisintaan kuukauden kuluttua ilmoituksesta, lähinnä sitä seuraavan vuokranmaksukauden alusta. Korotus on ilmoitettava kirjallisesti, ja ilmoituksessa on kerrottava korotus, uusi vuokra ja voimaantulopäivä. Korotettua vuokraa ei saa periä takautuvasti.
> Sources: lait/1995/481-laki-asuinhuoneiston-vuokrauksesta.md:261

### B-651331

> Answer: Korotettu vuokra tulee voimaan aikaisintaan sen vuokranmaksukauden alusta, joka seuraa lähinnä kuukauden kuluttua ilmoituksesta. Vuokranantajan on ilmoitettava korotus, uusi vuokra ja voimaantuloaika kirjallisesti, eikä korotusta saa periä takautuvasti. Työsuhdeasunnossa työsuhteen päätyttyä korotus voi tulla voimaan jo ilmoitusta seuraavan vuokranmaksukauden alusta.
> Sources: lait/1995/481-laki-asuinhuoneiston-vuokrauksesta.md:261; lait/1995/481-laki-asuinhuoneiston-vuokrauksesta.md:782-786

### B-2201a5

> Answer: Aikaisintaan kuukauden kuluttua ilmoituksen tekemisestä, lähinnä seuraavan vuokranmaksukauden alusta. Ilmoitus on tehtävä kirjallisesti, ja siinä on mainittava korotus, uusi vuokra ja voimaantuloajankohta. Korotusta ei saa periä takautuvasti.
> Sources: lait/1995/481-laki-asuinhuoneiston-vuokrauksesta.md:261

### B-3b208f

> Answer: Vuokranantajan on ilmoitettava korotuksesta, uudesta vuokrasta ja voimaantuloajankohdasta kirjallisesti. Korotettu vuokra tulee voimaan aikaisintaan kuukauden kuluttua ilmoituksesta, lähinnä seuraavan vuokranmaksukauden alusta. Korotusta ei saa periä takautuvasti.
> Sources: lait/1995/481-laki-asuinhuoneiston-vuokrauksesta.md:259-261

### B-02c05d

> Answer: Korotus on ilmoitettava kirjallisesti, ja ilmoituksessa on oltava korotus, uusi vuokra ja voimaantuloajankohta. Korotettu vuokra tulee voimaan aikaisintaan sen vuokranmaksukauden alusta, joka lähinnä seuraa kuukauden kuluttua ilmoituksesta. Korotusta ei saa periä takautuvasti.
> Sources: lait/1995/481-laki-asuinhuoneiston-vuokrauksesta.md:261

## fi-law fl-12

**Question:** Voiko lähestymiskieltoon määrätty saada Suomen kansalaisuuden, ja kuinka pitkäksi ajaksi tavallinen lähestymiskielto voidaan määrätä?

**Reference answer:** Ei yleensä: nuhteettomuusedellytys edellyttää, ettei ole määrätty lähestymiskieltoon. Tavallinen lähestymiskielto voidaan määrätä enintään yhdeksi vuodeksi.

**Expected sources:** lait/2003/359-kansalaisuuslaki.md, lait/1998/898-laki-lahestymiskiellosta.md

### B-ab1710

> Answer: Lähtökohtaisesti ei voi. Nuhteettomuusedellytys vaatii, ettei hakijaa ole määrätty lähestymiskieltoon. Vaikka edellytyksestä poikettaisiin, kansalaisuutta ei voida myöntää ennen kuin lähestymiskielto on päättynyt.
> Tavallinen lähestymiskielto määrätään enintään yhdeksi vuodeksi:
> - Perheen sisäinen kielto: enintään 3 kuukautta.
> - Teknisesti valvottu kielto: enintään 6 kuukautta.
> - Uudistettaessa tavallinen kielto voidaan määrätä enintään kahdeksi vuodeksi.
> Sources: lait/2003/359-kansalaisuuslaki.md:139, lait/2003/359-kansalaisuuslaki.md:258, lait/1998/898-laki-lahestymiskiellosta.md:85-89

### B-976b18

> Answer: Pääsääntöisesti ei voi. Nuhteettomuusedellytys vaatii, ettei hakijaa ole määrätty lähestymiskieltoon. Vaikka edellytyksestä poiketaan, kansalaisuutta ei voi myöntää ennen kuin lähestymiskielto on päättynyt. Tavallinen lähestymiskielto määrätään enintään yhdeksi vuodeksi, ja uudistettaessa enintään kahdeksi vuodeksi. Perheen sisäinen lähestymiskielto on enintään kolme kuukautta ja teknisesti valvottu enintään kuusi kuukautta.
> Sources: lait/2003/359-kansalaisuuslaki.md:139; lait/2003/359-kansalaisuuslaki.md:256-258; lait/1998/898-laki-lahestymiskiellosta.md:85-89

### B-4a1f1a

> Answer: Kansalaisuutta ei voi saada lähestymiskiellon aikana. Nuhteettomuusedellytyksen mukaan hakijaa ei saa olla määrätty lähestymiskieltoon, eikä kansalaisuutta voida myöntää ennen kuin määrätty kielto on päättynyt. Tavallinen lähestymiskielto voidaan määrätä enintään yhdeksi vuodeksi. Perheen sisäinen kielto voidaan määrätä enintään 3 kuukaudeksi ja teknisesti valvottu enintään 6 kuukaudeksi. Uudistettaessa tavallinen kielto voi olla enintään 2 vuotta.
> Sources: lait/2003/359-kansalaisuuslaki.md:137-141, 256-258; lait/1998/898-laki-lahestymiskiellosta.md:85-89

### B-708881

> Answer: Pääsääntöisesti ei voi, koska lähestymiskieltoon määrääminen rikkoo nuhteettomuusedellytyksen. Poikkeus voidaan tehdä kokonaisarvion perusteella, mutta kansalaisuutta ei silloinkaan myönnetä ennen kuin lähestymiskielto on päättynyt.
> 
> Tavallinen lähestymiskielto voidaan määrätä enintään yhdeksi vuodeksi ja uudistettaessa enintään kahdeksi vuodeksi. Perheen sisäinen kielto on enintään kolme kuukautta ja teknisesti valvottu kielto enintään kuusi kuukautta.
> Sources: lait/2003/359-kansalaisuuslaki.md:137-141, :248-258; lait/1998/898-laki-lahestymiskiellosta.md:85-89

### B-349ea1

> Answer:
> - **Kansalaisuus:** Pääsääntöisesti ei. Nuhteettomuusedellytys vaatii, ettei hakijaa ole määrätty lähestymiskieltoon. Myös poikkeusta sovellettaessa kansalaisuutta ei voida myöntää ennen kuin lähestymiskielto on päättynyt.
> - **Kiellon kesto:** Tavallinen lähestymiskielto voidaan määrätä enintään yhdeksi vuodeksi. Perheen sisäinen kielto on enintään 3 kuukautta ja teknisesti valvottu enintään 6 kuukautta. Uudistettaessa tavallinen kielto voidaan määrätä enintään 2 vuodeksi.
> Sources: lait/2003/359-kansalaisuuslaki.md:137-141; lait/2003/359-kansalaisuuslaki.md:256-258; lait/1998/898-laki-lahestymiskiellosta.md:85-89

### B-b99925

> Answer: Kansalaisuutta ei voi saada lähestymiskiellon aikana. Nuhteettomuusedellytyksen mukaan hakijaa ei saa olla määrätty lähestymiskieltoon. Vaikka nuhteettomuusedellytyksestä poikettaisiin, kansalaisuutta ei myönnetä ennen kuin lähestymiskielto on päättynyt.
> 
> Tavallinen lähestymiskielto voidaan määrätä enintään yhdeksi vuodeksi ja uudistettaessa enintään kahdeksi vuodeksi. Perheen sisäinen kielto voidaan määrätä enintään kolmeksi kuukaudeksi ja teknisesti valvottu enintään kuudeksi kuukaudeksi. Uudistettaessa kumpikin voidaan määrätä enintään kolmeksi kuukaudeksi.
> Sources: lait/2003/359-kansalaisuuslaki.md:139-140; lait/2003/359-kansalaisuuslaki.md:248-258; lait/1998/898-laki-lahestymiskiellosta.md:85-89

### B-ffeee1

> Answer: Lähestymiskieltoon määräämättömyys kuuluu nuhteettomuusedellytykseen. Vaikka edellytyksestä poikettaisiin, kansalaisuutta ei voida myöntää ennen kuin lähestymiskielto on päättynyt.
> 
> Tavallinen lähestymiskielto voidaan määrätä enintään 1 vuodeksi. Muut kestot:
> - Perheen sisäinen kielto: enintään 3 kuukautta.
> - Teknisesti valvottu kielto: enintään 6 kuukautta.
> - Uudistettaessa tavallinen kielto: enintään 2 vuotta. Perheen sisäinen ja teknisesti valvottu kielto uudistetaan enintään 3 kuukaudeksi.
> Sources: lait/2003/359-kansalaisuuslaki.md:139, 258; lait/1998/898-laki-lahestymiskiellosta.md:85-89

### B-8eb1be

> Answer: Pääsääntöisesti ei, koska nuhteettomuusedellytys vaatii, ettei hakijaa ole määrätty lähestymiskieltoon. Jos edellytyksestä poiketaan, kansalaisuutta ei voi saada ennen kuin lähestymiskielto on päättynyt. Tavallinen lähestymiskielto voidaan määrätä enintään yhdeksi vuodeksi. Perheen sisäinen kielto voi kestää enintään kolme kuukautta ja teknisesti valvottu kielto enintään kuusi kuukautta.
> Sources: lait/2003/359-kansalaisuuslaki.md:139; lait/2003/359-kansalaisuuslaki.md:256-258; lait/1998/898-laki-lahestymiskiellosta.md:85-87

### B-7ec8ec

> Answer: Pääsääntöisesti ei. Lähestymiskieltoon määrääminen estää nuhteettomuusedellytyksen täyttymisen. Jos nuhteettomuusedellytyksestä poiketaan 19 §:n perusteella, kansalaisuutta ei silti voi myöntää ennen kuin lähestymiskielto on päättynyt.
> 
> Tavallinen lähestymiskielto voidaan määrätä enintään yhdeksi vuodeksi. Perheen sisäinen kielto voidaan määrätä enintään kolmeksi kuukaudeksi ja teknisesti valvottu enintään kuudeksi kuukaudeksi. Uudistettaessa tavallinen kielto voidaan määrätä enintään kahdeksi vuodeksi.
> Sources: lait/2003/359-kansalaisuuslaki.md:139; lait/2003/359-kansalaisuuslaki.md:248-258; lait/1998/898-laki-lahestymiskiellosta.md:85-89

### B-244d88

> Answer: Kansalaisuuden saamisen edellytyksiin kuuluu, ettei hakijaa ole määrätty lähestymiskieltoon (nuhteettomuusedellytys). Vaikka nuhteettomuusedellytyksestä poikettaisiin 19 §:n nojalla, kansalaisuutta ei voida myöntää ennen kuin lähestymiskielto on päättynyt.
> 
> Tavallinen lähestymiskielto voidaan määrätä enintään yhdeksi vuodeksi. Perheen sisäinen kielto voidaan määrätä enintään 3 kuukaudeksi ja teknisesti valvottu kielto enintään 6 kuukaudeksi. Uudistettaessa kielto voidaan määrätä enintään kahdeksi vuodeksi; perheen sisäinen ja teknisesti valvottu kielto kuitenkin enintään 3 kuukaudeksi.
> Sources: lait/2003/359-kansalaisuuslaki.md:139-140, 248-258; lait/1998/898-laki-lahestymiskiellosta.md:85-89

## fi-law fl-13

**Question:** Milloin kotikunnan vaihtumisesta pitää ilmoittaa Digi- ja väestötietovirastolle?

**Reference answer:** Aikaisintaan kuukautta ennen muuttopäivää ja viimeistään viikon kuluttua muuttopäivästä.

**Expected sources:** lait/1994/201-kotikuntalaki.md

### B-1bf131

> Answer: Aikaisintaan kuukautta ennen muuttopäivää ja viimeistään viikon kuluttua muuttopäivästä. Myös mukana muuttava perheenjäsen voi tehdä ilmoituksen. Yli kolme kuukautta kestävä tilapäinen asuinpaikka on myös ilmoitettava. Jos ilmoituksen ottaa vastaan muu viranomainen, se katsotaan tehdyksi määräajassa, kun se on vastaanotettu määräajan kuluessa.
> Sources: lait/1994/201-kotikuntalaki.md:104-110, 152-154

### B-2e4c0b

> Answer: Aikaisintaan kuukautta ennen muuttopäivää ja viimeistään viikon kuluttua muuttopäivästä. Jos ilmoitus tehdään muulle viranomaiselle, se katsotaan tehdyksi määräajassa, kun se on otettu vastaan määräajan kuluessa.
> Sources: lait/1994/201-kotikuntalaki.md:104-106; lait/1994/201-kotikuntalaki.md:152-154

### B-f47b15

> Answer: NOT DOCUMENTED. Löytämäni kotikuntalain kohdat koskevat vain sitä, että muuttoilmoituksen voi jättää myös muulle sopimuksen tehneelle viranomaiselle tai yhteisölle, sekä Digi- ja väestötietoviraston lisäselvityspyyntöjä. Ilmoituksen määräaikaa ei löytynyt.
> Sources: lait/1994/201-kotikuntalaki.md:132-134; lait/1994/201-kotikuntalaki.md:174

### B-dd3cf8

> Answer: Aikaisintaan kuukautta ennen muuttopäivää ja viimeistään viikon kuluttua muuttopäivästä. Mukana muuttava perheenjäsen voi tehdä ilmoituksen. Tilapäinen asuinpaikka on ilmoitettava, jos asuminen kestää yli kolme kuukautta.
> Sources: lait/1994/201-kotikuntalaki.md:104-110

### B-3be622

> Answer: Aikaisintaan kuukautta ennen muuttopäivää ja viimeistään viikon kuluttua muuttopäivästä. Ilmoituksen voi tehdä myös mukana muuttava perheenjäsen. Tilapäinen asuinpaikka on ilmoitettava, jos asuminen kestää yli kolme kuukautta.
> Sources: lait/1994/201-kotikuntalaki.md:102-110

### B-344082

> Answer: Ilmoitus tehdään aikaisintaan kuukautta ennen muuttopäivää ja viimeistään viikon kuluttua muuttopäivästä. Mukana muuttava perheenjäsen voi tehdä ilmoituksen muuttajan puolesta.
> Sources: lait/1994/201-kotikuntalaki.md:102-106

### B-8892b3

> Answer: Aikaisintaan kuukautta ennen muuttopäivää ja viimeistään viikon kuluttua muuttopäivästä. Tilapäinen asuinpaikka on ilmoitettava, jos asuminen kestää yli 3 kuukautta.
> Sources: lait/1994/201-kotikuntalaki.md:104-110

### B-624790

> Answer: Aikaisintaan kuukautta ennen muuttopäivää ja viimeistään viikon kuluttua muuttopäivästä. Mukana muuttava perheenjäsen voi tehdä ilmoituksen muuttajan puolesta.
> Sources: lait/1994/201-kotikuntalaki.md:102-106

### B-c443d2

> Answer: Ilmoitus on tehtävä aikaisintaan kuukautta ennen muuttopäivää ja viimeistään viikon kuluttua muuttopäivästä. Saman perheen mukana muuttava jäsen voi tehdä ilmoituksen muuttajan puolesta. Yli kolme kuukautta kestävä tilapäinen asuinpaikka on myös ilmoitettava. Jos ilmoituksen ottaa vastaan muu taho kuin Digi- ja väestötietovirasto, se katsotaan tehdyksi ajoissa, kun se on vastaanotettu määräajassa.
> Sources: lait/1994/201-kotikuntalaki.md:104-110; lait/1994/201-kotikuntalaki.md:152-154

### B-bb49e8

> Answer: Ilmoitus tehdään aikaisintaan kuukautta ennen muuttopäivää ja viimeistään viikon kuluttua muuttopäivästä. Mukana muuttava perheenjäsen voi tehdä ilmoituksen muuttajan puolesta. Jos tilapäinen asuminen kestää yli kolme kuukautta, myös tilapäinen asuinpaikka on ilmoitettava.
> Sources: lait/1994/201-kotikuntalaki.md:104-112

## fi-law fl-15

**Question:** Voidaanko kunnalle tai valtion virastolle määrätä tietosuojan seuraamusmaksu?

**Reference answer:** Ei voida: seuraamusmaksua ei voida määrätä valtion viranomaisille, kunnallisille viranomaisille eikä muille laissa lueteltuille tahoille.

**Expected sources:** lait/2018/1050-tietosuojalaki.md

### B-0d9522

> Answer: Ei. Seuraamusmaksua ei voida määrätä valtion viranomaisille, valtion liikelaitoksille, kunnallisille viranomaisille, itsenäisille julkisoikeudellisille laitoksille, eduskunnan virastoille, tasavallan presidentin kanslialle eikä evankelis-luterilaiselle tai ortodoksiselle kirkolle eikä niiden seurakunnille, seurakuntayhtymille tai muille elimille.
> Sources: lait/2018/1050-tietosuojalaki.md:221-227

### B-c95a4c

> Answer: Ei voida. Seuraamusmaksua ei voi määrätä valtion viranomaisille, valtion liikelaitoksille, kunnallisille viranomaisille, itsenäisille julkisoikeudellisille laitoksille, eduskunnan virastoille, tasavallan presidentin kanslialle eikä evankelis-luterilaiselle tai ortodoksiselle kirkolle ja niiden seurakunnille tai muille elimille.
> Sources: lait/2018/1050-tietosuojalaki.md:219-227

### B-4f9533

> Answer: Ei voida. Seuraamusmaksua ei voida määrätä valtion viranomaisille, valtion liikelaitoksille, kunnallisille viranomaisille, itsenäisille julkisoikeudellisille laitoksille, eduskunnan virastoille, tasavallan presidentin kanslialle eikä evankelis-luterilaiselle tai ortodoksiselle kirkolle ja niiden seurakunnille.
> Sources: lait/2018/1050-tietosuojalaki.md:219-227

### B-782a0a

> Answer: Ei voida. Seuraamusmaksua ei voida määrätä valtion viranomaisille, valtion liikelaitoksille, kunnallisille viranomaisille, itsenäisille julkisoikeudellisille laitoksille, eduskunnan virastoille, tasavallan presidentin kanslialle, evankelis-luterilaiselle ja ortodoksiselle kirkolle eikä niiden seurakunnille, seurakuntayhtymille ja muille elimille.
> Sources: lait/2018/1050-tietosuojalaki.md:221-229

### B-9d18c7

> Answer: Ei voida. Tietosuojalain seuraamusmaksua ei voida määrätä valtion viranomaisille, valtion liikelaitoksille, kunnallisille viranomaisille, itsenäisille julkisoikeudellisille laitoksille, eduskunnan virastoille, tasavallan presidentin kanslialle eikä evankelis-luterilaiselle tai ortodoksiselle kirkolle, niiden seurakunnille, seurakuntayhtymille ja muille elimille.
> Sources: lait/2018/1050-tietosuojalaki.md:221-229

### B-c94296

> Answer: Ei voida. Seuraamusmaksua ei voida määrätä valtion viranomaisille, valtion liikelaitoksille, kunnallisille viranomaisille, itsenäisille julkisoikeudellisille laitoksille, eduskunnan virastoille, tasavallan presidentin kanslialle eikä evankelis-luterilaiselle tai ortodoksiselle kirkolle tai niiden seurakunnille ja muille elimille.
> Sources: lait/2018/1050-tietosuojalaki.md:221-229

### B-526fed

> Answer: Ei voida. Seuraamusmaksua ei voi määrätä seuraaville:
> - valtion viranomaiset ja valtion liikelaitokset
> - kunnalliset viranomaiset
> - itsenäiset julkisoikeudelliset laitokset
> - eduskunnan virastot ja tasavallan presidentin kanslia
> - evankelis-luterilainen ja ortodoksinen kirkko seurakuntineen, seurakuntayhtymineen ja muine elimineen
> Sources: lait/2018/1050-tietosuojalaki.md:219-227

### B-b61c46

> Answer: Ei voida. Seuraamusmaksua ei voida määrätä valtion viranomaisille, valtion liikelaitoksille, kunnallisille viranomaisille, itsenäisille julkisoikeudellisille laitoksille, eduskunnan virastoille, tasavallan presidentin kanslialle eikä evankelis-luterilaiselle tai ortodoksiselle kirkolle seurakuntineen.
> Sources: lait/2018/1050-tietosuojalaki.md:221-229

### B-d994cd

> Answer: Ei voida. Seuraamusmaksua ei voi määrätä seuraaville:
> - valtion viranomaiset ja liikelaitokset
> - kunnalliset viranomaiset
> - itsenäiset julkisoikeudelliset laitokset
> - eduskunnan virastot ja tasavallan presidentin kanslia
> - evankelis-luterilainen ja ortodoksinen kirkko seurakuntineen
> Sources: lait/2018/1050-tietosuojalaki.md:219-227

### B-f28adb

> Answer: Ei. Seuraamusmaksua ei voi määrätä valtion viranomaisille, valtion liikelaitoksille, kunnallisille viranomaisille, itsenäisille julkisoikeudellisille laitoksille, eduskunnan virastoille, tasavallan presidentin kanslialle eikä evankelis-luterilaiselle tai ortodoksiselle kirkolle ja niiden seurakunnille.
> Sources: lait/2018/1050-tietosuojalaki.md:221-227

## fi-law fl-17

**Question:** Milloin kirjeenä lähetetyn päätöksen katsotaan tulleen vastaanottajan tietoon?

**Reference answer:** Seitsemäntenä päivänä kirjeen lähettämisestä, jollei muuta näytetä; viranomaisen tietoon asia katsotaan tulleen kirjeen saapumispäivänä.

**Expected sources:** lait/2003/434-hallintolaki.md

### B-07a52d

> Answer: Seitsemäntenä päivänä kirjeen lähettämisestä, ellei muuta näytetä (tavallinen tiedoksianto postitse). Viranomaisen tietoon asian katsotaan tulleen jo kirjeen saapumispäivänä.
> Sources: lait/2003/434-hallintolaki.md:565-571

### B-3fbc14

> Answer: Tavallisessa tiedoksiannossa vastaanottajan katsotaan saaneen tiedon seitsemäntenä päivänä kirjeen lähettämisestä, ellei muuta näytetä. Viranomaisen tietoon asian katsotaan tulleen kirjeen saapumispäivänä.
> Sources: lait/2003/434-hallintolaki.md:565-571

### B-7197e5

> Answer: Tavallisessa tiedoksiannossa vastaanottajan katsotaan saaneen tiedon seitsemäntenä päivänä kirjeen lähettämisestä, jollei muuta näytetä. Viranomaisen tietoon asia katsotaan tulleen kirjeen saapumispäivänä.
> Sources: lait/2003/434-hallintolaki.md:569-571

### B-37bb3b

> Answer: Vastaanottajan katsotaan saaneen asiasta tiedon seitsemäntenä päivänä kirjeen lähettämisestä, ellei muuta näytetä. Viranomaisen tietoon asia katsotaan tulleen kirjeen saapumispäivänä.
> Sources: lait/2003/434-hallintolaki.md:565-571

### B-df8b1a

> Answer: Vastaanottajan katsotaan saaneen tiedon seitsemäntenä päivänä kirjeen lähettämisestä, jollei muuta näytetä. Viranomaisen katsotaan saaneen tiedon jo kirjeen saapumispäivänä.
> Sources: lait/2003/434-hallintolaki.md:565-571

### B-76523c

> Answer: Seitsemäntenä päivänä kirjeen lähettämisestä, jollei muuta näytetä. Viranomaisen katsotaan saaneen asiasta tiedon kirjeen saapumispäivänä.
> Sources: lait/2003/434-hallintolaki.md:565-571

### B-7402f4

> Answer: Tavallisessa tiedoksiannossa vastaanottajan katsotaan saaneen tiedon seitsemäntenä päivänä kirjeen lähettämisestä, jollei muuta näytetä. Viranomaisen tietoon asia katsotaan tulleen kirjeen saapumispäivänä.
> Sources: lait/2003/434-hallintolaki.md:569-571

### B-e4b829

> Answer: Tavallisessa tiedoksiannossa vastaanottajan katsotaan saaneen tiedon seitsemäntenä päivänä kirjeen lähettämisestä, ellei muuta näytetä. Viranomaisen tietoon asia katsotaan tulleen kirjeen saapumispäivänä.
> Sources: lait/2003/434-hallintolaki.md:569-571

### B-99ca73

> Answer: Seitsemäntenä päivänä kirjeen lähettämisestä, ellei muuta näytetä. Viranomaisen katsotaan saaneen tiedon kirjeen saapumispäivänä.
> Sources: lait/2003/434-hallintolaki.md:565-571

### B-7cade1

> Answer: Vastaanottajan katsotaan saaneen tiedon seitsemäntenä päivänä kirjeen lähettämisestä, ellei muuta näytetä. Viranomaisen tietoon asia katsotaan tulleen kirjeen saapumispäivänä.
> Sources: lait/2003/434-hallintolaki.md:569-571

## fi-law fl-22

**Question:** Can a hospital give treatment to an unconscious patient who has earlier clearly refused that treatment?

**Reference answer:** No: urgent care is given even without the patient's consent, but not treatment the patient has earlier firmly and validly refused.

**Expected sources:** lait/1992/785-laki-potilaan-asemasta-ja-oikeuksista.md

### B-93e3d2

> Answer: No. Normally a patient must be given the treatment needed to avert a danger to their life or health, even if their wishes cannot be found out because they are unconscious. The exception is when the patient has earlier firmly and validly expressed their will about the treatment. In that case they must not be given treatment that goes against that will.
> Sources: lait/1992/785-laki-potilaan-asemasta-ja-oikeuksista.md:93-95

### B-d25844

> Answer: No. Treatment needed to avert a threat to life or health must normally be given even when the patient's will cannot be found out, for example because they are unconscious. However, if the patient has earlier firmly and validly expressed their will about the treatment, they must not be given treatment that goes against it.
> Sources: lait/1992/785-laki-potilaan-asemasta-ja-oikeuksista.md:93-95

### B-80291a

> Answer: No, not against the patient's will. Treatment needed to avert a danger to an unconscious patient's life or health must be given even if their wishes cannot be found out. But if the patient earlier expressed their will about the treatment firmly and validly, they may not be given treatment that goes against that will.
> Sources: lait/1992/785-laki-potilaan-asemasta-ja-oikeuksista.md:93-95

### B-cf7323

> Answer: No. Hengen tai terveyden vaaran torjumiseksi tarpeellinen hoito on annettava, vaikka potilaan tahdosta ei saada selvitystä tajuttomuuden vuoksi. Jos potilas on kuitenkin aiemmin vakaasti ja pätevästi ilmaissut hoitoa koskevan tahtonsa, hänelle ei saa antaa hoitoa, joka on sen vastainen.
> Sources: lait/1992/785-laki-potilaan-asemasta-ja-oikeuksista.md:93-95

### B-7cdd0d

> Answer: No. Necessary treatment to prevent a danger to life or health must be given even when the patient's will cannot be found out because they are unconscious or for another reason. However, if the patient has earlier firmly and competently expressed their will about the treatment, they may not be given treatment that goes against that will.
> Sources: lait/1992/785-laki-potilaan-asemasta-ja-oikeuksista.md:91-95

### B-b289cd

> Answer: No. Necessary treatment to avert a danger to life or health must be given even when the patient's wishes cannot be found out because they are unconscious. However, if the patient has earlier firmly and validly expressed their will about the treatment, they may not be given treatment that goes against that will.
> Sources: lait/1992/785-laki-potilaan-asemasta-ja-oikeuksista.md:93-95

### B-dbf265

> Answer: No. Necessary treatment to avert a danger to life or health must be given even when the patient's will can't be determined because of unconsciousness. However, if the patient has earlier firmly and validly expressed their will about the treatment, they must not be given treatment against that will.
> Sources: lait/1992/785-laki-potilaan-asemasta-ja-oikeuksista.md:93-95

### B-1b57d6

> Answer: No. Treatment needed to avert a danger to life or health must be given even when the patient's wishes cannot be found out because of unconsciousness. However, if the patient has earlier firmly and validly expressed their will about the treatment, they may not be given treatment against that will.
> Sources: lait/1992/785-laki-potilaan-asemasta-ja-oikeuksista.md:93-95

### B-66c5b8

> Answer: No. Normally, treatment needed to avert a danger to life or health must be given even when the patient's wishes cannot be found out because of unconsciousness. However, if the patient has earlier firmly and validly expressed their will about the treatment, they may not be given treatment that goes against it.
> Sources: lait/1992/785-laki-potilaan-asemasta-ja-oikeuksista.md:93-95

### B-862840

> Answer: No. An unconscious patient must normally be given the treatment needed to avert a danger to life or health, but not treatment that goes against wishes the patient earlier expressed firmly and competently.
> Sources: lait/1992/785-laki-potilaan-asemasta-ja-oikeuksista.md:93-95

## fi-law fl-18

**Question:** Montako henkilöä tarvitaan yhdistyksen perustamiskirjan allekirjoittamiseen?

**Reference answer:** Vähintään kolme yhdistyksen jäseneksi liittyvää.

**Expected sources:** lait/1989/503-yhdistyslaki.md

### B-68cd7d

> Answer: Perustamiskirja on päivättävä, ja sen on allekirjoitettava vähintään kolmen yhdistyksen jäseneksi liittyvän. Perustajana olevan luonnollisen henkilön on oltava täyttänyt 15 vuotta.
> Sources: lait/1989/503-yhdistyslaki.md:62

## pdf-office po-06

**Question:** What kinds of security testing does the sample disclosure policy say are not authorized?

**Reference answer:** Network denial-of-service tests, physical testing, social engineering such as phishing or vishing, and any other non-technical vulnerability testing.

**Expected sources:** office/cisa-bod-20-01-vdp-template.docx

### B-1f92fb

> Answer: The sample policy does not authorize:
> - network denial of service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data
> - physical testing, such as office access, open doors or tailgating
> - social engineering, such as phishing or vishing
> - any other non-technical vulnerability testing
> Sources: office/cisa-bod-20-01-vdp-template.docx:50-53

### B-47588d

> Answer: The sample policy does not authorize:
> - network denial-of-service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data
> - physical testing (for example office access, open doors, tailgating)
> - social engineering (for example phishing, vishing)
> - any other non-technical vulnerability testing
> Sources: office/cisa-bod-20-01-vdp-template.docx:48-53

### B-25c957

> Answer: The sample policy does not authorize:
> - network denial-of-service tests (DoS or DDoS), or other tests that impair access to, or damage, a system or data;
> - physical testing, such as office access, open doors or tailgating;
> - social engineering, such as phishing or vishing;
> - any other non-technical vulnerability testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx:50-53

### B-5bb0bd

> Answer: The sample policy does not authorize:
> - network denial-of-service tests (DoS or DDoS), or other tests that impair access to or damage a system or data;
> - physical testing (e.g. office access, open doors, tailgating);
> - social engineering (e.g. phishing, vishing), or any other non-technical vulnerability testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx:48-53

### B-ab46cc

> Answer: Two kinds are not authorized:
> - network denial of service (DoS/DDoS) tests, or any other test that impairs access to or damages a system or data
> - physical testing (office access, open doors, tailgating), social engineering (phishing, vishing) and any other non-technical vulnerability testing
> Sources: office/cisa-bod-20-01-vdp-template.docx:48-53

### B-5611ac

> Answer: The sample policy does not authorize:
> - network denial-of-service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
> - physical testing (e.g. office access, open doors, tailgating);
> - social engineering (e.g. phishing, vishing);
> - any other non-technical vulnerability testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx:48-53

### B-5fc34c

> Answer: The sample policy does not authorize:
> - network denial-of-service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
> - physical testing (for example office access, open doors, tailgating);
> - social engineering (for example phishing, vishing);
> - any other non-technical vulnerability testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx:50-53

### B-48324d

> Answer: The sample policy says these test methods are not authorized:
> - network denial of service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
> - physical testing (e.g. office access, open doors, tailgating);
> - social engineering (e.g. phishing, vishing);
> - any other non-technical vulnerability testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx:48-53

### B-58c048

> Answer: The template says these test methods are not authorized:
> - network denial of service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
> - physical testing (e.g. office access, open doors, tailgating);
> - social engineering (e.g. phishing, vishing);
> - any other non-technical vulnerability testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx:48-53

### B-eae441

> Answer: The sample policy does not authorize:
> - Network denial-of-service tests (DoS or DDoS), or any other test that impairs access to or damages a system or data.
> - Physical testing (for example office access, open doors, tailgating).
> - Social engineering (for example phishing, vishing), or any other non-technical vulnerability testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx:48-53

## pdf-office po-07

**Question:** May an agency's vulnerability disclosure policy demand the reporter's personal details or restrict testing to U.S. citizens?

**Reference answer:** No. The policy or its implementation must not require submission of personally identifiable information (voluntary contact details may be requested) and must not limit testing solely to vetted registered parties or U.S. citizens.

**Expected sources:** cisa/bod-20-01.pdf

### B-8e1942

> Answer: No to both. The policy must not require reporters to submit personally identifiable information, but agencies may ask reporters to give contact information voluntarily. Reporters must be allowed to stay anonymous. The policy also must not limit testing to "vetted" registered parties or U.S. citizens. It must give authorization to the general public, and everyone must be treated the same regardless of citizenship, location or occupation.
> Sources: cisa/bod-20-01.pdf:page:5:13-21; cisa/bod-20-01.pdf:page:5:34-48 (footnote 13); office/cisa-bod-20-01-vdp-template.docx:88-102

### B-749440

> Answer: No on both counts. The policy must not require reporters to submit personally identifiable information, although agencies may ask them to provide contact information voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens: it must authorize the general public, and everyone must be treated the same regardless of citizenship.
> Sources: cisa/bod-20-01.pdf:page:5:10-17; cisa/bod-20-01.pdf:page:5:40-45

### B-8dd5ec

> Answer: No to both. The policy must not require reporters to submit personally identifiable information, though agencies may ask them to give contact information voluntarily. It must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public.
> Sources: cisa/bod-20-01.pdf:page:5:13-17

### B-caa263

> Answer: No. The policy must not require reporters to submit personally identifiable information, though agencies may ask them to provide contact information voluntarily, and anonymous reports must be allowed. It also must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public.
> Sources: cisa/bod-20-01.pdf:page:5:13-23; office/cisa-bod-20-01-vdp-template.docx:92

### B-784492

> Answer: No to both. The policy, or the way it is carried out, must not require reporters to submit personally identifiable information. Agencies may ask reporters to give contact information voluntarily. The policy also must not limit testing to "vetted" registered parties or U.S. citizens. It must give authorization to the general public, and everyone must be treated the same regardless of citizenship, location or job. Reporters must also be told they can submit anonymously.
> Sources: cisa/bod-20-01.pdf:page:5:10-17,40-45; cisa/bod-20-01.pdf:page:4:20-46

### B-4ce8f4

> Answer: No to both. The policy, or how it is implemented, must not require personally identifiable information, although agencies may ask reporters to give contact information voluntarily. It must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public. It also may not restrict reporters from disclosing vulnerabilities, other than asking for a reasonably time-limited response period.
> Sources: cisa/bod-20-01.pdf:page:5:14-21

### B-34ba62

> Answer: No to both. The policy must not require reporters to submit personally identifiable information, though agencies may ask them to provide contact details voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public. Everyone must be treated the same regardless of citizenship, geography or occupation.
> Sources: cisa/bod-20-01.pdf:page:5:13-21; cisa/bod-20-01.pdf:page:5:34-48

### B-4e6735

> Answer: No. The policy must not require personally identifiable information, although agencies may ask reporters to give contact information voluntarily. It must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public, and everyone must be treated the same regardless of citizenship.
> Sources: cisa/bod-20-01.pdf:page:5:10-17, 38-41

### B-5fbcf4

> Answer: No to both. The policy must not require personally identifiable information, though an agency may ask the reporter to give contact information voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens; the policy must authorize the general public.
> Sources: cisa/bod-20-01.pdf:page:5:10-17

### B-35eea3

> Answer: No to both. The policy must not require reporters to submit personally identifiable information, so anonymous reports must be allowed, although the agency may ask for contact information on a voluntary basis. It also must not limit testing to "vetted" registered parties or U.S. citizens; the policy must authorize the general public.
> Sources: cisa/bod-20-01.pdf:page:5:1-32; office/cisa-bod-20-01-vdp-template.docx:92

## pdf-office po-13

**Question:** Which machine-readable schema formats accompany the election logging data model?

**Reference answer:** XML and JSON schemas generated from the UML model.

**Expected sources:** nist/nist-1500-101-election-event-logging.pdf

### B-9582d2

> Answer: XML and JSON schemas, both generated from the election event logging UML model.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:6:6-11

### B-fdeddc

> Answer: XML and JSON schemas, which were generated from the election event logging UML model.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:6:4-11

### B-a937d4

> Answer: XML and JSON schemas, both generated from the UML model for election event logging.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:9:3-16

### B-04e361

> Answer: XML and JSON schemas. Both were generated from the election event logging UML model.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:6:4-30

### B-e3298f

> Answer: XML and JSON schemas, generated from the UML model. They can be downloaded along with the UML models from NIST's GitHub repository (usnistgov/ElectionEventLogging) or vote.nist.gov.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:6:4-11; nist/nist-1500-101-election-event-logging.pdf:page:32:1-16

### B-bb3f80

> Answer: XML and JSON schemas, generated from the UML model. They can be downloaded together with the specification and the UML models.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:6:4-11; nist/nist-1500-101-election-event-logging.pdf:page:32:1-16

### B-a42657

> Answer: XML and JSON schemas, both generated from the election event logging UML model.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:9:3-8; nist/nist-1500-101-election-event-logging.pdf:page:6:6-11

### B-a0f2a2

> Answer: XML and JSON schemas, both generated from the election event logging UML model.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:6:4-11; nist/nist-1500-101-election-event-logging.pdf:page:9:1-8

### B-d85404

> Answer: XML and JSON schemas, both derived from the UML model. They can be downloaded with the specification and the UML models.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:17:1-6; nist/nist-1500-101-election-event-logging.pdf:page:32:1-16

### B-451ca1

> Answer: XML and JSON schemas, both generated from the election event logging UML model.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:9:3-8

## pdf-office po-14

**Question:** How does the privacy risk worksheet calculate the risk of one potential problem, and how is the risk of the whole data action obtained?

**Reference answer:** Likelihood multiplied by impact per potential problem; the data action's risk is the sum over its potential problems.

**Expected sources:** office/worksheet-3-prioritizing-risk.xlsx

### B-a5afda

> Answer: For each potential problem in a data action, multiply its estimated likelihood by its estimated impact to get the risk for that problem. Add up the risks of all the problems in the data action to get the risk for the data action. In the example, the social media collection's three problems score 161, 50 and 168, for a total of 379.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

### B-5b9fba

> Answer: For each potential problem, the estimated likelihood is multiplied by its estimated impact to give the risk per potential problem. The risk per data action is the sum of those risks across all of its potential problems. In the example, 7×23 + 2×25 + 6×28 = 379.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-12

### B-bf5942

> Answer: For each potential problem, the estimated likelihood is multiplied by its estimated impact to give the risk for that problem. Impact is the sum of the 1-10 scores across the organizational impact factors. The risk of the whole data action is the sum of the risks of all its potential problems.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-6; office/worksheet-3-prioritizing-risk.xlsx:Impact!rows:5-6

### B-bb364b

> Answer: For each potential problem for individuals, the estimated likelihood is multiplied by its estimated impact to give the risk for that problem. The risks of all potential problems in a data action are added together to give the risk for the data action.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-6

### B-e2ce5a

> Answer: The risk of each potential problem is its estimated likelihood multiplied by its estimated impact. The risk of the whole data action is the sum of those per-problem risks. In the example, the three problems for "Collection from the Social Media Site" score 161, 50 and 168, for a total of 379.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

### B-d9804e

> Answer: For each potential problem, the estimated likelihood is multiplied by the estimated impact to give the risk for that problem. The data action's risk is the sum of the risks of all its potential problems. In the example, 7×23=161, 2×25=50 and 6×28=168, which sum to 379.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-6; office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:8-12

### B-9d496a

> Answer: For each potential problem for individuals, the estimated likelihood is multiplied by its estimated impact to give the risk for that problem. The risk for the whole data action is the sum of those per-problem risks. For example, 7×23 + 2×25 + 6×28 = 379.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

### B-be536b

> Answer: For each potential problem for individuals, the estimated likelihood is multiplied by its estimated impact to give the risk for that problem. The risk of a data action is the sum of the risks of all its potential problems. In the example, 7×23 + 2×25 + 6×28 = 379.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-12

### B-fb9003

> Answer: For each potential problem, the estimated likelihood is multiplied by its estimated impact to give the risk for that problem. The risk of the whole data action is the sum of the risks of all its potential problems. For example: 7×23 + 2×25 + 6×28 = 379.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

### B-cee2e4

> Answer: For each potential problem, the estimated likelihood is multiplied by its estimated impact to give the risk for that problem. The risk for the whole data action is the sum of the risks of all its potential problems. In the example, 7×23 + 2×25 + 6×28 = 379. Impact for a problem is the sum of its 1–10 scores on the organizational impact factors.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22; office/worksheet-3-prioritizing-risk.xlsx:Impact!rows:1-18

## pdf-office po-16

**Question:** What system requirement does the controls worksheet example propose for collecting data from the social media site?

**Reference answer:** Configure the API for more granular retrieval (full name and email only), inform users of the collection, and delete unneeded information afterwards.

**Expected sources:** office/worksheet-4-selecting-controls.xlsx

### B-e01a3a

> Answer: For "Collection from the Social Media Site", the worksheet proposes three requirements:
> 1. Configure the API to retrieve information more selectively, pulling only full name and email, with the option to pull the profile photograph if future-proofing requires it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> 
> The first is noted to significantly reduce collection, and the third to decrease the risk of dignity loss.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-14

### B-cd6ea5

> Answer: For "Collection from the Social Media Site", the example proposes three system requirements:
> 1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photo if future needs require it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> 
> Its considerations note that the first option most reduces collection, but the social media site may refuse to reconfigure the API.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-14

### B-8cf17f

> Answer: The example proposes three potential system requirements:
> 1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photo if future needs require it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> 
> The worksheet notes that the social media site might refuse to reconfigure its API.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:1-14

### B-da8263

> Answer: For "Collection from the Social Media Site", the example proposes three requirements:
> 1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photograph later if future-proofing needs it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> 
> The considerations column says option 1 greatly reduces collection and could lower the risk of dignity loss, loss of autonomy and loss of trust. The catch is that the social media site may refuse to reconfigure its API.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:1-14

### B-3216ef

> Answer: The example proposes three requirements:
> 1. Configure the API for more granular retrieval so it pulls only full name and email, with the option to pull the profile photograph if future needs require it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> 
> The worksheet judges the first to be the strongest because it greatly reduces collection. It also notes the social media site may refuse to reconfigure its API.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-9

### B-beb8cc

> Answer: For "Collection from the Social Media Site" (the problem addressed is dignity loss), the example proposes three requirements:
> 1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photograph if future-proofing requires it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> 
> The example notes that the first option greatly reduces collection. It also warns that the social media site may refuse to reconfigure its API.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9

### B-d9205a

> Answer: For "Collection from the Social Media Site", the example proposes three requirements:
> 1. Configure the API to retrieve information more selectively, pulling only full name and email, with the option to pull the profile photograph if future-proofing requires it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-14

### B-ce74ea

> Answer: It proposes three requirements:
> 1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photo if future-proofing requires it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-9

### B-1c956c

> Answer: For "Collection from the Social Media Site" (problem: dignity loss), the proposed requirements are:
> 1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photo if future needs require it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> 
> The worksheet notes that option 1 greatly reduces collection. It also notes that the social media site may refuse to reconfigure its API.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-9

### B-1677d9

> Answer: The example proposes three requirements:
> 1. Configure the API to retrieve information more selectively, pulling only full name and email, with the option to pull the profile photograph if future-proofing requires it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-9

## pdf-office po-17

**Question:** Does a bankruptcy standing trustee have to follow the handbook's practice tips?

**Reference answer:** No: they are encouraged to follow them but the Practice Tips are not mandatory (the Handbook's duties otherwise are).

**Expected sources:** office/ust-handbook-chapter1.docx

### B-c906dd

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but these are not mandatory. They still must comply with all duties under the Bankruptcy Code, the Rules, local rules and court orders.
> Sources: office/ust-handbook-chapter1.docx:9-13

### B-7afbfc

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory.
> Sources: office/ust-handbook-chapter1.docx:9-9

### B-27f579

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but these are not mandatory.
> Sources: office/ust-handbook-chapter1.docx:9

### B-d52770

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory.
> Sources: office/ust-handbook-chapter1.docx:9

### B-c520c5

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory.
> Sources: office/ust-handbook-chapter1.docx:9-9

### B-a6c6d7

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory.
> Sources: office/ust-handbook-chapter1.docx:9-9

### B-547b59

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory.
> Sources: office/ust-handbook-chapter1.docx:9-9

### B-dd5282

> Answer: No. Standing trustees are encouraged to follow the Practice Tips in the Handbook, but the tips are not mandatory.
> Sources: office/ust-handbook-chapter1.docx:9-9

### B-64b04a

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory. The trustee is still accountable for all duties set out in the Handbook and must comply with the Bankruptcy Code, the Rules, local rules and court orders.
> Sources: office/ust-handbook-chapter1.docx:9-11

### B-50032d

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but the Handbook says they are not mandatory.
> Sources: office/ust-handbook-chapter1.docx:9-9

## pdf-office po-24

**Question:** How much money does the sample disclosure policy offer reporters for a valid vulnerability?

**Reference:** not in the documents.

### B-81d6ee

> Answer: None. The sample policy offers no payment. It suggests a statement that reporters have no expectation of payment and expressly waive any future pay claims against the U.S. Government. The directive says agencies may link to a separate paid bug bounty program if one applies.
> Sources: office/cisa-bod-20-01-vdp-template.docx:104; cisa/bod-20-01.pdf:page:5:10-12

### B-b2be75

> Answer: None. The sample policy offers no payment. It suggests a statement that reporters have no expectation of payment and waive any future pay claims against the U.S. Government. BOD 20-01 says an agency may link to a separate bug bounty policy that involves payment, but it does not require bug bounties.
> Sources: office/cisa-bod-20-01-vdp-template.docx:104-104; cisa/bod-20-01.pdf:page:5:9-13; cisa/bod-20-01.pdf:page:3:1-22

### B-3667c4

> Answer: None. The policy must state that reporters receive no payment for submitting vulnerabilities and that by submitting they waive any claim to compensation. Agencies may, where applicable, link to a separate bug bounty program that pays.
> Sources: cisa/bod-20-01.pdf:page:5:10-17; cisa/bod-20-01.pdf:page:3:15-19

