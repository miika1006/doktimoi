# Blind review

## sqlalchemy sa-03

**Question:** One of my columns has a server_default, but for a particular object I want NULL stored. Setting the attribute to None still gives me the default, so what should I assign instead?

**Reference answer:** The null() construct from sqlalchemy, for example data=null(). It goes into the INSERT directly and bypasses client-side and server-side defaults, whereas None is treated as if the attribute had never been set.

**Expected sources:** orm/persistence_techniques.rst

### B-8cbe4e

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`; e.g. `MyObject(id=1, data=null())`). It always puts SQL NULL into the INSERT and skips both client-side and server-side defaults. To make plain `None` store NULL as well, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-230

### B-437870

> Answer: Assign the `null()` SQL construct (`from sqlalchemy import null`; `obj.data = null()`). The ORM puts it straight into the INSERT and skips the defaults. The other option is to declare the type as `String(50).evaluates_none()`, so that `None` is always passed as NULL.
> Sources: orm/persistence_techniques.rst:134-221

### B-f0e044

> Answer: Assign the SQL `null()` construct, for example `MyObject(id=1, data=null())` with `from sqlalchemy import null`. It always puts SQL NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL, declare the type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-230

### B-e4345c

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`), for example `MyObject(data=null())`. The ORM puts NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL for every object, give the column's type `.evaluates_none()` instead.
> Sources: orm/persistence_techniques.rst:178-221

### B-c28225

> Answer: Assign the SQL `null()` construct, e.g. `from sqlalchemy import null; obj = MyObject(id=1, data=null())`. It always puts SQL NULL directly into the INSERT and skips client-side and server-side defaults. The other option works for every object: declare the column type with `.evaluates_none()` (e.g. `String(50).evaluates_none()`), and plain `None` is then stored as NULL.
> Sources: orm/persistence_techniques.rst:180-229

### B-5e4db1

> Answer: Assign the SQL `null()` construct (`from sqlalchemy import null`; `obj.data = null()`). The ORM puts NULL straight into the INSERT and skips client- and server-side defaults. If you want plain `None` to be stored as NULL, declare the type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-230

### B-97b2f0

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`; `obj = MyObject(id=1, data=null())`). The ORM uses it directly, skips both client-side and server-side defaults, and stores NULL. The other way is to declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`. Then assigning plain `None` is always passed through as NULL.
> Sources: orm/persistence_techniques.rst:169-229

### B-8d8fb9

> Answer: Assign the `null()` SQL construct (`from sqlalchemy import null`, e.g. `data=null()`). The ORM then puts NULL directly in the INSERT and skips both client-side and server-side defaults. To make a plain `None` store NULL instead, give the column type `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:170-229

### B-a438be

> Answer: Assigning `None` doesn't work on its own: by default the ORM leaves the column out of the INSERT, so the server default is stored. To store NULL, declare the column's type with `.evaluates_none()`, for example `String(50).evaluates_none()`. The ORM then sends `None` explicitly, skipping client and server defaults, and the database stores NULL.
> Sources: orm/persistence_techniques.rst:179-188, orm/persistence_techniques.rst:214-229

### B-358eb6

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`; `obj = MyObject(data=null())`). It always puts SQL NULL directly into the INSERT and skips both client-side and server-side defaults. The other option is to declare the column type with `.evaluates_none()` (for example `String(50).evaluates_none()`). The ORM then passes `None` through as NULL instead of omitting it.
> Sources: orm/persistence_techniques.rst:134-229

### B-f32d69

> Answer: Assign the `null()` SQL construct (`from sqlalchemy import null`; `obj.data = null()`). The ORM puts SQL NULL straight into the INSERT and skips client- and server-side defaults. The other option is to declare the column type with `.evaluates_none()` (for example `String(50).evaluates_none()`). The ORM then passes plain `None` through as NULL.
> Sources: orm/persistence_techniques.rst:150-230

### B-43296c

> Answer: Assign the `null()` SQL construct (`from sqlalchemy import null`, then `obj.data = null()`). The ORM puts SQL NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to mean NULL every time, declare the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:178-230

### B-6e5e70

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`; e.g. `MyObject(id=1, data=null())`). The ORM puts it straight into the INSERT, skipping client and server defaults, so NULL is stored. To make plain `None` store NULL on every object, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:160-225

### B-2970a4

> Answer: Assign the SQL `null()` construct, e.g. `MyObject(id=1, data=null())` after `from sqlalchemy import null`. It always puts SQL NULL into the INSERT and skips client-side and server-side defaults. Plain `None` counts as "not assigned", so the default is used. If you want `None` itself to mean NULL, declare the type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-221

### B-45fa82

> Answer: Assign the SQL `null()` construct, as in `from sqlalchemy import null` and then `obj.data = null()`. The ORM then puts NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL, declare the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-230

## sqlalchemy sa-05

**Question:** If an UPDATE sets a column to the value it already had, does that row still count in result.rowcount?

**Reference answer:** Yes. rowcount is the number of rows matched by the WHERE clause, no matter whether they were actually modified.

**Expected sources:** tutorial/data_update.rst

### B-4dc139

> Answer: Yes. `rowcount` is the number of rows matched by the WHERE clause, whether or not the row was actually changed. Caveats: it may not be available for UPDATE/DELETE with RETURNING or for executemany runs (this depends on the DBAPI). It is `-1` when the DBAPI can't determine it.
> Sources: tutorial/data_update.rst:325-351

### B-e630c6

> Answer: Yes. rowcount is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Some caveats apply: it is -1 when the DBAPI doesn't report it, availability with executemany depends on the DBAPI, and some third-party drivers don't support it.
> Sources: tutorial/data_update.rst:323-346

### B-988e78

> Answer: Yes. rowcount is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available with RETURNING or executemany, depending on the DBAPI. It is -1 when the DBAPI can't determine it. Some third-party drivers don't support it at all (check `supports_sane_rowcount`).
> Sources: tutorial/data_update.rst:288-351

### B-6f2e4e

> Answer: Yes. rowcount is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available with RETURNING or executemany (this depends on the DBAPI), and it is -1 when the DBAPI can't determine it.
> Sources: tutorial/data_update.rst:288-351

### B-727a4d

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. If the DBAPI can't determine it, the value is -1.
> Sources: tutorial/data_update.rst:323-334

### B-bafcec

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. It may not be available for UPDATE/DELETE with RETURNING or for executemany (this depends on the DBAPI). It is -1 when the DBAPI can't determine it.
> Sources: tutorial/data_update.rst:323-334

### B-cac965

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available with RETURNING or executemany (this depends on the driver), and it is -1 when the driver can't determine it.
> Sources: tutorial/data_update.rst:288-334

### B-db1109

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available with RETURNING or executemany (this depends on the DBAPI), it is -1 when the DBAPI can't determine it, and some third-party drivers don't support it at all (see `supports_sane_rowcount`).
> Sources: tutorial/data_update.rst:288-351

### B-a67695

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available for UPDATE with RETURNING or for executemany runs (this depends on the DBAPI). It is -1 when the DBAPI can't determine it, and some third-party drivers don't support it at all.
> Sources: tutorial/data_update.rst:325-351

### B-06b1d3

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. It may be unavailable when the statement uses RETURNING or executemany, depending on the driver; in that case it is -1.
> Sources: tutorial/data_update.rst:323-334

### B-fdcfb5

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not each row was actually changed. One caveat: if the DBAPI cannot determine the rowcount, the value is -1.
> Sources: tutorial/data_update.rst:325-334

### B-3b7e0d

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Two caveats: it may not be available for UPDATE/DELETE with RETURNING or with executemany, and it is -1 when the DBAPI doesn't report it.
> Sources: tutorial/data_update.rst:323-334

### B-0387d0

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. It may not be available when the statement uses RETURNING or executemany, depending on the DBAPI. When the DBAPI can't determine it, the value is -1.
> Sources: tutorial/data_update.rst:325-334

### B-86d5ec

> Answer: Yes. rowcount is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may be unavailable with RETURNING or executemany, and it is -1 when the DBAPI doesn't report it.
> Sources: tutorial/data_update.rst:323-351

### B-bc8a3b

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not the row actually changed. Caveats: it may not be available when the statement uses RETURNING or runs as executemany, it is -1 when the DBAPI can't determine it, and some third-party drivers don't support it.
> Sources: tutorial/data_update.rst:322-346

## sqlalchemy sa-06

**Question:** I turned on INFO logging for SQLAlchemy while the app was already running, but an open Session still doesn't print its SQL. When does the change take effect?

**Reference answer:** When the next connection is taken from the pool, because the level is only checked at that point. For a Session that is after its current transaction has ended and another has begun.

**Expected sources:** core/engines.rst

### B-ce8ffa

> Answer: The Engine checks the log level only when it gets a new connection from the pool. A Session in the middle of a transaction therefore won't log SQL until that transaction ends and a new one begins with a new connection.
> Sources: core/engines.rst:541-557

### B-735ab6

> Answer: The Engine checks the log level only when it takes a new connection from the pool. A Session that is in a transaction therefore won't log SQL until that transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-b630b4

> Answer: The Engine checks the log level only when it gets a new connection from the pool. An active Connection, or a Session in the middle of a transaction, won't log SQL until a new connection is procured. For a Session, that means after the current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-1c67d8

> Answer: The Engine checks the log level only when it gets a new connection from the pool. An active Session therefore won't log under the new setting until its current transaction ends and a new one begins.
> Sources: core/engines.rst:546-557

### B-26194f

> Answer: Only once a new Connection is taken from the pool. The Engine checks the logging level only at connection checkout. A Session that is in a transaction will therefore start logging only after its current transaction ends and a new one begins.
> Sources: core/engines.rst:540-556

### B-b71efd

> Answer: The Engine checks the log level only when it gets a new connection from the pool. An active Session in a transaction won't log SQL under the new setting until its current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-22b869

> Answer: The Engine checks the logging level only when a new connection is taken from the pool. An active Connection, or a Session that is in a transaction, won't log SQL under the new setting until it gets a new connection. For a Session, that happens after the current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-a94490

> Answer: The Engine only checks the log level when a new connection is taken from the pool. An active Session therefore won't log SQL until its current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-7b910e

> Answer: SQLAlchemy only checks the log level when a new connection is taken from the pool. For a Session that is already in a transaction, the new setting applies once the current transaction ends and a new one begins.
> Sources: core/engines.rst:546-558

### B-70d5a7

> Answer: The Engine only checks the log level when a new connection is taken from the pool. An active Connection, or a Session in the middle of a transaction, won't log under the new setting until it gets a new connection. For a Session, that happens after the current transaction ends and a new one begins. (By default the `sqlalchemy` loggers are at WARNING.)
> Sources: core/engines.rst:539-556

### B-80e2ac

> Answer: The Engine checks the logging level only when it gets a new connection from the pool. A Connection that is already active, or a Session in the middle of a transaction, won't log SQL under the new setting until it gets a new connection. For a Session, that happens after the current transaction ends and a new one begins.
> Sources: core/engines.rst:544-557

### B-7dc2bc

> Answer: SQLAlchemy checks the log level only when a new connection is taken from the pool. For a Session this means after its current transaction ends and a new one begins. Until then, active Connections or Sessions in a transaction don't log SQL under the new settings.
> Sources: core/engines.rst:546-557

### B-c6ad1d

> Answer: The Engine checks the log level only when it gets a new connection from the pool. A Session that is in a transaction therefore starts logging under the new setting only after its current transaction ends and a new one begins with a new connection.
> Sources: core/engines.rst:544-556

### B-a66974

> Answer: The Engine checks the logging level only when it gets a new connection from the pool. A Session already in a transaction won't log SQL under the new settings until that transaction ends and a new one begins. An active Connection likewise waits until a new Connection is obtained.
> Sources: core/engines.rst:544-556

### B-51c410

> Answer: The Engine checks the log level only when it gets a new connection from the pool. A Session that is in a transaction won't log SQL under the new setting until that transaction ends and a new one begins with a new connection.
> Sources: core/engines.rst:544-556

## sqlalchemy sa-09

**Question:** My mapped dataclass fills a column through default_factory, but rows I add with a plain insert() statement don't get that value. What should I use instead?

**Reference answer:** insert_default. default_factory only runs when an object is constructed, so a plain insert() never uses it, while insert_default applies to every INSERT statement.

**Expected sources:** faq/ormconfiguration.rst

### B-233adb

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it does nothing for a plain `insert()`. It only applies to unit-of-work inserts (Session.add plus flush/commit). `insert_default` applies to INSERT statements however they are run.
> Sources: faq/ormconfiguration.rst:431-445

### B-365157

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it has no effect on a plain `insert()`. `insert_default` applies to INSERT statements however they are run.
> Sources: faq/ormconfiguration.rst:431-442

### B-97b71f

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it has no effect on a plain `insert()` statement. It only helps for objects saved through the unit of work (Session.add plus flush/commit). `insert_default` applies to INSERT statements however they are run.
> Sources: faq/ormconfiguration.rst:420-473

### B-d19b18

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is dataclass-only and runs only when the object is constructed, so a plain `insert()` never uses it. `insert_default` applies to every INSERT, however it is run.
> Sources: faq/ormconfiguration.rst:431-442

### B-a7e6bd

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is for dataclasses only and runs only when the object is constructed, so a plain `insert()` never uses it. `insert_default` applies to every INSERT, however it is run. Note that the dataclass `default` cannot be used together with `insert_default`.
> Sources: faq/ormconfiguration.rst:431-442, faq/ormconfiguration.rst:412-418

### B-dd61e7

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is dataclass-only and runs only when the object is constructed, so it doesn't apply to a plain `insert()`; it only works for unit-of-work inserts (`Session.add` plus flush/commit). `insert_default` applies to every INSERT, however it is run. Alternatively, `default` (scalar) is also used in INSERT statements; use one or the other, not both.
> Sources: faq/ormconfiguration.rst:420-474

### B-442fe7

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when an object is constructed, so it doesn't apply to a plain `insert()`. `insert_default` applies to every INSERT, however it is issued.
> Sources: faq/ormconfiguration.rst:420-473

### B-257f87

> Answer: Use `mapped_column(insert_default=...)` instead. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It therefore works for unit-of-work inserts (`Session.add()` with flush/commit) but not for a plain `insert()`. `insert_default` applies to INSERT statements however they are run.
> Sources: faq/ormconfiguration.rst:431-445

### B-957707

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` works only for dataclasses and only runs when the object is constructed, that is, for objects saved through `Session.add()` and flush or commit. It doesn't apply to a plain `insert()` statement.
> Sources: faq/ormconfiguration.rst:431-442

### B-3a2495

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It does not apply to a plain `insert()`, only to unit-of-work inserts (`Session.add` plus flush/commit). `insert_default` applies to INSERT statements no matter how they are run.
> Sources: faq/ormconfiguration.rst:431-445

### B-5f01d7

> Answer: Use `mapped_column(insert_default=...)`, which accepts a callable. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It has no effect on a plain `insert()` and only helps with unit-of-work inserts (`Session.add()` + flush/commit). `insert_default` applies to every INSERT however it is run, but the constructed object will show `None` for that attribute.
> Sources: faq/ormconfiguration.rst:420-446, faq/ormconfiguration.rst:447-473

### B-d6abc7

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so a plain `insert()` doesn't use it; it only helps with `Session.add()` plus flush or commit. `insert_default` applies to every INSERT, however it is run.
> Sources: faq/ormconfiguration.rst:431-442

### B-6e7c27

> Answer: Use `mapped_column(insert_default=...)`, which accepts a callable. `default_factory` is a dataclass-only setting that runs only when the object is constructed, so it has no effect on a plain `insert()`. It only applies to unit-of-work inserts (Session.add plus flush/commit). `insert_default` applies to every INSERT however it is run. It can't be combined with `default` on the same column.
> Sources: faq/ormconfiguration.rst:412-445

### B-9801c3

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is applied only through the unit of work (`Session.add()` with flush/commit). `insert_default` applies to INSERT statements however they are run. The catch is that the new object shows `None` for the attribute until the INSERT. `default` and `insert_default` are alternatives: use one or the other, not both.
> Sources: faq/ormconfiguration.rst:420-474

### B-8549cd

> Answer: Use `mapped_column(insert_default=...)`, which accepts a callable. `default_factory` is a dataclass-only option that runs only when the object is constructed, so it works only with unit-of-work inserts (`Session.add()` followed by flush or commit), not with a plain `insert()`. In a dataclass mapping, `insert_default` cannot be combined with `default`.
> Sources: faq/ormconfiguration.rst:389-474

## sqlalchemy sa-11

**Question:** What happens to the association object in between when I set a scalar association proxy to None?

**Reference answer:** It stays in place, unless the proxy was created with cascade_scalar_deletes=True; then it is removed as well.

**Expected sources:** orm/extensions/associationproxy.rst

### B-e2a42b

> Answer: Without `cascade_scalar_deletes`, the association object (`a.ab`) stays in place. With `cascade_scalar_deletes=True`, setting the proxy to None removes it as well (`a.ab is None`).
> Sources: orm/extensions/associationproxy.rst:662-673

### B-c6dd97

> Answer: By default the association object stays in place (e.g. `a.ab` remains). It is removed only if `AssociationProxy.cascade_scalar_deletes=True` is set. Collection-based proxies behave differently: they always remove the association object, and the relationship cascade decides whether the row is deleted.
> Sources: orm/extensions/associationproxy.rst:669-680

### B-de521c

> Answer: By default the association object stays in place (e.g. `a.ab` remains). It is removed only when `AssociationProxy.cascade_scalar_deletes` is set; then `a.b = None` also makes `a.ab` None. Proxies to collections behave differently: there the association object is always removed.
> Sources: orm/extensions/associationproxy.rst:669-678

### B-81c709

> Answer: By default (`cascade_scalar_deletes` not set), the association object (e.g. `a.ab`) stays in place. With `AssociationProxy.cascade_scalar_deletes=True`, setting the proxy to None also removes it (`a.ab is None`). Collection-based proxies behave differently: they always remove the association object.
> Sources: orm/extensions/associationproxy.rst:669-680

### B-07bdf3

> Answer: Without `cascade_scalar_deletes`, the association object (`a.ab`) stays in place. With `cascade_scalar_deletes=True`, setting the proxy to `None` removes it as well, so `a.ab is None`. (Collection-based proxies always remove the association object; whether its row is deleted depends on the relationship cascade.)
> Sources: orm/extensions/associationproxy.rst:653-682

### B-c39384

> Answer: By default the association object stays in place. It is removed only if `cascade_scalar_deletes=True` is set on the association proxy (`a.b = None` then also makes `a.ab` None). Collection-based proxies behave differently: the association object is always removed, and whether the row is deleted depends on the relationship cascade.
> Sources: orm/extensions/associationproxy.rst:623-690

### B-b92583

> Answer: By default (`cascade_scalar_deletes` not set), the association object (`a.ab`) stays in place. With `cascade_scalar_deletes=True`, setting the proxy to None removes the association object as well. Collection-based proxies behave differently: they always remove the association object.
> Sources: orm/extensions/associationproxy.rst:623-682

### B-2f1769

> Answer: The association object stays in place, unless `AssociationProxy.cascade_scalar_deletes=True` is set; then setting the proxy to None removes it too (`a.ab` becomes None). Collection-based proxies behave differently: they always remove the association object.
> Sources: orm/extensions/associationproxy.rst:669-678

### B-2bec80

> Answer: By default (`cascade_scalar_deletes` not set), the association object (e.g. `a.ab`) stays in place. With `cascade_scalar_deletes=True`, setting the proxy to None removes it too (`a.ab is None`). Collection-based proxies behave differently: they always remove the association object, and whether the row is deleted depends on the relationship's cascade setting.
> Sources: orm/extensions/associationproxy.rst:623-682

### B-35e8b8

> Answer: By default the association object stays in place, so after `a.b = None`, `a.ab` still exists. It is removed only if `AssociationProxy.cascade_scalar_deletes` is set; then `a.ab` becomes None. Collection-based proxies behave differently: they always remove the association object, and whether its row is deleted depends on the relationship's cascade setting.
> Sources: orm/extensions/associationproxy.rst:669-680

### B-a44da3

> Answer: By default (`cascade_scalar_deletes` not set), the association object (such as `a.ab`) stays in place. With `AssociationProxy.cascade_scalar_deletes=True`, setting the proxy to None also removes it (`a.ab` becomes None). Collection-based proxies behave differently: their association object is always removed, and whether the row is deleted depends on the relationship cascade.
> Sources: orm/extensions/associationproxy.rst:669-678

### B-5a1039

> Answer: If `AssociationProxy.cascade_scalar_deletes` is not set, the association object stays in place. With `cascade_scalar_deletes=True`, setting the proxy to None also removes it (`a.ab` becomes None). Collection-based proxies always remove the association object.
> Sources: orm/extensions/associationproxy.rst:669-680

### B-8f5956

> Answer: By default (`cascade_scalar_deletes` not set), the association object, such as `a.ab`, stays in place. With `cascade_scalar_deletes=True`, setting the proxy to None also removes it, so `a.ab` becomes None. Collection-based proxies behave differently: they always remove the association object, and whether the row is deleted depends on the relationship's cascade.
> Sources: orm/extensions/associationproxy.rst:640-678

### B-657cb2

> Answer: By default (`cascade_scalar_deletes` not set), the association object (e.g. `a.ab`) stays in place. With `cascade_scalar_deletes=True`, setting the proxy to None removes the association object too (`a.ab is None`).
> Sources: orm/extensions/associationproxy.rst:653-682

### B-4bc75a

> Answer: By default the association object (e.g. `a.ab`) stays in place. It is removed only when `cascade_scalar_deletes=True` is set on the association proxy, so that `a.b = None` makes `a.ab` None as well. Collection-based proxies behave differently: their association object is always removed, and whether the row is deleted depends on the relationship cascade.
> Sources: orm/extensions/associationproxy.rst:660-678

## sqlalchemy sa-12

**Question:** We still pass future=True to create_engine from our 1.4 days. Is that a problem in 2.x, or can it stay?

**Reference answer:** It can stay. The parameter is kept for backwards compatibility, but if it is given at all, its value has to be True.

**Expected sources:** core/future.rst

### B-ea6e72

> Answer: It can stay. In 2.x the `future` parameter of `create_engine()` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-472158

> Answer: It can stay. In 2.x the `future` parameter on `create_engine` and `Session` still exists for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-90462e

> Answer: It can stay. In 2.0, the `future` parameter on `create_engine()` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-ef6d36

> Answer: It can stay. In 2.0 the `future` parameter of `create_engine` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-3aed62

> Answer: It can stay. In 2.0, `future` on `create_engine()` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-50f9de

> Answer: It can stay. In 2.x the `future` parameter on `create_engine()` and `Session` is still accepted for backward compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-6b9d53

> Answer: It can stay. In 2.x the `future` parameter on `create_engine` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-a0ebad

> Answer: It can stay. In 2.0 the `future` parameter on `create_engine` and `Session` is still accepted for backward compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-5afc4f

> Answer: It can stay. In 2.x the `future` parameter on `create_engine()` and `Session` remains for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-ecdbf2

> Answer: It can stay. In 2.0 the `future` parameter of `create_engine` (and `Session`) is kept for backward compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-63518a

> Answer: It can stay. In 2.0 the `future` parameter of `create_engine()` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-938f90

> Answer: It can stay. In 2.x the `future` parameter of create_engine and Session is still accepted for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-198e3d

> Answer: It can stay. In 2.x the `future` parameter on `create_engine` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-2e5c23

> Answer: It can stay. In 2.0, the `future` parameter of create_engine and Session is still accepted for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-ffaaf8

> Answer: It can stay. In 2.0 the `future` parameter on `create_engine` and `Session` is still accepted for backward compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

## sqlalchemy sa-14

**Question:** Which kind of bulk INSERT, UPDATE or DELETE through Session.execute() can't give me rows back with returning()?

**Reference answer:** Bulk UPDATE by primary key, that is update() executed with a list of dictionaries that contain the primary keys. All the other forms support RETURNING.

**Expected sources:** orm/queryguide/dml.rst

### B-e6a850

> Answer: "Bulk UPDATE by primary key", meaning `update(User)` with a list of parameter dictionaries. It runs through DBAPI executemany, which normally can't return rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:776-811

### B-104be0

> Answer: "Bulk UPDATE by primary key" mode, which means passing `update(Model)` with a list of parameter dictionaries that each contain a full primary key. It uses DBAPI executemany, which normally doesn't return result rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:776-811

### B-881151

> Answer: The ORM "bulk UPDATE by primary key" form, meaning `update(Model)` with a list of parameter dictionaries passed to `Session.execute()`. It uses DBAPI executemany, which usually cannot return rows. Bulk INSERT, INSERT with values, upsert, and UPDATE/DELETE with WHERE criteria all support RETURNING.
> Sources: orm/queryguide/dml.rst:30-45, orm/queryguide/dml.rst:808-811

### B-479f7c

> Answer: The "bulk UPDATE by primary key" form, where you pass a list of parameter dictionaries. It runs through DBAPI executemany, which normally can't return rows, so RETURNING isn't available there.
> Sources: orm/queryguide/dml.rst:808-811

### B-f3d09b

> Answer: The "bulk UPDATE by primary key" mode, where you pass a list of parameter dictionaries. It runs as a DBAPI executemany, which normally doesn't return result rows.
> Sources: orm/queryguide/dml.rst:808-811

### B-6b35f7

> Answer: "Bulk UPDATE by primary key", i.e. an `update()` run with a list of parameter dictionaries. That list makes the driver use executemany, which usually doesn't return rows. ORM UPDATE and DELETE with custom WHERE criteria do support `returning()`, and bulk INSERT supports RETURNING too.
> Sources: orm/queryguide/dml.rst:802-811, orm/queryguide/dml.rst:1156-1185

### B-8d64c7

> Answer: "Bulk UPDATE by primary key", meaning an `update()` run with a list of parameter dictionaries. It uses DBAPI executemany, which usually doesn't return result rows. The older legacy bulk methods, such as `bulk_insert_mappings`, also don't support RETURNING.
> Sources: orm/queryguide/dml.rst:808-811; orm/queryguide/dml.rst:585-593

### B-e86247

> Answer: "Bulk UPDATE by primary key", meaning `Session.execute(update(Model), [list of parameter dicts])`. It runs through DBAPI executemany, which usually doesn't return rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:808-822

### B-7cf831

> Answer: The ORM "bulk UPDATE by primary key", meaning `update(Model)` with a list of parameter dictionaries. It uses DBAPI executemany, which normally doesn't return rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:808-811

### B-b1101a

> Answer: "Bulk UPDATE by primary key" (an ORM `update()` with a list of parameter dictionaries) doesn't support RETURNING. It uses DBAPI executemany, which usually returns no rows.
> Sources: orm/queryguide/dml.rst:802-811

### B-47efc3

> Answer: "Bulk UPDATE by primary key", meaning an `update()` passed to `Session.execute()` together with a list of parameter dictionaries. It runs through DBAPI executemany, which normally doesn't return result rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:808-811

### B-a8c54b

> Answer: The "bulk UPDATE by primary key" mode, meaning `update(Model)` passed to `Session.execute()` with a list of parameter dictionaries. It runs as executemany, which usually can't return rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:776-811

### B-76d031

> Answer: "Bulk UPDATE by primary key", meaning `update(...)` run with a list of parameter dictionaries. It uses DBAPI executemany, which usually doesn't return rows. RETURNING does work with ORM bulk INSERT, upserts, and UPDATE/DELETE with custom WHERE criteria.
> Sources: orm/queryguide/dml.rst:808-811, orm/queryguide/dml.rst:1158-1189, orm/queryguide/dml.rst:691-716

### B-2a7d03

> Answer: The "bulk UPDATE by primary key" form, i.e. an `update()` passed with a list of parameter dictionaries. It uses DBAPI executemany, which usually doesn't support result rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:808-811

### B-67c223

> Answer: "Bulk UPDATE by primary key", i.e. `Session.execute(update(Model), [list of parameter dicts])`. It runs through DBAPI executemany, which normally can't return rows, so RETURNING is not available.
> Sources: orm/queryguide/dml.rst:776-811

## sqlalchemy sa-15

**Question:** What column type do I get on PostgreSQL when I annotate an attribute as Mapped[Literal['new', 'done']]?

**Reference answer:** VARCHAR, not a native enum type, because native_enum defaults to False for typing.Literal. For a native type you have to supply an explicit sqlalchemy.Enum with a name.

**Expected sources:** orm/declarative_tables.rst

### B-6ddb1e

> Answer: `VARCHAR`. An `Enum` built from a `typing.Literal` defaults to `native_enum=False`, so no type name is generated and no `CREATE TYPE` is used. For a native PostgreSQL enum, give an explicit `sqlalchemy.Enum(..., name="...")` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1598

### B-78d436

> Answer: A non-native Enum stored as `VARCHAR`. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `sqlalchemy.Enum(..., name=...)`, either in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1537-1580

### B-5fd5f4

> Answer: A non-native `Enum`, stored as `VARCHAR`. For `typing.Literal`, `native_enum` defaults to False and no name is generated. To get a PostgreSQL `CREATE TYPE` enum, you must give an explicit `sqlalchemy.Enum(..., name=...)`, either in `type_annotation_map` or in the mapping.
> Sources: orm/declarative_tables.rst:1415-1425, orm/declarative_tables.rst:1534-1574

### B-648695

> Answer: A non-native Enum, which is VARCHAR. For `typing.Literal`, `native_enum` defaults to False, no type name is generated, and no `CREATE TYPE` is emitted. To get a PostgreSQL `CREATE TYPE` enum, you must use an explicit `Enum(..., name=...)`, for example in the type map.
> Sources: orm/declarative_tables.rst:1534-1573

### B-c487cf

> Answer: `VARCHAR`. A `typing.Literal` maps to `Enum` with `native_enum=False`, and no type name is generated. To get a PostgreSQL `CREATE TYPE` enum, use an explicit `Enum` in the type map or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1407-1421, orm/declarative_tables.rst:1534-1573

### B-319aa2

> Answer: A non-native `Enum`, stored as VARCHAR. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated. To get a PostgreSQL `CREATE TYPE` enum, you must use an explicit `Enum` in the type map or the mapping.
> Sources: orm/declarative_tables.rst:1415-1425, orm/declarative_tables.rst:1536-1562

### B-21af89

> Answer: A non-native `Enum`, which means VARCHAR. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `sqlalchemy.Enum(..., name=...)` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1598

### B-c46201

> Answer: A non-native `Enum`, stored as `VARCHAR`. For `typing.Literal`, `native_enum` defaults to False, so no name is generated and no PostgreSQL `CREATE TYPE` is made. You can change this through `type_annotation_map`.
> Sources: orm/declarative_tables.rst:1407-1421, orm/declarative_tables.rst:1534-1557, orm/declarative_tables.rst:1615-1625

### B-a9ba67

> Answer: An `Enum` type, which on PostgreSQL becomes a native `CREATE TYPE ... AS ENUM`. PostgreSQL's `CREATE TYPE` needs an explicit name. To control that name, use an explicit `sqlalchemy.Enum("new", "done", name="...")`, either in `type_annotation_map` or in `mapped_column()`. Otherwise a special fallback rule supplies the name.
> Sources: orm/declarative_tables.rst:1444-1463, orm/declarative_tables.rst:1545-1580

### B-336aa4

> Answer: `Literal` is linked automatically to the SQLAlchemy `Enum` type. On PostgreSQL that means a native ENUM, created with `CREATE TYPE ... AS ENUM (...)`; the documents show this for an `enum.Enum` class and say a `Literal` of strings works the same way. This is implicitly `type_annotation_map = {typing.Literal: sqlalchemy.Enum(enum.Enum)}`. The Literal must consist entirely of strings.
> Sources: orm/declarative_tables.rst:1415-1500

### B-9a36e0

> Answer: A non-native `Enum`, stored as `VARCHAR`. With `typing.Literal`, `native_enum` defaults to False and no name is generated. To get a PostgreSQL `CREATE TYPE`, declare an explicit `Enum(..., name="...")` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1536-1600

### B-21411a

> Answer: An `Enum` that defaults to `native_enum=False`. No type name is generated, so on PostgreSQL the column is `VARCHAR`. To get a PostgreSQL `CREATE TYPE` enum, use an explicit `Enum(..., name=...)`, either in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1483-1580

### B-5819a2

> Answer: A non-native `Enum`, which is `VARCHAR`. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated. To get a PostgreSQL `CREATE TYPE` enum, you must use an explicit `Enum` (in the type map or on the column).
> Sources: orm/declarative_tables.rst:1534-1573

### B-879a93

> Answer: A `typing.Literal` maps to `Enum` with `native_enum=False` by default. No type name is generated, so on PostgreSQL you get `VARCHAR`, not `CREATE TYPE`. To get a native PostgreSQL enum, give an explicit `sqlalchemy.Enum(..., name="...")`, either in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1598, orm/declarative_tables.rst:1415-1425

### B-b277bc

> Answer: You get `VARCHAR`. A `typing.Literal` maps to SQLAlchemy `Enum` with `native_enum=False` by default, so no name is generated and no PostgreSQL `CREATE TYPE` is made. A Python `enum.Enum` is different: it defaults to a native enum and does create one.
> Sources: orm/declarative_tables.rst:1407-1421, orm/declarative_tables.rst:1534-1557

## sqlalchemy sa-16

**Question:** In our tests the Session is bound to a connection whose outer transaction gets rolled back at the end. How do I set up the Session so that the tested code can call commit() and rollback() without touching that outer transaction?

**Reference answer:** Pass join_transaction_mode="create_savepoint" together with bind=connection. The Session then works with SAVEPOINTs for its own commit and rollback and leaves the external transaction as it was.

**Expected sources:** orm/session_transaction.rst

### B-2b715b

> Answer:
> 1. Open a Connection and begin a non-ORM transaction on it (a SAVEPOINT is optional).
> 2. Create the Session bound to that connection: `Session(bind=connection, join_transaction_mode="create_savepoint")`.
> 
> The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK. This leaves the outer transaction as it was, and your teardown can roll it back.
> Sources: orm/session_transaction.rst:651-691

### B-df7308

> Answer: Open a Connection and begin a transaction (optionally a SAVEPOINT too). Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK and leaves the outer transaction as it found it. At teardown, roll back the outer transaction.
> Sources: orm/session_transaction.rst:651-696

### B-a954b6

> Answer: Open a Connection, begin the outer transaction (optionally a SAVEPOINT too), then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, and the outer transaction stays as it was, so the test teardown can still roll it back.
> Sources: orm/session_transaction.rst:651-691

### B-be9213

> Answer: Open a Connection and begin the outer transaction on it. Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so the outer transaction is left as it was. At teardown, call `session.close()` and then roll back the outer transaction, which undoes everything, including the commits.
> Sources: orm/session_transaction.rst:636-707

### B-1c86cb

> Answer: Bind the Session to the test connection and set `join_transaction_mode="create_savepoint"`, as in `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The tested code's `commit()` and `rollback()` then work on SAVEPOINTs. At teardown, roll back the outer transaction to undo everything.
> Sources: orm/session_transaction.rst:636-699

### B-d19d23

> Answer: Open a connection and start the outer transaction (`trans = connection.begin()`). Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The tested code's `commit()` and `rollback()` then only work on a SAVEPOINT. At teardown, call `session.close()` and then `trans.rollback()`, which undoes everything, including the commits.
> Sources: orm/session_transaction.rst:636-707

### B-cbde93

> Answer: Open a Connection and begin a transaction on it (optionally also a SAVEPOINT). Then create `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session uses new SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so the outer transaction is left as it was and can be rolled back at the end.
> Sources: orm/session_transaction.rst:651-691

### B-abc445

> Answer: Open a connection and call `connection.begin()`. Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session uses SAVEPOINTs for its BEGIN, COMMIT and ROLLBACK and leaves the outer transaction as it found it. At teardown, roll back the outer transaction and close the connection.
> Sources: orm/session_transaction.rst:640-700

### B-19183e

> Answer: Bind the Session to the connection with `join_transaction_mode="create_savepoint"`, e.g. `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for BEGIN/COMMIT/ROLLBACK and leaves the outer transaction as it was. In teardown, close the session, roll back the outer transaction and close the connection. Since 2.0, no event handlers are needed.
> Sources: orm/session_transaction.rst:636-713

### B-7427a3

> Answer:
> 1. Open a connection and call `connection.begin()`.
> 2. Create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so `commit()` and `rollback()` leave the outer transaction as it was.
> 3. At teardown, close the session, roll back the outer transaction and close the connection.
> 
> Since 2.0, you no longer need event handlers to reset the nested transaction.
> Sources: orm/session_transaction.rst:636-713

### B-9e7c87

> Answer: 
> 1. Open a Connection and begin a transaction on it (`self.trans = self.connection.begin()`).
> 2. Create the Session with `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so the tested code can call `commit()` and `rollback()` and the outer transaction stays as it was.
> 3. At teardown, call `session.close()` and then `self.trans.rollback()`. This reverts everything, including commits.
> 
> Since 2.0, no event handlers are needed to reset the nested transaction.
> Sources: orm/session_transaction.rst:636-707

### B-1b7fb5

> Answer: Open a Connection, start the outer transaction (`connection.begin()`), and create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK and leaves the outer transaction as it found it. Roll that transaction back in teardown.
> Sources: orm/session_transaction.rst:651-658, orm/session_transaction.rst:678-691

### B-f643e1

> Answer: Open a connection, call `connection.begin()`, then create `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN, COMMIT and ROLLBACK, and leaves the outer transaction as it was. At teardown, close the session, roll back the outer transaction and close the connection.
> Sources: orm/session_transaction.rst:636-713

### B-493209

> Answer: Open a Connection, start the outer transaction with `connection.begin()`, and create `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN, COMMIT and ROLLBACK, and leaves the outer transaction in the state it was passed in. At teardown, roll back that outer transaction.
> Sources: orm/session_transaction.rst:651-691

### B-afca93

> Answer: Bind the Session to the connection with `join_transaction_mode="create_savepoint"`, for example `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The tested code can then call `commit()` and `rollback()`. In teardown, close the session and roll back the outer transaction with `self.trans.rollback()`, which undoes everything, including commits.
> Sources: orm/session_transaction.rst:636-707

## sqlalchemy sa-18

**Question:** I added ?mode=ro to the file URL of my SQLite database, but the option seems to be ignored. What is missing?

**Reference answer:** uri=true has to be in the URL as well, for example sqlite:///file:mydb?mode=ro&uri=true. Without it the name is treated as an ordinary filename and options such as mode have no effect.

**Expected sources:** errors.rst

### B-c12436

> Answer: SQLite reads options like `mode=ro` only when URI filenames are turned on. For the `sqlite3` driver that means `uri=true` has to be passed to `connect()`. Otherwise the pysqlite driver ignores the query arguments and warns "Query string argument(s) … are not accepted by the pysqlite driver and are being ignored".
> Sources: errors.rst:307-314

### B-e273ab

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. Without it the database name is treated as an ordinary filename and the extra query arguments have no effect. Options meant for the sqlite3 driver itself can also go through `connect_args`.
> Sources: errors.rst:307-334

### B-ef3633

> Answer: URI filenames must be turned on. SQLite reads options like `file:mydb?mode=ro` only when URI filenames are enabled. For the `sqlite3` driver, that means passing `uri=true` to its `connect()` function. Otherwise the pysqlite driver ignores the query-string arguments and warns about them.
> Sources: errors.rst:307-314

### B-db81e3

> Answer: Turn on URI filenames. SQLite reads options like `file:mydb?mode=ro` only when URI filenames are enabled, and for the `sqlite3` driver that means passing `uri=true` to its `connect()` function, i.e. adding `uri=true` to the URL query string. Otherwise pysqlite ignores the option and gives a warning.
> Sources: errors.rst:307-338

### B-7fd500

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. Without it the database name is treated as an ordinary filename and the other query arguments have no effect.
> Sources: errors.rst:307-338

### B-37aec2

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite only reads URI filename options like `mode` when URI filenames are enabled. Without `uri=true`, SQLAlchemy doesn't add unrecognised arguments to the URI filename.
> Sources: errors.rst:310-331

### B-dedb1b

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI options only when URI filenames are enabled. Without `uri=true`, the extra query arguments aren't added to the SQLite filename.
> Sources: errors.rst:310-331

### B-aa572e

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. Without it the database name is treated as an ordinary filename and the query arguments have no effect. Arguments meant for the sqlite3 driver itself can also go through `connect_args`.
> Sources: errors.rst:307-338

### B-28051a

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite only reads options in the filename when URI filenames are turned on. Without `uri=true`, SQLAlchemy doesn't add unrecognized query arguments to the SQLite URI filename.
> Sources: errors.rst:310-331

### B-33d58d

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI-filename options only when URI filenames are enabled. Without `uri=true`, query arguments the driver doesn't recognize are not added to the SQLite URI filename, and SQLAlchemy warns about them.
> Sources: errors.rst:310-331

### B-daa54a

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads these options only when URI filenames are enabled. Without `uri=true`, query arguments the driver doesn't recognise are not added to the SQLite URI filename.
> Sources: errors.rst:310-331

### B-7f4fdf

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI options such as `mode` only when URI filenames are enabled. Without `uri=true`, the argument is not appended to the SQLite URI filename and a warning is issued.
> Sources: errors.rst:310-331

### B-39abed

> Answer: URI filenames have to be turned on. SQLite only reads options like `file:mydb?mode=ro` when URI filenames are enabled, and with the `sqlite3` driver that means passing `uri=true` to `connect()`. Otherwise pysqlite ignores those query arguments and warns about it.
> Sources: errors.rst:307-314

### B-c2e7f9

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads options in the filename only when URI filenames are enabled. Without `uri=true`, query arguments the driver doesn't recognize are ignored and a warning is issued.
> Sources: errors.rst:307-332

### B-0a7950

> Answer: URI filenames must be turned on with `uri=true`. SQLite only reads options like `mode=ro` when URI filenames are enabled, so add it to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. Without `uri=true`, query arguments the driver doesn't recognize aren't passed on as part of the SQLite URI filename.
> Sources: errors.rst:310-331

## sqlalchemy sa-19

**Question:** We run several asyncio event loops in separate threads. Can they all share a single AsyncEngine?

**Reference answer:** Not with the default pool. To share it anyway, create it with poolclass=NullPool, so that no connection is used more than once.

**Expected sources:** orm/extensions/asyncio.rst

### B-c47395

> Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If an engine moves from one loop to another, call `AsyncEngine.dispose()` before using it on the new loop; otherwise you can get `RuntimeError ... got Future attached to a different loop`. If one engine must be shared across loops, disable pooling with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-989

### B-f1768d

> Answer: Not with the default pool. Don't share one AsyncEngine between event loops. If an engine moves to another loop, call `AsyncEngine.dispose()` before using it there; otherwise you can get a "Future attached to a different loop" RuntimeError. If it really must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-2d8dd1

> Answer: Not with the default pool. To share an engine across loops, configure it with `poolclass=NullPool`. Otherwise call `AsyncEngine.dispose()` before reusing it on another loop, or you may get "Future attached to a different loop" errors.
> Sources: orm/extensions/asyncio.rst:973-999

### B-e342cf

> Answer: Not with the default pool. An AsyncEngine shouldn't be shared between event loops. If an engine moves from one loop to another, call `dispose()` before reusing it, or you may get a "Future attached to a different loop" `RuntimeError`. If it really must be shared, turn pooling off with `NullPool`.
> Sources: orm/extensions/asyncio.rst:973-989

### B-48c3d8

> Answer: Not with the default pool. Don't share one AsyncEngine across different event loops. If you move an engine to another loop, call `AsyncEngine.dispose()` before using it there; otherwise you may get a "Future attached to a different loop" RuntimeError. If it really must be shared, turn pooling off with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-05aeba

> Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If an engine moves to another loop, call `AsyncEngine.dispose()` before reusing it; otherwise you can get a "Future attached to a different loop" `RuntimeError`. If it really must be shared, turn off pooling with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-989

### B-3e743c

> Answer: Not with the default pool. Call `AsyncEngine.dispose()` before reusing an engine on a different loop, otherwise you can get "Future attached to a different loop" errors. If one engine really must be shared across loops, configure it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-4012de

> Answer: Not with the default pool. Don't share one AsyncEngine across different event loops. Moving an engine to another loop requires calling `AsyncEngine.dispose()` first, or you may get "Future attached to a different loop" errors. If one engine really must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-105bf7

> Answer: Not with the default pool. If an AsyncEngine moves from one event loop to another, call `dispose()` before using it on the new loop; otherwise you can get a RuntimeError ("…attached to a different loop"). If several loops must share the same engine, turn off pooling with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-989

### B-01afca

> Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If you pass an engine to another loop, call `AsyncEngine.dispose()` before using it there, or you may get a "Future attached to a different loop" RuntimeError. If the engine really must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-a19479

> Answer: Not with the default pool. An AsyncEngine should not be shared across event loops. If you move it to another loop, call `AsyncEngine.dispose()` before reusing it; otherwise you may get a "got Future attached to a different loop" RuntimeError. If the engine must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-5af35c

> Answer: Not with the default pool. Each event loop should not share the same AsyncEngine. If an engine moves to a different loop, call `AsyncEngine.dispose()` before using it there; otherwise you may get "Future attached to a different loop" errors. If the engine really must be shared across loops, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-464632

> Answer: Not with the default pool. If an AsyncEngine moves to another event loop, call `AsyncEngine.dispose()` before using it there. Otherwise you may get a RuntimeError ("…attached to a different loop"). If one engine really must be shared between loops, turn off pooling with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-8e448e

> Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If an engine moves to another loop, call `AsyncEngine.dispose()` before reusing it, or you may get a `RuntimeError` saying a "Future [is] attached to a different loop". If it really must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-ec8779

> Answer: Not with the default pool. If an engine moves from one loop to another, call `AsyncEngine.dispose()` before using it on the new loop; otherwise you may get "Task … got Future attached to a different loop". If one engine really must be shared across loops, turn off pooling with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-989

## sqlalchemy sa-20

**Question:** If I update rows with session.execute(update(User).where(...)) instead of changing loaded objects, is my version_id_col still checked, and do my before_update listeners run?

**Reference answer:** Neither happens. The version counter is only checked when the Session flushes individual objects, and mapper events such as before_update also run only during a flush.

**Expected sources:** orm/versioning.rst, orm/session_events.rst

### B-de81a0

> Answer: The documents don't say this directly. They say ORM-enabled UPDATE/DELETE with WHERE criteria skips the unit of work, and that you intercept these operations with `SessionEvents.do_orm_execute`. My inference: the version check and `before_update` mapper events are part of the unit-of-work flush, so neither applies.
> Sources: orm/queryguide/dml.rst:1013-1048; orm/session_events.rst:352

### B-dbe773

> Answer: Partly documented. ORM-enabled UPDATE/DELETE bypasses the unit of work. To intercept these statements with event handlers, the docs say to use `SessionEvents.do_orm_execute`. My inference from this, not a stated rule: per-object `before_update` listeners won't run. The docs don't say whether version_id_col is checked for these statements.
> Sources: orm/queryguide/dml.rst:1013-1052

### B-a62365

> Answer:
> - **Listeners:** No, `before_update` listeners don't run. Mapper-level persistence events apply only to the flush, not to ORM-enabled UPDATE/DELETE. To intercept those statements, use `SessionEvents.do_orm_execute`.
> - **Version check:** The docs never say directly whether `version_id_col` is checked. They do say ORM-enabled UPDATE/DELETE bypass the unit of work, and the versioning feature relies on the unit of work's rowcount checks. So a check is probably not done, but that is my inference.
> 
> Sources: orm/session_events.rst:352-363, orm/queryguide/dml.rst:1013-1049, tutorial/data_update.rst:348-351

### B-021bae

> Answer: Partly documented. Your `before_update` listeners do **not** run: mapper flush events only apply to the Session flush, not to ORM-level UPDATE/DELETE statements. To intercept those, use `SessionEvents.do_orm_execute`. The docs don't say whether `version_id_col` is checked for an ORM-enabled `update()`; they only say the version is checked when the ORM itself emits UPDATE/DELETE for a row.
> Sources: orm/session_events.rst:350-363, orm/versioning.rst:3-12

### B-a8ca2d

> Answer: The docs say ORM-enabled UPDATE/DELETE with WHERE criteria skips the unit-of-work automation and runs a single statement. To intercept these operations, use the `SessionEvents.do_orm_execute` event. My reading, not stated directly, is that per-object flush behaviour such as `before_update` listeners and the version_id check doesn't happen. The version check is described only as part of unit-of-work UPDATEs.
> Sources: orm/queryguide/dml.rst:1013-1048, orm/versioning.rst:66-89

### B-144ef2

> Answer: The version counter is not checked. Versioning relies on the in-memory copy of each object and only applies during `Session.flush()`, not to multi-row UPDATE statements. ORM-enabled UPDATEs skip the unit of work, and to intercept them the docs say to use `SessionEvents.do_orm_execute`. My inference: the per-object `before_update` mapper events don't run either, but the docs don't say this outright.
> Sources: orm/versioning.rst:14-20, orm/queryguide/dml.rst:1013-1017, orm/queryguide/dml.rst:1048-1049

### B-0f3f23

> Answer: ORM-enabled UPDATE and DELETE with WHERE criteria bypass the unit of work, so per-object flush hooks like `before_update` do not run. To intercept these statements, use `SessionEvents.do_orm_execute`. The documents do not explicitly say whether `version_id_col` is checked. My inference is that it is not, because version checking belongs to the unit-of-work flush.
> Sources: orm/queryguide/dml.rst:1013-1049, orm/events.rst:51-58, orm/versioning.rst:82-89

### B-e7babc

> Answer: The `before_update` listeners do not run. Mapper flush events apply only to the Session flush, not to ORM-enabled UPDATE/DELETE. To intercept those statements, use `SessionEvents.do_orm_execute`. The docs don't say anything explicit about version_id_col checks. They only say these statements bypass unit-of-work automation, and the version check is part of unit of work. That the check doesn't happen is my inference, not something the docs state.
> Sources: orm/session_events.rst:350-363, orm/queryguide/dml.rst:1013-1050

### B-28f73b

> Answer: The documents only partly answer this. ORM-enabled UPDATE and DELETE skip the unit-of-work automation and emit a single statement. To catch these operations with event handlers, the documents say to use `SessionEvents.do_orm_execute`. My inference, not stated in the documents: `before_update` mapper events don't run for these statements. The documents don't say whether `version_id_col` is checked.
> Sources: orm/queryguide/dml.rst:1016-1049

### B-1ae95e

> Answer: The docs say ORM-enabled UPDATE/DELETE with WHERE criteria skip the unit-of-work automation and emit one statement for all matching rows. To intercept these operations, use `SessionEvents.do_orm_execute`. The documents don't say anything specific about version_id_col or before_update here. My inference is that neither applies, because both belong to the unit-of-work flush.
> Sources: orm/queryguide/dml.rst:1013-1052

### B-1252c2

> Answer: Your before_update listeners won't run. Mapper events like `before_update` apply only to the Session flush, not to ORM-enabled `update()` statements. To intercept those, use `SessionEvents.do_orm_execute`. Whether version_id_col is checked is NOT DOCUMENTED. The docs only say the version counter is checked during the unit-of-work flush, and that ORM-enabled UPDATE/DELETE bypasses the unit of work. My inference from that, not stated in the docs, is that it isn't checked.
> Sources: orm/session_events.rst:350-363, orm/queryguide/dml.rst:1016-1050, orm/versioning.rst:3-12, orm/declarative_config.rst:199-212

### B-1a464a

> Answer: No to both. The version counter applies only to the `Session.flush()` process. It doesn't take effect for multirow UPDATE/DELETE statements, because those don't see the contents of the rows they change. Mapper-level `before_update` and related events apply only to the flush, not to ORM-level INSERT/UPDATE/DELETE statements. To intercept those, use `SessionEvents.do_orm_execute`. (The versioning page names `Query.update()`/`Query.delete()`. Applying the same rule to `session.execute(update(...))` is my inference.)
> Sources: orm/versioning.rst:3-20, orm/session_events.rst:340-365

### B-0a1695

> Answer: No to both. Version checking only applies during `Session.flush()` of in-memory objects, not to multi-row UPDATE/DELETE statements. ORM-enabled UPDATE/DELETE skips the unit of work, so mapper-level persistence events like `before_update` don't run for it. To intercept these statements, use `SessionEvents.do_orm_execute`.
> Sources: orm/versioning.rst:14-20; orm/queryguide/dml.rst:1013-1047

### B-63a434

> Answer: Neither applies. Versioning works only during `Session.flush()`, because it compares against the in-memory object, and does not apply to multi-row UPDATE or DELETE statements. Flush events such as `before_update` also don't run for ORM-enabled UPDATE and DELETE statements; to intercept those, use `SessionEvents.do_orm_execute`.
> Sources: orm/versioning.rst:14-20, orm/session_events.rst:359-363, orm/queryguide/dml.rst:1013-1050

### B-9cfb18

> Answer: No to both:
> - **Version check:** versioning only works in the flush process. It doesn't apply to multi-row UPDATE/DELETE statements, which can't see the in-memory row values.
> - **before_update:** mapper-level events such as `before_update` run only during the session flush. To intercept ORM-enabled UPDATE and DELETE statements, use `SessionEvents.do_orm_execute`.
> 
> Sources: orm/versioning.rst:14-20, orm/session_events.rst:340-360, orm/queryguide/dml.rst:1048-1049

## sqlalchemy sa-21

**Question:** After switching from psycopg2 to psycopg, my INET columns come back as ipaddress objects. How do I get plain strings again?

**Reference answer:** Pass native_inet_types=False to create_engine(). The driver's own conversion is then disabled and only strings are returned, as with psycopg2.

**Expected sources:** dialects/postgresql.rst

### B-f35320

> Answer: Pass `native_inet_types=False` to `create_engine()`. The psycopg, asyncpg and pg8000 dialects then return plain strings, as the psycopg2 dialect did.
> Sources: dialects/postgresql.rst:369-391

### B-a706b3

> Answer: Pass `native_inet_types=False` to `create_engine()`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg (and asyncpg/pg8000) will then return plain strings, as psycopg2 did.
> Sources: dialects/postgresql.rst:369-391

### B-c6a3d2

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, as psycopg2 did.
> Sources: dialects/postgresql.rst:369-391

### B-267210

> Answer: Pass `native_inet_types=False` to `create_engine()`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return plain strings, as psycopg2 did. The parameter was added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-2ce5f0

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, as psycopg2 did. Setting it to `True` instead raises NotImplementedError on backends that don't fully support conversion (psycopg2, pg8000).
> Sources: dialects/postgresql.rst:369-391

### B-87a60c

> Answer: Pass `native_inet_types=False` to `create_engine`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return plain strings, as psycopg2 did. This parameter was added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-3100c0

> Answer: Pass `native_inet_types=False` to `create_engine`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. This makes psycopg, asyncpg and pg8000 return only strings, as psycopg2 did. The parameter was added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-5fa802

> Answer: Pass `native_inet_types=False` to `create_engine()`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return only strings, like psycopg2 did. Setting it to True instead raises NotImplementedError on backends that can't return ipaddress objects (psycopg2 and pg8000).
> Sources: dialects/postgresql.rst:369-391

### B-5e2ff8

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return plain strings, like psycopg2. This parameter was added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-0f78ba

> Answer: Pass `native_inet_types=False` to `create_engine()`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return plain strings, like psycopg2 did. Added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-8f9b2a

> Answer: Pass `native_inet_types=False` to `create_engine()`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return only strings, like psycopg2 did.
> Sources: dialects/postgresql.rst:369-391

### B-0ed243

> Answer: Pass `native_inet_types=False` to `create_engine()`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, as the older psycopg2 dialect did.
> Sources: dialects/postgresql.rst:369-391

### B-27ef43

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return strings, as psycopg2 did. Requires 2.0.18 or later.
> Sources: dialects/postgresql.rst:369-393

### B-16fce4

> Answer: Pass `native_inet_types=False` to create_engine, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. It was added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-266330

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The parameter was added in 2.0.18. It then returns only strings, like psycopg2 did.
> Sources: dialects/postgresql.rst:369-393

## sqlalchemy sa-23

**Question:** My relationship has cascade="all, delete" and passive_deletes=True, and the foreign key is ON DELETE CASCADE. When I delete a parent, for which children does the ORM still send its own DELETE?

**Reference answer:** Only for those that are already loaded in the parent's collection. If the collection is not loaded, the ORM emits no DELETE for the children and the database cascade removes their rows.

**Expected sources:** orm/cascades.rst

### B-0ab3c4

> Answer: Only for children **currently loaded** in the parent's collection. If the collection isn't loaded, the ORM sends no DELETE (and, because of passive_deletes, no SELECT either), and the database's ON DELETE CASCADE removes those rows. The database must enforce foreign keys for this to work (an appropriate MySQL storage engine; on SQLite, foreign key support enabled).
> Sources: orm/cascades.rst:439-472

### B-652214

> Answer: Only for the children currently loaded in `parent.children`; the ORM sends one DELETE per loaded child. If the collection isn't loaded, no DELETEs are sent for children (with `passive_deletes=True` there is no SELECT either). The parent's DELETE then goes out and the database's ON DELETE CASCADE removes the remaining child rows.
> Sources: orm/cascades.rst:439-462

### B-5c1d9b

> Answer: In the documented many-to-many setup (ON DELETE CASCADE on the association table, `passive_deletes=True` on the Child side), the ORM still loads `Parent.children` with a SELECT if it isn't loaded. It then sends DELETEs for the association rows and a DELETE for each Child loaded from `Parent.children`. It skips the SELECTs on each `Child.parents` collection.
> Sources: orm/cascades.rst:544-623

### B-b1be97

> Answer: Only for children that are currently loaded in the `parent.children` collection: the ORM sends a DELETE for each of them. If the collection isn't loaded, the ORM sends no DELETE and no SELECT for the children. It then deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
> Sources: orm/cascades.rst:437-459

### B-215afa

> Answer: The documents describe this for a many-to-many relationship, with ON DELETE CASCADE on both foreign keys of the association table and `passive_deletes=True` on the Child side. The ORM sends its own DELETE for every Child object loaded in `Parent.children`. If that collection is not loaded, the ORM first runs a SELECT to load it. Next it deletes the matching association rows, and then it emits a DELETE for each loaded Child. It skips the SELECTs for each child's `Child.parents` collection.
> Sources: orm/cascades.rst:544-623

### B-01634a

> Answer: Only for children that are **currently loaded** in `parent.children`. If the collection isn't loaded, the ORM sends no DELETEs (and no SELECT either), and the database's ON DELETE CASCADE removes those rows.
> Sources: orm/cascades.rst:436-460

### B-f0271f

> Answer: With `passive_deletes`, the ORM sends DELETE only for child rows already loaded in the Session. It doesn't SELECT unloaded collections and leaves those rows to the database's ON DELETE CASCADE. For a many-to-many setup, the ORM still loads `Parent.children` if it isn't loaded. It then deletes the association rows and sends a DELETE for each loaded Child.
> Sources: orm/cascades.rst:519-527; orm/cascades.rst:544-621

### B-485ddc

> Answer: Only for children that are currently loaded in the `parent.children` collection: the ORM emits a DELETE for each of them. If the collection isn't loaded, the ORM emits no child DELETEs and, because of `passive_deletes`, no SELECT either. It then deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
> Sources: orm/cascades.rst:439-461

### B-c6b185

> Answer: The ORM only sends DELETE for child rows that are already loaded in the Session. It leaves unloaded collections to the database's ON DELETE CASCADE and doesn't SELECT them. For many-to-many, the docs say the ORM still loads `Parent.children`, deletes the association rows, and then sends DELETE for each child it loaded.
> Sources: orm/cascades.rst:521-529, orm/cascades.rst:604-623

### B-d5de32

> Answer: Only for children that are **already loaded** in `parent.children` when the Session flushes. Each of those gets its own DELETE. If the collection isn't loaded, no DELETE is sent for the children. Because of passive_deletes, no SELECT is sent to load them either. The ORM deletes the parent row, and the database's ON DELETE CASCADE removes the child rows.
> Sources: orm/cascades.rst:436-455

### B-ff642e

> Answer: Only for child objects already loaded in the Session. With `passive_deletes`, the ORM sends DELETE for rows already present in the Session and leaves unloaded collections to the database's ON DELETE CASCADE, without loading them first. The many-to-many example differs: there the parent's collection is loaded with a SELECT if it isn't already, and each of those children is deleted. Setting `passive_deletes="all"` turns off the ORM's setting of foreign keys to NULL on children.
> Sources: orm/cascades.rst:473-542, orm/cascades.rst:604-623

### B-4a7cde

> Answer: Only for children already loaded in `parent.children`. The ORM sends a DELETE for each of them. If the collection isn't loaded, it sends no DELETEs and no SELECT for the children, and the database's ON DELETE CASCADE removes those rows.
> Sources: orm/cascades.rst:439-461

### B-70d006

> Answer: Only for children that are already loaded in the `parent.children` collection. The ORM emits a DELETE for each of them. If the collection isn't loaded, the ORM emits no DELETE and no SELECT, and the database's ON DELETE CASCADE removes those rows.
> Sources: orm/cascades.rst:436-457

### B-01e540

> Answer: Only for the children that are **currently loaded** in `parent.children`. The ORM sends a DELETE for each of those. If the collection isn't loaded, it sends no DELETE for children (and no SELECT, because of `passive_deletes`). It then deletes the parent row, and the database's ON DELETE CASCADE removes the rest.
> Sources: orm/cascades.rst:439-460

### B-6b80af

> Answer: Only for children that are **already loaded** in `parent.children`; the ORM sends a DELETE for each of those. If the collection isn't loaded, the ORM sends no child DELETEs and no SELECT, because `passive_deletes=True` skips the load. It then deletes the parent row, and the database's ON DELETE CASCADE removes the remaining children.
> Sources: orm/cascades.rst:439-476

## sqlalchemy sa-24

**Question:** Which options of Identity() can I actually use on SQL Server?

**Reference answer:** Only start and increment; all other parameters are ignored on SQL Server.

**Expected sources:** core/defaults.rst

### B-a98e2e

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
> Sources: core/defaults.rst:784-797

### B-779dd6

> Answer: Only `start` and `increment`. MSSQL uses a custom syntax and ignores all other Identity options.
> Sources: core/defaults.rst:784-797

### B-1db9d7

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
> Sources: core/defaults.rst:784-804

### B-e532e9

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
> Sources: core/defaults.rst:784-793

### B-e97c8b

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
> Sources: core/defaults.rst:784-793

### B-3628b0

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
> Sources: core/defaults.rst:784-794

### B-8ae923

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
> Sources: core/defaults.rst:784-797

### B-a13a24

> Answer: Only `start` and `increment`. SQL Server uses a custom syntax that supports just these two parameters and ignores all the others.
> Sources: core/defaults.rst:784-804

### B-8be6b5

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
> Sources: core/defaults.rst:784-793

### B-3ed11b

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other option.
> Sources: core/defaults.rst:784-797

### B-d8e6dd

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
> Sources: core/defaults.rst:784-797

### B-2c00c6

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
> Sources: core/defaults.rst:784-795

### B-789b2c

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other `Identity()` options.
> Sources: core/defaults.rst:784-793

### B-1ac7f7

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other `Identity()` options.
> Sources: core/defaults.rst:784-793

### B-530349

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
> Sources: core/defaults.rst:784-793

## sqlalchemy sa-25

**Question:** Does selectinload work for models that have a composite primary key?

**Reference answer:** Yes, except on databases that do not support tuples with IN, where the query fails with a database error. That currently means SQL Server (and very old SQLite versions).

**Expected sources:** orm/queryguide/relationships.rst

### B-7d6219

> Answer: Yes, but only on databases that support tuple IN, because it uses `WHERE (a, b) IN ((?, ?), ...)`. That form doesn't work on SQL Server and needs SQLite 3.15 or later. SQLAlchemy doesn't check this beforehand; an unsupported database returns an error right away.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:834-846

### B-d0a8f4

> Answer: Yes, with one limit: composite primary keys need a backend that supports "tuple IN". That currently excludes SQL Server and very old SQLite versions; all other included backends support it.
> Sources: orm/queryguide/relationships.rst:973-980

### B-a5dc88

> Answer: Yes, with limits. With a composite primary key it uses the tuple form `WHERE (a, b) IN ((?, ?), ...)`, which SQL Server doesn't support and SQLite supports only from version 3.15. SQLAlchemy doesn't check this in advance; an unsupported database returns an error right away.
> Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:836-848, orm/queryguide/relationships.rst:965-980

### B-9ce1d3

> Answer: Yes, but it uses the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support this, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check support in advance, so on an unsupported database the query fails immediately with an error.
> Sources: orm/queryguide/relationships.rst:747-751; orm/queryguide/relationships.rst:835-846

### B-b2981c

> Answer: Yes, but it uses tuple IN (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server doesn't support this, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance: on a database without tuple IN, the query fails right away.
> Sources: orm/queryguide/relationships.rst:836-846, orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:973-980

### B-3fc64d

> Answer: Yes, but it needs the tuple form of IN. SQL Server doesn't support that, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so an unsupported database returns an error. On SQL Server, subqueryload is the suggested alternative.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:836-848, orm/queryguide/relationships.rst:861-864

### B-66fdcc

> Answer: Yes, but it relies on the tuple form of IN: `WHERE (a, b) IN ((?, ?), ...)`. This is not supported on SQL Server, and SQLite needs at least version 3.15. SQLAlchemy does not check this in advance, so an unsupported database returns an error immediately.
> Sources: orm/queryguide/relationships.rst:747-760, orm/queryguide/relationships.rst:834-846

### B-3e8a4c

> Answer: Yes, but it needs "tuple IN" (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server doesn't support this, and SQLite needs version 3.15 or newer. SQLAlchemy doesn't check support in advance, so an unsupported database returns an error right away. All other included backends support it.
> Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:835-846, orm/queryguide/relationships.rst:972-979

### B-19f139

> Answer: Yes, as long as the backend supports tuple IN syntax (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server doesn't, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check ahead of time, so an unsupported backend returns an error right away. On SQL Server, `subqueryload` is the suggested alternative for composite-key collections.
> Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:836-846, orm/queryguide/relationships.rst:861-864

### B-01434a

> Answer: Yes, but it uses the tuple form of IN: `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support that syntax, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so an unsupported database returns an error immediately.
> Sources: orm/queryguide/relationships.rst:747-751; orm/queryguide/relationships.rst:828-838

### B-9ec8a3

> Answer: Yes, but only on databases that support the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so an unsupported database simply returns an error.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:835-846

### B-d39c12

> Answer: Yes, but it uses the tuple form of IN (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server doesn't support that, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so an unsupported database just returns an error. That case (composite key on a database without tuple IN) is the one situation where selectin loading can't be used.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:835-845

### B-233ca6

> Answer: Yes, but only on backends that support the "tuple IN" form, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so on a backend without support the database returns an error right away.
> Sources: orm/queryguide/relationships.rst:836-846, orm/queryguide/relationships.rst:973-980

### B-cb61a4

> Answer: Yes, but it uses the tuple form of IN (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server doesn't support that, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so an unsupported database raises an error right away.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:835-845

### B-bf127e

> Answer: Yes, but only on databases that support "tuple IN" (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server doesn't, and SQLite needs at least version 3.15. SQLAlchemy doesn't check ahead of time, so an unsupported database returns an error right away. For composite-key collections on SQL Server, `subqueryload` is still useful.
> Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:836-843, orm/queryguide/relationships.rst:861-868, orm/queryguide/relationships.rst:973-980

## sqlalchemy sa-02

**Question:** Which dialect package do I need to connect to IBM Netezza from SQLAlchemy 2.1?

**Reference answer:** nzalchemy, but at the moment it supports only the 1.3.x series of SQLAlchemy, so it does not cover 2.1.

**Expected sources:** dialects/index.rst

### B-b953f3

> Answer: `nzalchemy`. It is the external dialect listed for "IBM Netezza Performance Server" in the external dialects table, which carries a footnote [1].
> Sources: dialects/index.rst:111-116

### B-8f70fc

> Answer: Use the external dialect `nzalchemy`. It is listed as "IBM Netezza Performance Server [1]" in the external dialects table. I didn't read what footnote [1] says.
> Sources: dialects/index.rst:111-116

### B-e79a7a

> Answer: The external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/), listed for "IBM Netezza Performance Server". The listing carries a footnote [1], which I did not read.
> Sources: dialects/index.rst:110-115, dialects/index.rst:160-165

### B-0fee6b

> Answer: The external dialect `nzalchemy`, which is listed for IBM Netezza Performance Server.
> Sources: dialects/index.rst:110-115

## sqlalchemy sa-08

**Question:** My JSON column is wrapped with MutableDict.as_mutable(). Will the ORM also notice when I change a value inside a nested dictionary?

**Reference:** not in the documents.

### B-51c2e8

> Answer: Partly documented. The docs say that without the mutable extension, in-place changes are not detected. They recommend `MutableDict.as_mutable()` so that changes like `obj.json_value["key"] = ...` are tracked. They say nothing either way about changes inside nested dictionaries.
> Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:8-32

## sqlalchemy sa-22

**Question:** By default, how many seconds does a request wait for a free connection from the pool before it fails with an error?

**Reference:** not in the documents.

### B-15a6c5

> Answer: The docs don't give the default number of seconds. They only say the wait is set with `create_engine(pool_timeout=...)`; the default pool is a QueuePool of size five.
> Sources: errors.rst:88-93, core/pooling.rst:24-49

## node-api na-09

**Question:** How does the cluster module distribute incoming connections by default, and is it the same on every OS?

**Reference answer:** Round-robin (SCHED_RR) everywhere except Windows, where scheduling is left to the OS.

**Expected sources:** cluster.md

### B-068655

> Answer: The default is round-robin (`cluster.SCHED_RR`) on every OS except Windows. The alternative is `SCHED_NONE`, which leaves distribution to the OS. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The policy is a global setting and is effectively frozen once the first worker is spawned or `.setupPrimary()` is called, whichever comes first.
> Sources: cluster.md:879-892

### B-346105

> Answer: By default it uses round-robin (`SCHED_RR`) on every OS except Windows. On Windows the operating system distributes connections (`SCHED_NONE`). Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
> Sources: cluster.md:879-896

### B-a00ee3

> Answer: The default is round-robin (`SCHED_RR`) on all operating systems except Windows, so it is not the same everywhere. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance cost. The other option is `SCHED_NONE`, which leaves distribution to the OS. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `.setupPrimary()` is called, whichever comes first.
> Sources: cluster.md:879-896

### B-939298

> Answer: The default is round-robin (`SCHED_RR`) on every OS except Windows, where distribution is left to the OS (`SCHED_NONE`). Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
> Sources: cluster.md:885-896

### B-0d9691

> Answer: By default, cluster uses round-robin: the primary process accepts connections and spreads them across workers, with some logic to avoid overloading a worker. This is the default on every platform except Windows. The other method is for the primary to create the listen socket and send it to workers, which then accept connections directly. In practice that method can be very unbalanced.
> Sources: cluster.md:98-115

### B-329a09

> Answer: The default is round-robin (`SCHED_RR`) on all operating systems except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance hit. The alternative is `SCHED_NONE`, which leaves distribution to the OS. You can also set the policy with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
> Sources: cluster.md:879-896

### B-8bfe9d

> Answer: By default it uses round-robin (`cluster.SCHED_RR`) on all operating systems except Windows. On Windows the operating system distributes connections (`SCHED_NONE`). Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The policy is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
> Sources: cluster.md:879-892

### B-942d4a

> Answer: The default is round-robin (`cluster.SCHED_RR`) on every OS except Windows, where the OS distributes connections (`SCHED_NONE`). Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance hit. The policy is global and is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
> Sources: cluster.md:879-892

### B-9e2133

> Answer: The default is round-robin (`SCHED_RR`): the primary process accepts connections and hands them to the workers in turn, with some built-in logic to avoid overloading a worker. This is not the same on every OS. Windows is the exception, where the default is to leave distribution to the operating system (`SCHED_NONE`). The policy is global and is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
> Sources: cluster.md:90-105, cluster.md:879-892

### B-01151a

> Answer: By default the primary process uses round-robin: it listens on the port, accepts new connections and hands them to workers in turn, with some built-in logic to avoid overloading a worker. This is not the same everywhere. Round-robin (`SCHED_RR`) is the default on every OS except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The other policy, `SCHED_NONE`, leaves distribution to the operating system. The policy is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
> Sources: cluster.md:90-105; cluster.md:879-892

## node-api na-10

**Question:** Does util.parseArgs fail when it sees an option I did not declare?

**Reference answer:** Yes by default: strict defaults to true, so unknown arguments or wrong types throw.

**Expected sources:** util.md

### B-780497

> Answer: Only when `strict` is `true`. In that case `util.parseArgs()` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` for an argument that is not configured in `options`. Separately, it throws `ERR_PARSE_ARGS_UNEXPECTED_POSITIONAL` when a positional argument is given and `allowPositionals` is `false`. I did not verify the default value of `strict`.
> Sources: errors.md:2405-2429

### B-873030

> Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws for values that don't match the configured `type`. Set `strict: false` to stop these errors.
> Sources: util.md:1509-1512; errors.md:2426-2427

### B-43b484

> Answer: Yes, by default. `strict` defaults to `true`, so an undeclared argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
> Sources: util.md:1509-1512, errors.md:2426-2429

### B-ab124b

> Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
> Sources: util.md:1509-1516, errors.md:2418-2429

### B-8a083b

> Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument that is not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
> Sources: util.md:1509-1515, errors.md:2418-2429

### B-6240d5

> Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when an argument does not match its configured `type`. Setting `strict: false` turns these errors off.
> Sources: util.md:1509-1512, errors.md:2418-2429

### B-844188

> Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
> Sources: util.md:1509-1514, errors.md:2418-2429

### B-09b554

> Answer: Yes, when `strict` is `true`: it throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` for any argument not configured in `options`.
> Sources: errors.md:2418-2429

### B-2d149e

> Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
> Sources: util.md:1509-1512; errors.md:2418-2429

### B-d19e03

> Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when an argument does not match the `type` configured in `options`. With `strict: false`, it does not throw.
> Sources: util.md:1509-1512, errors.md:2418-2429

## node-api na-11

**Question:** Which file open flag appends but refuses to open an existing path?

**Reference answer:** 'ax' (append) and 'ax+' (read and append) fail if the path exists.

**Expected sources:** fs.md

### B-ff347d

> Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` is the reading-and-appending version.
> Sources: fs.md:8281-8300

### B-386c62

> Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag may not work on network file systems.
> Sources: fs.md:8283-8297; fs.md:8337-8340

### B-81f459

> Answer: `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending.
> Sources: fs.md:8281-8300

### B-112a16

> Answer: `'ax'` works like `'a'` (append, creating the file if needed) but fails if the path exists. `'ax+'` is the same for reading and appending.
> Sources: fs.md:8286-8295

### B-9dba97

> Answer: `'ax'`, which is like `'a'` but fails if the path exists. There is also `'ax+'`, which is like `'a+'` but fails if the path exists. The exclusive flag may not work on network file systems.
> Sources: fs.md:8286-8294, fs.md:8337-8340

### B-98f012

> Answer: `'ax'` works like `'a'` (append, creating the file if missing) but fails if the path exists. `'ax+'` is the same for reading and appending.
> Sources: fs.md:8281-8300

### B-c7bcfe

> Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same with reading and appending.
> Sources: fs.md:8281-8300

### B-f6a547

> Answer: `'ax'`: like `'a'` (append, create if missing) but fails if the path exists. `'ax+'` does the same for read and append. The exclusive flag may not work on network file systems.
> Sources: fs.md:8283-8295; fs.md:8337-8340

### B-809c3c

> Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending.
> Sources: fs.md:8281-8295

### B-b44497

> Answer: `'ax'` is like `'a'` (append) but fails if the path exists. `'ax+'` is the read-and-append version.
> Sources: fs.md:8281-8295

## node-api na-13

**Question:** Which dns convenience function returns certificate authority authorization records?

**Reference answer:** dns.resolveCaa() (rrtype CAA).

**Expected sources:** dns.md

### B-06985c

> Answer: `dns.resolveCaa()` (promise version: `dnsPromises.resolveCaa()`). It resolves `CAA` (certification authority authorization) records.
> Sources: dns.md:432-437, dns.md:611-615, dns.md:1293-1307

### B-933c0b

> Answer: `dns.resolveCaa(hostname, callback)`, or the promise version `dnsPromises.resolveCaa(hostname)`. Both resolve `CAA` records into an array of objects such as `{critical: 0, iodef: ...}` or `{critical: 128, issue: ...}`.
> Sources: dns.md:592-615, dns.md:1293-1307

### B-54c59f

> Answer: `dns.resolveCaa(hostname, callback)` returns CAA records. The promise version is `dnsPromises.resolveCaa(hostname)`.
> Sources: dns.md:611-615, dns.md:1293-1307

### B-c6ebde

> Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves `CAA` records.
> Sources: dns.md:606-615, dns.md:1301-1307

### B-02efbc

> Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
> Sources: dns.md:611-615, dns.md:1293-1307

### B-c3bf2e

> Answer: `dns.resolveCaa(hostname, callback)` returns them, and the promise version is `dnsPromises.resolveCaa(hostname)`. Both resolve CAA (certification authority authorization) records.
> Sources: dns.md:606-615; dns.md:1301-1307

### B-4a6dd7

> Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve `CAA` records for the hostname.
> Sources: dns.md:592-615, dns.md:1293-1307

### B-c5b98d

> Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It returns CAA records such as `{critical, iodef|issue}`.
> Sources: dns.md:592-615; dns.md:1293-1307

### B-b28f31

> Answer: `dns.resolveCaa()`, also available as `resolver.resolveCaa()`.
> Sources: dns.md:119-130

### B-99c382

> Answer: `dns.resolveCaa(hostname, callback)` returns them, and so does the promise version `dnsPromises.resolveCaa(hostname)`. Both resolve CAA records.
> Sources: dns.md:611-615; dns.md:1293-1307

## node-api na-17

**Question:** If I set the old-generation heap limit for a Worker and also pass --max-old-space-size, which one wins?

**Reference answer:** The command-line flag --max-old-space-size overrides resourceLimits.maxOldGenerationSizeMb.

**Expected sources:** worker_threads.md

### B-9196fe

> Answer: The command-line `--max-old-space-size` wins. It overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
> Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1189

### B-2c28d5

> Answer: The command-line `--max-old-space-size` wins: if it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported in a Worker's own `execArgv`.
> Sources: worker_threads.md:1175-1185, worker_threads.md:1148-1152

### B-30a498

> Answer: `--max-old-space-size` wins. If the command-line flag is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
> Sources: worker_threads.md:1177-1184

### B-35204d

> Answer: `--max-old-space-size` wins: if it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note also that V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
> Sources: worker_threads.md:1148-1152; worker_threads.md:1175-1187

### B-fda33d

> Answer: `--max-old-space-size` wins. If the command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
> Sources: worker_threads.md:1177-1182

### B-2173b2

> Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options like `--max-old-space-size` are not supported in a Worker's `execArgv`.
> Sources: worker_threads.md:1180-1182; worker_threads.md:1148-1152

### B-87656e

> Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
> Sources: worker_threads.md:1148-1152, worker_threads.md:1180-1182

### B-b1b4f2

> Answer: The `--max-old-space-size` command-line argument wins: if it is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
> Sources: worker_threads.md:1177-1184

### B-7bad1e

> Answer: `--max-old-space-size` wins: if the command-line flag is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options like `--max-old-space-size` are not supported in a Worker's `execArgv`.
> Sources: worker_threads.md:1135-1192

### B-57c509

> Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`.
> Sources: worker_threads.md:1177-1184

## node-api na-18

**Question:** Why is checking with fs.exists before opening a file discouraged?

**Reference answer:** It introduces a race condition between check and use; open directly and handle the error. fs.access() is preferred for existence checks.

**Expected sources:** fs.md

### B-74df02

> Answer: It creates a race condition, because another process may change the file between the check and the `open`/`readFile`/`writeFile` call. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated in favour of `fs.stat()` or `fs.access()`.
> Sources: fs.md:2711-2728, fs.md:2754-2758

### B-d02a94

> Answer: It creates a race condition, because another process can change the file between the check and the open. You should open, read or write the file directly and handle the error if it does not exist.
> Sources: fs.md:2754-2770

### B-06ba73

> Answer: It creates a race condition, because another process can change the file's state between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist.
> Sources: fs.md:2754-2770

### B-678954

> Answer: It creates a race condition, because another process can change the file between the two calls. Instead, open, read or write the file directly and handle the error if it doesn't exist.
> Sources: fs.md:2754-2770

### B-f8b042

> Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists()` is also deprecated; use `fs.stat()` or `fs.access()` instead.
> Sources: fs.md:2711-2728, fs.md:2754-2758

### B-11213c

> Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. Also, `fs.exists` is deprecated (use `fs.stat()` or `fs.access()`), and its callback is inconsistent with other Node callbacks because it gets only a boolean.
> Sources: fs.md:2728-2760

### B-15dc54

> Answer: It creates a race condition, because another process may change the file between the check and the `open`/`readFile`/`writeFile` call. Open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; use `fs.stat()` or `fs.access()` instead.
> Sources: fs.md:2728; fs.md:2754-2782

### B-35a860

> Answer: It creates a race condition, because other processes can change the file between the two calls. Instead, open, read or write the file directly and handle the error if the file does not exist.
> Sources: fs.md:2754-2758

### B-97c9dc

> Answer: It creates a race condition, because another process may change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist.
> Sources: fs.md:2754-2770

### B-036b52

> Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Open, read or write the file directly and handle the error if it doesn't exist. Also, `fs.exists` is deprecated (use `fs.stat()` or `fs.access()`), and its callback has an unusual signature: one boolean and no `err` argument.
> Sources: fs.md:2728; fs.md:2745-2758

## pdf-office po-06

**Question:** What kinds of security testing does the sample disclosure policy say are not authorized?

**Reference answer:** Network denial-of-service tests, physical testing, social engineering such as phishing or vishing, and any other non-technical vulnerability testing.

**Expected sources:** office/cisa-bod-20-01-vdp-template.docx

### B-870687

> Answer: The sample policy does not authorize:
> - network denial-of-service tests (DoS or DDoS), or other tests that impair access to, or damage, a system or data;
> - physical testing, such as office access, open doors or tailgating;
> - social engineering, such as phishing or vishing;
> - any other non-technical vulnerability testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx:50-53

### B-6625f2

> Answer: The sample policy does not authorize:
> - network denial of service tests (DoS or DDoS), or other tests that impair access to or damage a system or data;
> - physical testing (e.g., office access, open doors, tailgating);
> - social engineering (e.g., phishing, vishing);
> - any other non-technical vulnerability testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx:48-53

### B-45bb64

> Answer: The sample policy does not authorize:
> - network denial of service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data
> - physical testing, such as office access, open doors or tailgating
> - social engineering, such as phishing or vishing
> - any other non-technical vulnerability testing
> Sources: office/cisa-bod-20-01-vdp-template.docx:50-53

### B-561c3b

> Answer: The sample policy does not authorize:
> - Network denial-of-service tests (DoS or DDoS), or any other test that impairs access to or damages a system or data.
> - Physical testing (for example office access, open doors, tailgating).
> - Social engineering (for example phishing, vishing), or any other non-technical vulnerability testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx:48-53

### B-d90858

> Answer: The sample policy does not authorize:
> - network denial of service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
> - physical testing (for example office access, open doors, tailgating);
> - social engineering (for example phishing, vishing);
> - any other non-technical vulnerability testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx:48-53

### B-a96080

> Answer: Two kinds of testing are not authorized:
> - Network denial of service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data.
> - Physical testing (e.g., office access, open doors, tailgating), social engineering (e.g., phishing, vishing), or any other non-technical vulnerability testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx:48-53

### B-b0324f

> Answer: The sample policy says these test methods are not authorized:
> - network denial of service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
> - physical testing (e.g. office access, open doors, tailgating);
> - social engineering (e.g. phishing, vishing);
> - any other non-technical vulnerability testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx:48-53

### B-c450da

> Answer: The sample policy does not authorize:
> - network denial-of-service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
> - physical testing (for example office access, open doors, tailgating);
> - social engineering (for example phishing, vishing);
> - any other non-technical vulnerability testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx:50-53

### B-c86eaf

> Answer: The sample policy does not authorize:
> - network denial-of-service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
> - physical testing (for example office access, open doors, tailgating);
> - social engineering (for example phishing, vishing);
> - any other non-technical vulnerability testing.
> 
> Services not expressly listed in scope are also excluded and not authorized for testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx:48-53, 80

### B-1063ef

> Answer: The sample policy does not authorize:
> - network denial-of-service (DoS or DDoS) tests, or other tests that impair access to or damage a system or data;
> - physical testing (for example office access, open doors, tailgating);
> - social engineering (for example phishing, vishing);
> - any other non-technical vulnerability testing.
> Sources: office/cisa-bod-20-01-vdp-template.docx:48-53

## pdf-office po-07

**Question:** May an agency's vulnerability disclosure policy demand the reporter's personal details or restrict testing to U.S. citizens?

**Reference answer:** No. The policy or its implementation must not require submission of personally identifiable information (voluntary contact details may be requested) and must not limit testing solely to vetted registered parties or U.S. citizens.

**Expected sources:** cisa/bod-20-01.pdf

### B-5d5390

> Answer: No to both. The policy must not require reporters to submit personally identifiable information, although agencies may ask them to provide contact information voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens; it must give authorization to the general public. Reporters must also be told they may submit reports anonymously.
> Sources: cisa/bod-20-01.pdf:page:5:10-17; cisa/bod-20-01.pdf:page:4:20-46

### B-7e21bc

> Answer: No to both. The policy, or how it is implemented, must not require personally identifiable information, although agencies may ask reporters to give contact information voluntarily. It must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public. It also may not restrict reporters from disclosing vulnerabilities, other than asking for a reasonably time-limited response period.
> Sources: cisa/bod-20-01.pdf:page:5:14-21

### B-a916e5

> Answer: No to both. The policy must not require reporters to submit personally identifiable information, so anonymous reports must be allowed, although the agency may ask for contact information on a voluntary basis. It also must not limit testing to "vetted" registered parties or U.S. citizens; the policy must authorize the general public.
> Sources: cisa/bod-20-01.pdf:page:5:1-32; office/cisa-bod-20-01-vdp-template.docx:92

### B-e1f86a

> Answer: No to both. The policy must not require reporters to submit personally identifiable information, though agencies may ask them to provide contact information voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens; it must give authorization to the general public. Reporters must be told they can report anonymously.
> Sources: cisa/bod-20-01.pdf:page:5:10-17; cisa/bod-20-01.pdf:page:4:20-46

### B-2a5ac0

> Answer: No to both. The policy must not require reporters to submit personally identifiable information, though agencies may ask them to provide contact details voluntarily. It also must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public. Everyone must be treated the same regardless of citizenship, geography or occupation.
> Sources: cisa/bod-20-01.pdf:page:5:13-21; cisa/bod-20-01.pdf:page:5:34-48

### B-a9b812

> Answer: No to both. The policy, or how it is implemented, must not require personally identifiable information, though agencies may ask reporters to give contact information voluntarily. It must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public. Reporters must also be told they can report anonymously.
> Sources: cisa/bod-20-01.pdf:page:5:1-17; cisa/bod-20-01.pdf:page:4:20-46

### B-13668c

> Answer: No. The policy must not require reporters to submit personally identifiable information, though agencies may ask them to provide contact information voluntarily, and anonymous reports must be allowed. It also must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public.
> Sources: cisa/bod-20-01.pdf:page:5:13-23; office/cisa-bod-20-01-vdp-template.docx:92

### B-7e8199

> Answer: No to both. The policy must not require reporters to submit personally identifiable information, but agencies may ask reporters to give contact information voluntarily. Reporters must be allowed to stay anonymous. The policy also must not limit testing to "vetted" registered parties or U.S. citizens. It must give authorization to the general public, and everyone must be treated the same regardless of citizenship, location or occupation.
> Sources: cisa/bod-20-01.pdf:page:5:13-21; cisa/bod-20-01.pdf:page:5:34-48 (footnote 13); office/cisa-bod-20-01-vdp-template.docx:88-102

### B-b25156

> Answer: No to both. The policy, or how it is implemented, must not require personally identifiable information, though agencies may ask reporters to give contact information voluntarily. It must not limit testing to "vetted" registered parties or U.S. citizens; it must give authorization to the general public.
> Sources: cisa/bod-20-01.pdf:page:5:10-17

### B-eb6c8c

> Answer: No to both. The policy must not require personally identifiable information, though agencies may ask reporters to give contact information voluntarily. It must not limit testing to "vetted" registered parties or U.S. citizens; it must authorize the general public.
> Sources: cisa/bod-20-01.pdf:page:5:10-17; office/cisa-bod-20-01-vdp-template.docx:92

## pdf-office po-13

**Question:** Which machine-readable schema formats accompany the election logging data model?

**Reference answer:** XML and JSON schemas generated from the UML model.

**Expected sources:** nist/nist-1500-101-election-event-logging.pdf

### B-40413a

> Answer: XML and JSON schemas, both generated from the election event logging UML model.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:9:1-8; nist/nist-1500-101-election-event-logging.pdf:page:17:1-6

### B-da762a

> Answer: XML and JSON schemas, both generated from the election event logging UML model.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:9:3-8; nist/nist-1500-101-election-event-logging.pdf:page:6:6-11

### B-92a5a4

> Answer: XML and JSON schemas. Both were generated from the election event logging UML model.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:6:4-30

### B-161087

> Answer: XML and JSON schemas, both generated from the election event logging UML model.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:9:1-8; nist/nist-1500-101-election-event-logging.pdf:page:6:4-11

### B-efe91a

> Answer: XML and JSON schemas, generated from the election event logging UML model. They can be downloaded from the NIST GitHub repository (usnistgov/ElectionEventLogging) or vote.nist.gov.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:6:4-11; nist/nist-1500-101-election-event-logging.pdf:page:32:1-16

### B-987be7

> Answer: XML and JSON schemas, both generated from the election event logging UML model.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:9:1-8; nist/nist-1500-101-election-event-logging.pdf:page:6:4-11

### B-f61331

> Answer: XML and JSON schemas, both generated from the election event logging UML model.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:9:1-8; nist/nist-1500-101-election-event-logging.pdf:page:17:1-6

### B-a56f01

> Answer: XML and JSON schemas, both generated from the election event logging UML model.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:9:3-8

### B-fb9096

> Answer: XML and JSON schemas, both generated from the UML model for election event logging.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:9:3-16

### B-a440a9

> Answer: XML and JSON schemas, both generated from the election event logging UML model.
> Sources: nist/nist-1500-101-election-event-logging.pdf:page:6:6-11

## pdf-office po-14

**Question:** How does the privacy risk worksheet calculate the risk of one potential problem, and how is the risk of the whole data action obtained?

**Reference answer:** Likelihood multiplied by impact per potential problem; the data action's risk is the sum over its potential problems.

**Expected sources:** office/worksheet-3-prioritizing-risk.xlsx

### B-0d39e2

> Answer: For each potential problem for individuals, the estimated likelihood is multiplied by its estimated impact to give the risk for that problem. The risk for the whole data action is the sum of those per-problem risks. For example, 7×23 + 2×25 + 6×28 = 379.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

### B-ea911c

> Answer: The risk of each potential problem is its estimated likelihood multiplied by its estimated impact. The risk of the whole data action is the sum of those per-problem risks. In the example, the three problems for "Collection from the Social Media Site" score 161, 50 and 168, for a total of 379.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

### B-431e63

> Answer: For each potential problem for individuals, multiply its estimated likelihood by its estimated impact to get the risk for that problem. Add up the risks of all potential problems in a data action to get the risk for that data action. In the example, the three problems for "Collection from the Social Media Site" give 161 + 50 + 168 = 379.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-12

### B-220864

> Answer: For each potential problem, the estimated likelihood is multiplied by its estimated impact to give the risk for that problem. Adding up the risks of all potential problems for a data action gives the risk for that data action. In the example, 7×23=161, 2×25=50 and 6×28=168, which sum to 379.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

### B-40016d

> Answer: The risk of each potential problem for individuals is its estimated likelihood multiplied by its estimated impact. Impact is the sum of the 1–10 scores given to the organizational impact factors: noncompliance, direct business, reputational, internal culture and other costs. The risk of the whole data action is the sum of the risks of all its potential problems.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-6; office/worksheet-3-prioritizing-risk.xlsx:Impact!rows:1-18

### B-346098

> Answer: For each potential problem in a data action, multiply its estimated likelihood by its estimated impact to get the risk for that problem. Add up the risks of all the problems in the data action to get the risk for the data action. In the example, the social media collection's three problems score 161, 50 and 168, for a total of 379.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

### B-5da56b

> Answer: For each potential problem, the estimated likelihood is multiplied by its estimated impact to give the risk for that problem. The risk for the whole data action is the sum of the risks of all its potential problems. In the example, 7×23 + 2×25 + 6×28 = 379. Impact for a problem is the sum of its 1–10 scores on the organizational impact factors.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22; office/worksheet-3-prioritizing-risk.xlsx:Impact!rows:1-18

### B-9852a1

> Answer: The risk of one potential problem is its estimated likelihood multiplied by its estimated impact. The risk of the whole data action is the sum of the estimated risks of all its potential problems for individuals.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-6

### B-100e35

> Answer: For each potential problem, the estimated likelihood is multiplied by its estimated impact to give the risk for that problem. The risk of the whole data action is the sum of the risks of all its potential problems. For example: 7×23 + 2×25 + 6×28 = 379.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

### B-f702cb

> Answer: For each potential problem, the estimated likelihood is multiplied by its estimated impact to give the risk per potential problem. The risk for the whole data action is the sum of those risks. In the example, 7×23 + 2×25 + 6×28 = 379.
> Sources: office/worksheet-3-prioritizing-risk.xlsx:Risk!rows:1-22

## pdf-office po-16

**Question:** What system requirement does the controls worksheet example propose for collecting data from the social media site?

**Reference answer:** Configure the API for more granular retrieval (full name and email only), inform users of the collection, and delete unneeded information afterwards.

**Expected sources:** office/worksheet-4-selecting-controls.xlsx

### B-3e8a36

> Answer: The example addresses the dignity-loss problem with three proposed requirements:
> 1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photograph if future-proofing requires it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> The worksheet notes that option 1 would significantly reduce collection, but the social media site may refuse to reconfigure its API.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-9

### B-7c7177

> Answer: For "Collection from the Social Media Site", the example proposes three requirements:
> 1. Configure the API to retrieve information more selectively, pulling only full name and email, with the option to pull the profile photograph if future-proofing requires it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-14

### B-d0cbce

> Answer: For "Collection from the Social Media Site", the example proposes three system requirements:
> 1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photo if future needs require it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> 
> Its considerations note that the first option most reduces collection, but the social media site may refuse to reconfigure the API.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-14

### B-85a58f

> Answer: The example lists three requirements for "Collection from the Social Media Site", aimed at the risk of dignity loss:
> 1. Configure the API to retrieve information more selectively, pulling only full name and email, with the option to pull a profile photograph if future-proofing needs it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> 
> The worksheet notes that the first option greatly reduces collection. It also notes that the social media site may refuse to reconfigure its API.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-9

### B-b1f1c1

> Answer: The example proposes three requirements for "Collection from the Social Media Site":
> 1. Configure the API to retrieve information more selectively: pull full name and email only, with the option to pull the profile photograph if future-proofing requires it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> 
> The example's notes say option 1 would greatly reduce collection, but the social media site may refuse to reconfigure its API.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-9

### B-8fbd08

> Answer: The example gives three options:
> 1. Configure the API to retrieve information more selectively: pull full name and email only, with the option to pull the profile photograph if future-proofing needs it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> 
> The first option significantly reduces collection. The worksheet notes the social media site may refuse to reconfigure the API.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-9

### B-bb18a1

> Answer: The example proposes three potential system requirements:
> 1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photo if future needs require it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> 
> The worksheet notes that the social media site might refuse to reconfigure its API.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:1-14

### B-9f2674

> Answer: The example lists three candidate requirements:
> 1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photograph if future needs require it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> 
> The worksheet's assessment notes:
> - Option 1 greatly reduces collection and may lower dignity loss, loss of autonomy and loss of trust.
> - Option 2 may not reduce risk, because users cannot stop the information being revealed.
> - Option 3 depends on the social media site, which may refuse to reconfigure the API; it reduces dignity loss but not necessarily loss of autonomy or loss of trust.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9

### B-9f4fc2

> Answer: For "Collection from the Social Media Site", the example proposes three requirements:
> 1. Configure the API to retrieve information more selectively: pull only full name and email, with the option to pull the profile photograph later if future-proofing needs it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> 
> The considerations column says option 1 greatly reduces collection and could lower the risk of dignity loss, loss of autonomy and loss of trust. The catch is that the social media site may refuse to reconfigure its API.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:1-14

### B-60810b

> Answer: For "Collection from the Social Media Site", the worksheet proposes three requirements:
> 1. Configure the API to retrieve information more selectively, pulling only full name and email, with the option to pull the profile photograph if future-proofing requires it.
> 2. Inform users of the collection.
> 3. Delete unneeded information after collection.
> 
> The first is noted to significantly reduce collection, and the third to decrease the risk of dignity loss.
> Sources: office/worksheet-4-selecting-controls.xlsx:Define System Requirements!rows:9-14

## pdf-office po-17

**Question:** Does a bankruptcy standing trustee have to follow the handbook's practice tips?

**Reference answer:** No: they are encouraged to follow them but the Practice Tips are not mandatory (the Handbook's duties otherwise are).

**Expected sources:** office/ust-handbook-chapter1.docx

### B-7d9dba

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but these are not mandatory. Trustees must still be familiar with the Bankruptcy Code, the Federal Rules of Bankruptcy Procedure, local rules and case law.
> Sources: office/ust-handbook-chapter1.docx:9-9

### B-acaef1

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but these are not mandatory. They still must comply with all duties under the Bankruptcy Code, the Rules, local rules and court orders.
> Sources: office/ust-handbook-chapter1.docx:9-13

### B-72ceb4

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but the Handbook says they are not mandatory.
> Sources: office/ust-handbook-chapter1.docx:9-9

### B-f3056c

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory.
> Sources: office/ust-handbook-chapter1.docx:9-9

### B-a8d311

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory.
> Sources: office/ust-handbook-chapter1.docx:9

### B-90b4e4

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory.
> Sources: office/ust-handbook-chapter1.docx:9-9

### B-f45d01

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory.
> Sources: office/ust-handbook-chapter1.docx:9

### B-3b5f7b

> Answer: No. Standing trustees are encouraged to follow the Practice Tips in the handbook, but they are not mandatory.
> Sources: office/ust-handbook-chapter1.docx:9-9

### B-9498ec

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but they are not mandatory.
> Sources: office/ust-handbook-chapter1.docx:9-9

### B-394fd2

> Answer: No. Standing trustees are encouraged to follow the Practice Tips, but these are not mandatory.
> Sources: office/ust-handbook-chapter1.docx:9

## pdf-office po-24

**Question:** How much money does the sample disclosure policy offer reporters for a valid vulnerability?

**Reference:** not in the documents.

### B-519e45

> Answer: None. The policy must state that reporters who submit vulnerabilities give up any claim to compensation. Agencies may link to a separate bug bounty program that pays, but a disclosure policy is distinct from a paid bug bounty. The sample policy names no amount.
> Sources: cisa/bod-20-01.pdf:page:5:10-17; cisa/bod-20-01.pdf:page:3:15-19

### B-06a2fa

> Answer: None. The directive requires the policy to state that by submitting, reporters waive any claims to compensation. Agencies may link to a separate bug bounty program policy that involves payment, and the directive describes a vulnerability disclosure policy as distinct from a paid bug bounty. I did not open the template's own compensation wording.
> Sources: cisa/bod-20-01.pdf:page:5:10-17; cisa/bod-20-01.pdf:page:3:15-19

### B-3b09f7

> Answer: None. The sample policy offers no payment. It suggests a statement that reporters have no expectation of payment and waive any future pay claims against the U.S. Government. BOD 20-01 says an agency may link to a separate bug bounty policy that involves payment, but it does not require bug bounties.
> Sources: office/cisa-bod-20-01-vdp-template.docx:104-104; cisa/bod-20-01.pdf:page:5:9-13; cisa/bod-20-01.pdf:page:3:1-22
