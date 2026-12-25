# Blind review

## sqlalchemy sa-02

**Question:** Which dialect package do I need to connect to IBM Netezza from SQLAlchemy 2.1?

**Reference answer:** nzalchemy, but at the moment it supports only the 1.3.x series of SQLAlchemy, so it does not cover 2.1.

**Expected sources:** dialects/index.rst

### B-8bfcc8

> Answer: The external dialect `nzalchemy` (https://pypi.org/project/nzalchemy/), listed for "IBM Netezza Performance Server". The table marks this entry with a footnote, and I did not read that footnote.
> Sources: dialects/index.rst:111-113, dialects/index.rst:163

### B-fb5e88

> Answer: The dialects table lists IBM Netezza Performance Server under the third-party dialect `nzalchemy`. The table has a footnote [1] that I did not read.
> Sources: dialects/index.rst:111-113

### B-de96d4

> Answer: The external dialect `nzalchemy`, which the External Dialects table lists for "IBM Netezza Performance Server".
> Sources: dialects/index.rst:111-113

### B-0256fc

> Answer: Use the external dialect `nzalchemy`, listed for "IBM Netezza Performance Server". The table entry has a footnote [1], which I did not read.
> Sources: dialects/index.rst:88-113

### B-c8658b

> Answer: Use the external dialect `nzalchemy`. It is listed as "IBM Netezza Performance Server [1]" in the external dialects table. I didn't read what footnote [1] says.
> Sources: dialects/index.rst:111-116

## sqlalchemy sa-03

**Question:** One of my columns has a server_default, but for a particular object I want NULL stored. Setting the attribute to None still gives me the default, so what should I assign instead?

**Reference answer:** The null() construct from sqlalchemy, for example data=null(). It goes into the INSERT directly and bypasses client-side and server-side defaults, whereas None is treated as if the attribute had never been set.

**Expected sources:** orm/persistence_techniques.rst

### B-974519

> Answer: Assign `null()` (from `sqlalchemy import null`), e.g. `MyObject(id=1, data=null())`. The ORM puts SQL NULL straight into the INSERT and skips both client-side and server-side defaults. Plain `None` is treated as "never assigned". The other option is to declare the column type with `.evaluates_none()` (e.g. `String(50).evaluates_none()`); then `None` itself is stored as NULL.
> Sources: orm/persistence_techniques.rst:150-230

### B-8500c5

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`; e.g. `MyObject(id=1, data=null())`). The ORM puts it straight into the INSERT, skipping client and server defaults, so NULL is stored. To make plain `None` store NULL on every object, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:160-225

### B-ea3e5f

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`), for example `MyObject(data=null())`. The ORM puts NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL for every object, give the column's type `.evaluates_none()` instead.
> Sources: orm/persistence_techniques.rst:178-221

### B-c50a38

> Answer: Assign the `null()` SQL construct, e.g. `MyObject(id=1, data=null())` with `from sqlalchemy import null`. The INSERT then contains SQL NULL directly and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL instead, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-230

### B-67a631

> Answer: Assign the SQL construct `null()` (`from sqlalchemy import null`; `obj.data = null()`). The ORM then puts NULL straight into the INSERT, bypassing client-side and server-side defaults. Alternatively, mark the column type with `.evaluates_none()` (e.g. `String(50).evaluates_none()`); then plain `None` is also stored as NULL.
> Sources: orm/persistence_techniques.rst:150-230

### B-91fec9

> Answer: Assign the `null()` SQL construct (`from sqlalchemy import null`; `obj.data = null()`). The INSERT then contains SQL NULL and skips both client-side and server-side defaults. Alternatively, define the column type with `.evaluates_none()` (e.g. `String(50).evaluates_none()`), and plain `None` will then be stored as NULL.
> Sources: orm/persistence_techniques.rst:150-230

### B-44c44b

> Answer: Assign the `null()` SQL construct, e.g. `MyObject(id=1, data=null())` after `from sqlalchemy import null`. It puts SQL NULL directly into the INSERT and skips client- and server-side defaults. To make plain `None` store NULL instead, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:162-221

### B-81139e

> Answer: Assign `null()` from `sqlalchemy` (for example `obj = MyObject(id=1, data=null())`). The ORM puts SQL NULL directly into the INSERT and skips both client-side and server-side defaults. The other option is to declare the type with `.evaluates_none()`, such as `String(50).evaluates_none()`. Then assigning `None` is also stored as NULL.
> Sources: orm/persistence_techniques.rst:150-230

### B-11059e

> Answer: Assign `null()` (`from sqlalchemy import null`), for example `obj.data = null()`. The ORM then puts SQL NULL straight into the INSERT and skips both client-side and server-side defaults. If you want a plain `None` to be stored as NULL instead, declare the column's type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-221

### B-d5df41

> Answer: Assign the `null()` SQL construct, e.g. `MyObject(id=1, data=null())` after `from sqlalchemy import null`. The ORM puts NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL everywhere, declare the column type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-230

### B-72e866

> Answer: Assign the SQL `null()` construct, for example `MyObject(id=1, data=null())` with `from sqlalchemy import null`. It always puts SQL NULL directly into the INSERT and skips both client-side and server-side defaults. If you want plain `None` to be stored as NULL, declare the type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-230

### B-0943db

> Answer: Assign the `null()` SQL construct (`from sqlalchemy import null`; `obj.data = null()`). The ORM puts SQL NULL straight into the INSERT and skips client- and server-side defaults. The other option is to declare the column type with `.evaluates_none()` (for example `String(50).evaluates_none()`). The ORM then passes plain `None` through as NULL.
> Sources: orm/persistence_techniques.rst:150-230

### B-1ead69

> Answer: Assign the SQL `null()` construct, e.g. `MyObject(id=1, data=null())` after `from sqlalchemy import null`. It always puts SQL NULL into the INSERT and skips client-side and server-side defaults. Plain `None` counts as "not assigned", so the default is used. If you want `None` itself to mean NULL, declare the type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-221

### B-b21098

> Answer: Assign the `null()` SQL construct: `from sqlalchemy import null; obj = MyObject(id=1, data=null())`. It always puts SQL NULL directly into the INSERT and skips client- and server-side defaults. To make plain `None` store NULL instead, declare the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-240

### B-468de2

> Answer: Assign the `null()` SQL construct, for example `MyObject(id=1, data=null())` with `from sqlalchemy import null`. It puts NULL directly into the INSERT and skips both client-side and server-side defaults. To make a plain `None` store NULL for every object, declare the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`.
> Sources: orm/persistence_techniques.rst:150-230

## sqlalchemy sa-05

**Question:** If an UPDATE sets a column to the value it already had, does that row still count in result.rowcount?

**Reference answer:** Yes. rowcount is the number of rows matched by the WHERE clause, no matter whether they were actually modified.

**Expected sources:** tutorial/data_update.rst

### B-ee3fa1

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not the row actually changed. Caveats: it may not be available when the statement uses RETURNING or runs as executemany, it is -1 when the DBAPI can't determine it, and some third-party drivers don't support it.
> Sources: tutorial/data_update.rst:322-346

### B-690056

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not the row was actually changed. Caveats: it may not be available for UPDATE/DELETE with RETURNING or for executemany (this depends on the DBAPI). It returns -1 when the DBAPI can't determine it, and some third-party drivers don't support it at all (check `supports_sane_rowcount`).
> Sources: tutorial/data_update.rst:325-351

### B-cfda9e

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. It may be unavailable when the statement uses RETURNING or executemany, depending on the driver; in that case it is -1.
> Sources: tutorial/data_update.rst:323-334

### B-199ad8

> Answer: Yes. `rowcount` is the number of rows matched by the WHERE clause, whether or not the row was actually changed. The caveats: it may not be available for UPDATE with RETURNING or for executemany, depending on the DBAPI. It is `-1` when the DBAPI does not report a count.
> Sources: tutorial/data_update.rst:323-334

### B-393bd1

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. It may be unavailable with RETURNING or executemany, depending on the DBAPI, and is `-1` when the DBAPI can't determine it.
> Sources: tutorial/data_update.rst:325-334

### B-86e6a8

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. If the DBAPI can't determine it, the value is -1.
> Sources: tutorial/data_update.rst:323-334

### B-cd88a6

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available with RETURNING or executemany (this depends on the driver), and it is -1 when the driver can't determine it.
> Sources: tutorial/data_update.rst:288-334

### B-2aa1e3

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Some caveats apply: it may be missing for UPDATEs that use RETURNING or executemany (this depends on the DBAPI), and it is -1 when the DBAPI can't determine it.
> Sources: tutorial/data_update.rst:327-341

### B-cbb031

> Answer: Yes. rowcount is the number of rows **matched** by the WHERE clause, whether or not the row was actually changed. Caveats: it may not be available when the statement uses RETURNING or executemany, and it is -1 when the DBAPI can't determine it.
> Sources: tutorial/data_update.rst:325-335

### B-5ffc3b

> Answer: Yes. rowcount is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available for statements that use RETURNING or executemany (this depends on the DBAPI), and it is -1 when the DBAPI cannot determine it.
> Sources: tutorial/data_update.rst:323-334

### B-730fdc

> Answer: Yes. rowcount is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. It may be missing with RETURNING or executemany (this depends on the DBAPI), and it is -1 when the DBAPI cannot tell.
> Sources: tutorial/data_update.rst:325-335

### B-0a98dd

> Answer: Yes. `rowcount` is the number of rows matched by the WHERE clause, whether or not the row was actually changed. Caveats: it may not be available for UPDATE/DELETE with RETURNING or for executemany runs (this depends on the DBAPI). It is `-1` when the DBAPI can't determine it.
> Sources: tutorial/data_update.rst:325-351

### B-f023a3

> Answer: Yes. `rowcount` is the number of rows matched by the WHERE clause, whether or not the row was actually changed. It may not be available for UPDATE with RETURNING or for executemany, and it returns -1 when the DBAPI does not report it.
> Sources: tutorial/data_update.rst:288-297, 325-334

### B-682750

> Answer: Yes. `rowcount` is the number of rows **matched** by the WHERE clause, whether or not they were actually changed. Caveats: it may not be available for statements with RETURNING or for executemany (this depends on the DBAPI), and it is -1 when the DBAPI can't determine it.
> Sources: tutorial/data_update.rst:325-334

### B-028974

> Answer: Yes. `rowcount` is the number of rows matched by the WHERE clause, whether or not they were actually changed. Caveats: rowcount may not be available for UPDATE with RETURNING or for executemany (this depends on the DBAPI), and it is `-1` when the DBAPI doesn't report it.
> Sources: tutorial/data_update.rst:291-297, tutorial/data_update.rst:325-334

## sqlalchemy sa-06

**Question:** I turned on INFO logging for SQLAlchemy while the app was already running, but an open Session still doesn't print its SQL. When does the change take effect?

**Reference answer:** When the next connection is taken from the pool, because the level is only checked at that point. For a Session that is after its current transaction has ended and another has begun.

**Expected sources:** core/engines.rst

### B-ddce71

> Answer: The Engine checks the log level only when it takes a new connection from the pool. A Session that is in a transaction therefore won't log SQL until that transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-8d6ef8

> Answer: The Engine checks the logging level only when a new connection is taken from the pool. An active Session therefore won't log SQL under the new setting until its current transaction ends and a new one begins, because that is when it gets a new Connection.
> Sources: core/engines.rst:544-556

### B-fad9e6

> Answer: The Engine checks the logging level only when it gets a new connection from the pool. An open Session that is in a transaction will not log SQL until that transaction ends and a new one begins with a new connection.
> Sources: core/engines.rst:544-556

### B-7cb906

> Answer: The Engine checks the logging level only when it takes a new connection from the pool. An active Connection, or a Session in the middle of a transaction, won't log SQL under the new setting until it gets a new connection. For a Session, that happens after the current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-038200

> Answer: The Engine checks the logging level only when it gets a new connection from the pool. A Session that is already in a transaction therefore logs nothing new until that transaction ends and a new one begins with a new connection.
> Sources: core/engines.rst:544-556

### B-42ab31

> Answer: The Engine only checks the log level when a new connection is taken from the pool. An active Session therefore won't log SQL until its current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-1815d5

> Answer: The Engine checks the log level only when a new connection is taken from the pool. A Session that is already in a transaction keeps its current connection. It will log SQL under the new setting only after that transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-4db214

> Answer: The Engine checks the logging level only when a new connection is taken from the pool. A Session that is in a transaction starts logging only after that transaction ends and a new one begins, because that is when it gets a new connection.
> Sources: core/engines.rst:544-556

### B-f69442

> Answer: The Engine checks the logging level only when a new connection is taken from the pool. An active Connection, or a Session that is in a transaction, won't log SQL under the new setting until it gets a new connection. For a Session, that happens after the current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-423a00

> Answer: The Engine checks the log level only when it gets a new connection from the pool. A Session that is in a transaction therefore starts logging under the new setting only after its current transaction ends and a new one begins with a new connection.
> Sources: core/engines.rst:544-556

### B-db2f7c

> Answer: The Engine checks the log level only when a new connection is taken from the pool. A Session that is in a transaction starts logging under the new setting only after its current transaction ends and a new one begins. The default level is WARNING for the whole `sqlalchemy` namespace.
> Sources: core/engines.rst:540-556

### B-de6531

> Answer: The Engine checks the log level only when it gets a new connection from the pool. An active Connection, or a Session in the middle of a transaction, won't log SQL until a new connection is procured. For a Session, that means after the current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-3de916

> Answer: The Engine checks the logging level only when a new connection is taken from the pool. A Session that is already in a transaction keeps its current connection, so it starts logging under the new settings only after that transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-68760f

> Answer: The Engine only checks the logging level when a new connection is taken from the pool. An already open Connection, or a Session in the middle of a transaction, won't log SQL under the new setting until a new connection is obtained. For a Session, that is after the current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

### B-aea511

> Answer: The Engine checks the log level only when a new connection is taken from the pool. An already active Connection, or a Session in an open transaction, won't log under the new settings until it gets a new connection. For a Session, that means after the current transaction ends and a new one begins.
> Sources: core/engines.rst:544-556

## sqlalchemy sa-09

**Question:** My mapped dataclass fills a column through default_factory, but rows I add with a plain insert() statement don't get that value. What should I use instead?

**Reference answer:** insert_default. default_factory only runs when an object is constructed, so a plain insert() never uses it, while insert_default applies to every INSERT statement.

**Expected sources:** faq/ormconfiguration.rst

### B-81b9c0

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it has no effect on a plain `insert()`. `insert_default` applies to INSERT statements however they are run. With dataclasses you may use `default` or `insert_default`, but not both.
> Sources: faq/ormconfiguration.rst:420-445, faq/ormconfiguration.rst:447-474

### B-62b129

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` works only for dataclasses and only runs when the object is constructed, that is, for objects saved through `Session.add()` and flush or commit. It doesn't apply to a plain `insert()` statement.
> Sources: faq/ormconfiguration.rst:431-442

### B-2953e4

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter and runs only when the object is constructed, so it has no effect on a plain `insert()`. `insert_default` applies to INSERT statements however they are run. It can't be combined with `default`.
> Sources: faq/ormconfiguration.rst:412-442, 447-474

### B-3c5a72

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is for dataclasses only and runs only when the object is constructed, so a plain `insert()` never uses it. `insert_default` applies to every INSERT, however it is run. Note that the dataclass `default` cannot be used together with `insert_default`.
> Sources: faq/ormconfiguration.rst:431-442, faq/ormconfiguration.rst:412-418

### B-170c59

> Answer: Use `mapped_column(insert_default=...)` instead. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It therefore works for unit-of-work inserts (`Session.add()` with flush/commit) but not for a plain `insert()`. `insert_default` applies to INSERT statements however they are run.
> Sources: faq/ormconfiguration.rst:431-445

### B-ba2710

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is for dataclasses only and runs only when the object is constructed, so it works only with unit of work (`Session.add` + flush/commit). `insert_default` applies to every INSERT however it is run.
> Sources: faq/ormconfiguration.rst:431-442

### B-c3cac3

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so a plain `insert()` doesn't use it; it only helps with `Session.add()` plus flush or commit. `insert_default` applies to every INSERT, however it is run.
> Sources: faq/ormconfiguration.rst:431-442

### B-b93561

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It does not apply to a plain `insert()`, only to unit-of-work inserts (`Session.add` plus flush/commit). `insert_default` applies to INSERT statements no matter how they are run.
> Sources: faq/ormconfiguration.rst:431-445

### B-9968ee

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It has no effect on a plain `insert()` and works only for objects saved through the unit of work (`Session.add()` plus flush or commit). `insert_default` applies to INSERT statements however they are run. Note that you can't combine `insert_default` with `default`.
> Sources: faq/ormconfiguration.rst:431-474, faq/ormconfiguration.rst:414-428

### B-a585cf

> Answer: Use `mapped_column.insert_default` instead. `default_factory` is a dataclass-only parameter and runs only when the object is constructed, so it works only for unit-of-work inserts (Session.add plus flush/commit) and not for a plain `insert()`. `insert_default` applies to INSERT statements however they are run. With dataclasses, you can use it only if no `default` is set.
> Sources: faq/ormconfiguration.rst:431-473

### B-fdcb1c

> Answer: Use `mapped_column.insert_default`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it has no effect for a plain `insert()`. `insert_default` applies to INSERT statements however they are run. Note that `insert_default` and `default` can't be used together.
> Sources: faq/ormconfiguration.rst:431-474, faq/ormconfiguration.rst:412-418

### B-08c06f

> Answer: Use `mapped_column(insert_default=...)` instead. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It does not apply to a plain `insert()` statement, only to objects inserted through the unit of work (`Session.add()` plus flush or commit). `insert_default` applies to INSERT statements however they are run. It cannot be used together with `default`.
> Sources: faq/ormconfiguration.rst:412-418, 431-445, 447-474

### B-97335f

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed, so it doesn't apply to a plain `insert()`; it only works through the unit of work (Session.add plus flush/commit). `insert_default` applies to INSERT statements however they are run.
> Sources: faq/ormconfiguration.rst:431-473

### B-c34a86

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is a dataclass-only parameter that runs only when the object is constructed. It does not apply to a plain `insert()` statement and only works with unit-of-work inserts (`Session.add()` followed by flush/commit). `insert_default` applies to every INSERT however it is run. On a dataclass, `default` and `insert_default` can't be used together.
> Sources: faq/ormconfiguration.rst:420-474

### B-0529b0

> Answer: Use `mapped_column(insert_default=...)`. `default_factory` is dataclass-only and runs only when the object is constructed, so it works only through the unit of work (`Session.add()` plus flush/commit). It does nothing for a plain `insert()`. `insert_default` applies to INSERT statements however they are run.
> Sources: faq/ormconfiguration.rst:431-474

## sqlalchemy sa-11

**Question:** What happens to the association object in between when I set a scalar association proxy to None?

**Reference answer:** It stays in place, unless the proxy was created with cascade_scalar_deletes=True; then it is removed as well.

**Expected sources:** orm/extensions/associationproxy.rst

### B-2cf1c7

> Answer: By default the association object (e.g. `a.ab`) stays in place. It is removed only when `cascade_scalar_deletes=True` is set on the association proxy.
> Sources: orm/extensions/associationproxy.rst:664-678

### B-b91b5a

> Answer: By default the association object stays in place (`a.ab` remains). It is removed only when the proxy is created with `cascade_scalar_deletes=True`; then `a.b = None` also sets `a.ab` to None. Collection-based proxies are different: they always remove the association object.
> Sources: orm/extensions/associationproxy.rst:639-682

### B-8601ce

> Answer: By default the association object stays in place. It is removed (`a.ab` becomes None) only if the proxy is created with `cascade_scalar_deletes=True`. This differs from collection-based proxies, where the association object is always removed.
> Sources: orm/extensions/associationproxy.rst:623-682

### B-9ab402

> Answer: By default the association object (e.g. `a.ab`) stays in place. It is removed only when `cascade_scalar_deletes=True` is set on the proxy. Collection-based proxies behave differently: they always remove the association object.
> Sources: orm/extensions/associationproxy.rst:664-682

### B-f346bd

> Answer: By default the association object stays in place, so after `a.b = None`, `a.ab` still exists. It is removed only if `AssociationProxy.cascade_scalar_deletes` is set; then `a.ab` becomes None. Collection-based proxies behave differently: they always remove the association object, and whether its row is deleted depends on the relationship's cascade setting.
> Sources: orm/extensions/associationproxy.rst:669-680

### B-cf7898

> Answer: By default the association object (e.g. `a.ab`) stays in place. It is removed (`a.ab is None`) only when the proxy has `cascade_scalar_deletes=True`. Collection-based proxies behave differently: the association object is always removed, and whether its row is deleted depends on the relationship's cascade setting.
> Sources: orm/extensions/associationproxy.rst:623-682

### B-841236

> Answer: By default it stays in place: `a.ab` remains. It is removed (`a.ab is None`) only if the proxy is set up with `cascade_scalar_deletes=True`. Collection-based proxies are different: there the association object is always removed.
> Sources: orm/extensions/associationproxy.rst:639-682

### B-d01aa4

> Answer: By default (without `cascade_scalar_deletes`), the association object (e.g. `a.ab`) stays in place. With `cascade_scalar_deletes=True`, setting the proxy to None removes the association object too (`a.ab is None`).
> Sources: orm/extensions/associationproxy.rst:623-682

### B-55567c

> Answer: By default (`cascade_scalar_deletes` not set), the association object (such as `a.ab`) stays in place. With `AssociationProxy.cascade_scalar_deletes=True`, setting the proxy to None also removes it (`a.ab` becomes None). Collection-based proxies behave differently: their association object is always removed, and whether the row is deleted depends on the relationship cascade.
> Sources: orm/extensions/associationproxy.rst:669-678

### B-2a2463

> Answer: Without `cascade_scalar_deletes`, the association object (for example `a.ab`) stays in place. With `cascade_scalar_deletes=True`, setting `a.b = None` also removes it, so `a.ab is None`. Collection-based proxies behave differently: they always remove the association object, and whether its row is deleted depends on the relationship cascade.
> Sources: orm/extensions/associationproxy.rst:623-682

### B-c0dc31

> Answer: By default the association object (e.g. `a.ab`) stays in place. It is removed only if the proxy was created with `cascade_scalar_deletes=True`. Collection-based proxies behave differently: they always remove the association object.
> Sources: orm/extensions/associationproxy.rst:639-682

### B-ab5ae7

> Answer: By default the association object stays in place (e.g. `a.ab` remains). It is removed only when `AssociationProxy.cascade_scalar_deletes` is set; then `a.b = None` also makes `a.ab` None. Proxies to collections behave differently: there the association object is always removed.
> Sources: orm/extensions/associationproxy.rst:669-678

### B-e1b34c

> Answer: The association object stays in place, unless `AssociationProxy.cascade_scalar_deletes=True` is set; then setting the proxy to None removes it too (`a.ab` becomes None). Collection-based proxies behave differently: they always remove the association object.
> Sources: orm/extensions/associationproxy.rst:669-678

### B-4f5b19

> Answer: By default the association object (e.g. `a.ab`) stays in place. It is only removed, so that `a.ab is None`, if the proxy has `cascade_scalar_deletes=True`. Collection-based proxies behave differently: they always remove the association object.
> Sources: orm/extensions/associationproxy.rst:623-682

### B-d8cea5

> Answer: By default the association object stays in place (e.g. `a.ab` remains). It is removed only if `AssociationProxy.cascade_scalar_deletes=True` is set. Collection-based proxies behave differently: they always remove the association object, and the relationship cascade decides whether the row is deleted.
> Sources: orm/extensions/associationproxy.rst:669-680

## sqlalchemy sa-12

**Question:** We still pass future=True to create_engine from our 1.4 days. Is that a problem in 2.x, or can it stay?

**Reference answer:** It can stay. The parameter is kept for backwards compatibility, but if it is given at all, its value has to be True.

**Expected sources:** core/future.rst

### B-f3fed7

> Answer: It can stay. In 2.0 the `future` parameter of `create_engine()` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-ba4b81

> Answer: It can stay. In 2.0 the `future` parameter of `create_engine` (and of `Session`) is still accepted for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-f29882

> Answer: It can stay. In 2.0 the `future` parameter of `create_engine` (and `Session`) is kept for backward compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-d8cbfa

> Answer: It can stay. In 2.0 the `future` parameter on `create_engine` and `Session` is still accepted for backwards compatibility. If you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-0eab91

> Answer: It can stay. In 2.0 the `future` parameter on `create_engine()` and `Session` remains available for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-d9edc3

> Answer: It can stay. In 2.x, `future` is still accepted on `create_engine` and `Session` for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-d7cdff

> Answer: It can stay. In 2.0 the `future` parameter on `create_engine` and `Session` is still accepted for backward compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-71e886

> Answer: It can stay. In 2.x the `future` parameter of `create_engine` and `Session` remains for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-5e7c6f

> Answer: It can stay. In 2.0, the `future` parameter of `create_engine` and `Session` is still accepted for backwards compatibility. If you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-ece367

> Answer: It can stay. In 2.0 the `future` parameter of `create_engine` (and `Session`) is still accepted for backwards compatibility, but if you pass it, it must stay `True`.
> Sources: core/future.rst:3-16

### B-4bc9b2

> Answer: It can stay. In 2.x the `future` parameter on `create_engine` and `Session` remains for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-fdbbb4

> Answer: It can stay. In 2.x the `future` parameter on `create_engine()` and `Session` is still accepted for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-877594

> Answer: It can stay. In 2.x the `future` parameter on `create_engine` (and on `Session`) is still accepted for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-ff0cae

> Answer: It can stay. In 2.0 the `future` parameter on `create_engine` and `Session` is still accepted for backward compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

### B-3d2480

> Answer: It can stay. In 2.x the `future` parameter on `create_engine` and `Session` is kept for backwards compatibility, but if you pass it, it must be `True`.
> Sources: core/future.rst:3-16

## sqlalchemy sa-14

**Question:** Which kind of bulk INSERT, UPDATE or DELETE through Session.execute() can't give me rows back with returning()?

**Reference answer:** Bulk UPDATE by primary key, that is update() executed with a list of dictionaries that contain the primary keys. All the other forms support RETURNING.

**Expected sources:** orm/queryguide/dml.rst

### B-7a5370

> Answer: "Bulk UPDATE by primary key", meaning `update(Model)` passed to `Session.execute()` together with a list of parameter dictionaries. It uses DBAPI executemany, which normally does not return rows.
> Sources: orm/queryguide/dml.rst:776-812

### B-790f88

> Answer: Bulk UPDATE by primary key, meaning `update(Model)` passed together with a list of parameter dictionaries. It runs through DBAPI executemany, which usually can't return rows, so RETURNING is not available. Bulk INSERT and UPDATE/DELETE with WHERE criteria do support RETURNING, except on MySQL.
> Sources: orm/queryguide/dml.rst:776-822, 114-121, 1158-1189

### B-6b9638

> Answer: "Bulk UPDATE by primary key" mode, which means passing `update(Model)` with a list of parameter dictionaries that each contain a full primary key. It uses DBAPI executemany, which normally doesn't return result rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:776-811

### B-f98f8d

> Answer: "Bulk UPDATE by primary key", meaning `update()` passed to `Session.execute()` with a list of parameter dictionaries. It uses DBAPI executemany, which usually can't return rows. ORM UPDATE/DELETE with custom WHERE criteria do support `returning()`, and so does ORM bulk INSERT.
> Sources: orm/queryguide/dml.rst:802-811, orm/queryguide/dml.rst:1158-1189

### B-4adb11

> Answer: "Bulk UPDATE by primary key", meaning `update(User)` passed together with a list of parameter dictionaries. It runs through DBAPI executemany, which usually does not return result rows, so RETURNING is not available. Bulk INSERT and UPDATE/DELETE with custom WHERE criteria do support `returning()`.
> Sources: orm/queryguide/dml.rst:41-42, 776-822, 1158-1163

### B-f0d538

> Answer: The "bulk UPDATE by primary key" feature, where you pass a list of parameter dictionaries. It goes through DBAPI executemany, which usually cannot return result rows. ORM bulk INSERT and ORM UPDATE/DELETE with WHERE criteria do support `returning()`.
> Sources: orm/queryguide/dml.rst:808-811, orm/queryguide/dml.rst:1158-1189

### B-92a2df

> Answer: The "bulk UPDATE by primary key" mode, where you pass a list of parameter dictionaries. It runs as a DBAPI executemany, which normally doesn't return result rows.
> Sources: orm/queryguide/dml.rst:808-811

### B-ce7a77

> Answer: The "bulk UPDATE by primary key" form, meaning `update()` passed with a list of parameter dictionaries. It uses DBAPI executemany, which normally doesn't return rows, so RETURNING isn't available. (Bulk ORM INSERT does support RETURNING on all included backends except MySQL.)
> Sources: orm/queryguide/dml.rst:808-811, orm/queryguide/dml.rst:114-121

### B-b6c697

> Answer: The "bulk UPDATE by primary key" mode, meaning `update(Model)` passed to `Session.execute()` with a list of parameter dictionaries. It runs as executemany, which usually can't return rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:776-811

### B-8d52c7

> Answer: The "bulk UPDATE by primary key", meaning an `update()` passed to `Session.execute()` with a list of parameter dictionaries. It uses DBAPI executemany, which usually doesn't return result rows, so RETURNING isn't available.
> Sources: orm/queryguide/dml.rst:798-822

### B-1eb6e5

> Answer: "Bulk UPDATE by primary key", meaning an `update()` run with a list of parameter dictionaries. It uses DBAPI executemany, which usually doesn't return result rows. The older legacy bulk methods, such as `bulk_insert_mappings`, also don't support RETURNING.
> Sources: orm/queryguide/dml.rst:808-811; orm/queryguide/dml.rst:585-593

### B-49bd56

> Answer: The ORM "bulk UPDATE by primary key", meaning an `update()` run with a list of parameter dictionaries. It uses DBAPI executemany, which usually does not return rows.
> Sources: orm/queryguide/dml.rst:802-811

### B-b365f0

> Answer: The "bulk UPDATE by primary key", meaning an `update()` passed to `Session.execute()` with a list of parameter dictionaries. It runs through DBAPI executemany, which usually can't return result rows, so RETURNING is not available.
> Sources: orm/queryguide/dml.rst:798-822

### B-90bbf6

> Answer: "Bulk UPDATE by primary key", i.e. an `update()` run with a list of parameter dictionaries. That list makes the driver use executemany, which usually doesn't return rows. ORM UPDATE and DELETE with custom WHERE criteria do support `returning()`, and bulk INSERT supports RETURNING too.
> Sources: orm/queryguide/dml.rst:802-811, orm/queryguide/dml.rst:1156-1185

### B-409873

> Answer: The ORM "bulk UPDATE by primary key": an `update(Class)` passed to `Session.execute()` together with a list of parameter dictionaries. That list goes through DBAPI executemany, which usually can't return result rows.
> Sources: orm/queryguide/dml.rst:769-774, orm/queryguide/dml.rst:808-811

## sqlalchemy sa-15

**Question:** What column type do I get on PostgreSQL when I annotate an attribute as Mapped[Literal['new', 'done']]?

**Reference answer:** VARCHAR, not a native enum type, because native_enum defaults to False for typing.Literal. For a native type you have to supply an explicit sqlalchemy.Enum with a name.

**Expected sources:** orm/declarative_tables.rst

### B-01c3f0

> Answer: An `Enum` type that is not native (`native_enum=False`): no type name is generated and it is created as `VARCHAR`. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `Enum(..., name="...")` in the type annotation map or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1598

### B-d8f807

> Answer: An `Enum` that is not native: `native_enum` defaults to `False` for a `Literal`, no type name is generated, and the column is `VARCHAR`. The Literal must contain only strings, otherwise you get an error. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `Enum("new", "done", name="...")`, either in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1598, orm/declarative_tables.rst:1483-1510

### B-8e4d0c

> Answer: An `Enum` with `native_enum=False`. No type name is generated and the column is `VARCHAR`, not a PostgreSQL `CREATE TYPE`. To get a native PostgreSQL enum, give an explicit `Enum(..., name=...)`, either in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1580

### B-ad43eb

> Answer: A non-native Enum, which means VARCHAR. With `typing.Literal`, `native_enum` defaults to False and no type name is generated. To get a PostgreSQL `CREATE TYPE` enum, pass an explicit `sqlalchemy.Enum(..., name="...")` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1545-1598

### B-d63b30

> Answer: A `Literal` of strings maps to SQLAlchemy `Enum` with `native_enum=False`, so no name is generated and PostgreSQL gets a `VARCHAR` column. To get a native PostgreSQL `CREATE TYPE` enum, pass an explicit `Enum(..., name=...)` in the type map or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1413-1421, 1534-1598

### B-319d59

> Answer: `VARCHAR`. An `Enum` built from a `typing.Literal` defaults to `native_enum=False`, so no type name is generated and no `CREATE TYPE` is used. For a native PostgreSQL enum, give an explicit `sqlalchemy.Enum(..., name="...")` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1598

### B-ac4465

> Answer: A non-native Enum, i.e. `VARCHAR`. For `typing.Literal`, `native_enum` defaults to False and no name is generated. To get a PostgreSQL `CREATE TYPE` enum, use an explicit `Enum(..., name=...)`, either in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1580

### B-422917

> Answer: A `typing.Literal` maps to `Enum` with `native_enum=False` by default. No type name is generated, so on PostgreSQL you get `VARCHAR`, not `CREATE TYPE`. To get a native PostgreSQL enum, give an explicit `sqlalchemy.Enum(..., name="...")`, either in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1598, orm/declarative_tables.rst:1415-1425

### B-dc4da3

> Answer: A non-native `Enum`, which means VARCHAR. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `sqlalchemy.Enum(..., name=...)` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1598

### B-75876c

> Answer: A non-native `Enum`, which is created as `VARCHAR`. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated, so no `CREATE TYPE` is emitted. To get a PostgreSQL `CREATE TYPE` enum, give an explicit `sqlalchemy.Enum(..., name=...)` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1598

### B-9e5794

> Answer: `VARCHAR`. A `typing.Literal` becomes `Enum` with `native_enum=False`, so no name is generated and no `CREATE TYPE` is used. For a native PostgreSQL enum, give an explicit `sqlalchemy.Enum(..., name=...)`, either in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1545-1580

### B-9f8146

> Answer: The attribute maps to SQLAlchemy `Enum`, and for a `typing.Literal` `native_enum` defaults to False. No name is generated and VARCHAR is used, not a PostgreSQL `CREATE TYPE`. To get a native PostgreSQL enum, use an explicit `Enum(..., name="...")` in the type map or in `mapped_column`.
> Sources: orm/declarative_tables.rst:1534-1598

### B-9b0c6f

> Answer: A non-native `Enum`, stored as `VARCHAR`. For `typing.Literal`, `native_enum` defaults to False and no name is generated. To get a PostgreSQL `CREATE TYPE` enum, you must give an explicit `sqlalchemy.Enum(..., name=...)`, either in `type_annotation_map` or in the mapping.
> Sources: orm/declarative_tables.rst:1415-1425, orm/declarative_tables.rst:1534-1574

### B-473c41

> Answer: A non-native Enum stored as `VARCHAR`. For a `typing.Literal`, `native_enum` defaults to False and no type name is generated, so no `CREATE TYPE` is emitted. To get a PostgreSQL `CREATE TYPE` enum, map the Literal to an explicit `Enum(..., name="...")`, either in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1534-1580

### B-b65c7c

> Answer: A non-native `Enum`, stored as `VARCHAR`. With `typing.Literal`, `native_enum` defaults to False and no name is generated. To get a PostgreSQL `CREATE TYPE`, declare an explicit `Enum(..., name="...")` in `type_annotation_map` or in `mapped_column()`.
> Sources: orm/declarative_tables.rst:1536-1600

## sqlalchemy sa-16

**Question:** In our tests the Session is bound to a connection whose outer transaction gets rolled back at the end. How do I set up the Session so that the tested code can call commit() and rollback() without touching that outer transaction?

**Reference answer:** Pass join_transaction_mode="create_savepoint" together with bind=connection. The Session then works with SAVEPOINTs for its own commit and rollback and leaves the external transaction as it was.

**Expected sources:** orm/session_transaction.rst

### B-75365c

> Answer:
> 1. Open a Connection and begin the outer transaction on it.
> 2. Create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`.
> 
> The Session then uses SAVEPOINTs for its BEGIN, COMMIT and ROLLBACK, so the outer transaction stays as it was passed in and can be rolled back at the end. Since 2.0, no event handlers are needed to reset the nested transaction.
> Sources: orm/session_transaction.rst:636-691

### B-ceae9f

> Answer: Open a Connection and start the outer transaction with `connection.begin()`. Then create the Session as `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session will use SAVEPOINTs for its own BEGIN, COMMIT and ROLLBACK and leave the outer transaction as it found it. At teardown, roll back the outer transaction.
> Sources: orm/session_transaction.rst:651-691

### B-8a6669

> Answer: 
> 1. Open a Connection and begin a transaction on it (`self.trans = self.connection.begin()`).
> 2. Create the Session with `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so the tested code can call `commit()` and `rollback()` and the outer transaction stays as it was.
> 3. At teardown, call `session.close()` and then `self.trans.rollback()`. This reverts everything, including commits.
> 
> Since 2.0, no event handlers are needed to reset the nested transaction.
> Sources: orm/session_transaction.rst:636-707

### B-ad543f

> Answer: Bind the Session to the test connection and set `join_transaction_mode="create_savepoint"`, as in `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The tested code's `commit()` and `rollback()` then work on SAVEPOINTs. At teardown, roll back the outer transaction to undo everything.
> Sources: orm/session_transaction.rst:636-699

### B-b4a8b0

> Answer: Open a Connection and begin the outer transaction on it. Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so the outer transaction is left as it was. At teardown, call `session.close()` and then roll back the outer transaction, which undoes everything, including the commits.
> Sources: orm/session_transaction.rst:636-707

### B-71e9da

> Answer:
> 1. Open a Connection and begin a transaction on it (`self.trans = self.connection.begin()`).
> 2. Create the Session with `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its own BEGIN, COMMIT and ROLLBACK and leaves the outer transaction as it was.
> 3. In teardown, close the session and roll back the outer transaction.
> 
> Since 2.0 you no longer need event handlers to reset the nested transaction.
> Sources: orm/session_transaction.rst:636-713

### B-41e5ce

> Answer: Bind the Session to the connection that holds the outer transaction, with `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its own BEGIN/COMMIT/ROLLBACK, so the outer transaction stays as it was. Rolling it back at teardown undoes everything the test changed.
> Sources: orm/session_transaction.rst:651-696

### B-6c191d

> Answer: Open a connection, call `connection.begin()`, then create `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN, COMMIT and ROLLBACK, and leaves the outer transaction as it was. At teardown, close the session, roll back the outer transaction and close the connection.
> Sources: orm/session_transaction.rst:636-713

### B-e8147c

> Answer: Bind the Session to the connection that has the outer transaction, with `join_transaction_mode="create_savepoint"`: `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, and the outer transaction is left as it was.
> Sources: orm/session_transaction.rst:636-691

### B-e8c908

> Answer: Bind the Session to the connection with `join_transaction_mode="create_savepoint"`, for example `Session(bind=self.connection, join_transaction_mode="create_savepoint")`. The tested code can then call `commit()` and `rollback()`. In teardown, close the session and roll back the outer transaction with `self.trans.rollback()`, which undoes everything, including commits.
> Sources: orm/session_transaction.rst:636-707

### B-326ccf

> Answer: Open a connection and begin the outer transaction (`connection.begin()`). Then create the Session as `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK and leaves the outer transaction as it was. Roll back that outer transaction when the test tears down.
> Sources: orm/session_transaction.rst:651-688

### B-39c31a

> Answer: Open a Connection and begin the outer transaction with `connection.begin()`. Then create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK, so `commit()` and `rollback()` leave the outer transaction as it was. At teardown, close the session, roll back the outer transaction and close the connection. Since 2.0, no event handlers are needed to reset the nested transaction.
> Sources: orm/session_transaction.rst:636-710

### B-82b04f

> Answer:
> 1. Open a connection and call `connection.begin()` to start the outer transaction.
> 2. Create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN, COMMIT and ROLLBACK and leaves the outer transaction as it was.
> 3. At teardown, close the session, call `trans.rollback()` on the outer transaction, then close the connection.
> 
> In 2.0 and later, no event handlers are needed to reset the nested transaction.
> Sources: orm/session_transaction.rst:636-713

### B-ed8685

> Answer: Open a connection, begin the outer transaction with `connection.begin()`, and create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN/COMMIT/ROLLBACK and leaves the outer transaction as it was, so rolling it back at teardown reverts everything. Since 2.0 you no longer need event handlers to reset the nested transaction.
> Sources: orm/session_transaction.rst:636-699

### B-7a5dea

> Answer: Open a Connection, start the outer transaction with `connection.begin()`, and create the Session with `Session(bind=connection, join_transaction_mode="create_savepoint")`. The Session then uses SAVEPOINTs for its BEGIN, COMMIT and ROLLBACK and leaves the outer transaction as it was. At teardown, close the session, roll back the outer transaction and close the connection.
> Sources: orm/session_transaction.rst:636-713

## sqlalchemy sa-18

**Question:** I added ?mode=ro to the file URL of my SQLite database, but the option seems to be ignored. What is missing?

**Reference answer:** uri=true has to be in the URL as well, for example sqlite:///file:mydb?mode=ro&uri=true. Without it the name is treated as an ordinary filename and options such as mode have no effect.

**Expected sources:** errors.rst

### B-66941d

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads options like `mode` only when URI filenames are on. Without `uri=true`, SQLAlchemy does not pass the unrecognized arguments on in the URI filename.
> Sources: errors.rst:310-331

### B-f58c90

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI-filename options only when URI filenames are enabled. Without `uri=true`, SQLAlchemy doesn't append query arguments the driver doesn't recognise to the URI filename.
> Sources: errors.rst:310-331

### B-31701f

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads options like `mode` only when URI filenames are enabled, and SQLAlchemy appends unknown query arguments to the URI filename only when `uri=true` is present. Options meant for the `sqlite3` driver itself can go in `connect_args` instead.
> Sources: errors.rst:310-338

### B-03c10a

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI-filename options only when URI filenames are enabled. Without `uri=true`, arguments the driver doesn't recognize are not added to the SQLite URI filename.
> Sources: errors.rst:310-331

### B-c741af

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite only reads URI filename options like `mode` when URI filenames are enabled. Without `uri=true`, SQLAlchemy doesn't add unrecognised arguments to the URI filename.
> Sources: errors.rst:310-331

### B-81f6d3

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads options in the filename only when URI filenames are enabled. Without `uri=true`, query arguments the driver doesn't recognize are ignored and a warning is issued.
> Sources: errors.rst:307-332

### B-43f711

> Answer: You need to add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads options like `mode=ro` only when URI filenames are turned on. SQLAlchemy adds unrecognised query arguments to the SQLite URI filename only when `uri=true` is present.
> Sources: errors.rst:310-331

### B-26935c

> Answer: Add `uri=true` to the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. Without it the database name is treated as an ordinary filename and the query arguments have no effect. Arguments meant for the sqlite3 driver itself can also go through `connect_args`.
> Sources: errors.rst:307-338

### B-aa66e0

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads URI-filename options only when URI filenames are enabled. Without `uri=true`, query arguments the driver doesn't recognize are not added to the SQLite URI filename, and SQLAlchemy warns about them.
> Sources: errors.rst:310-331

### B-d6e5ee

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads options like `mode` only when URI filenames are enabled. Query arguments the driver does not recognise are added to the URI filename only when `uri=true` is given; otherwise they are ignored with a warning.
> Sources: errors.rst:310-331

### B-f5bd90

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads these options only when URI filenames are enabled. Without `uri=true`, query arguments the driver doesn't recognise are not added to the SQLite URI filename.
> Sources: errors.rst:310-331

### B-3c163e

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads options such as `mode` only when URI filenames are enabled. Without `uri=true`, SQLAlchemy doesn't add arguments the driver doesn't recognize to the SQLite URI filename.
> Sources: errors.rst:310-331

### B-582515

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. SQLite only reads URI filename options when URI filenames are enabled, and SQLAlchemy only appends query arguments the driver doesn't recognize to the URI filename when `uri=true` is set.
> Sources: errors.rst:310-331

### B-6af3fe

> Answer: Add `uri=true` to the URL, e.g. `sqlite:///file:mydb?mode=ro&uri=true`. Without it, the database name is treated as an ordinary filename and the other arguments have no effect. Options meant for the sqlite3 driver itself can also be passed through `connect_args`.
> Sources: errors.rst:310-338

### B-794669

> Answer: You also need `uri=true` in the URL, for example `sqlite:///file:mydb?mode=ro&uri=true`. SQLite reads such options only when URI filenames are enabled. Without `uri=true`, arguments that the driver does not recognize are not added to the SQLite filename.
> Sources: errors.rst:310-331

## sqlalchemy sa-19

**Question:** We run several asyncio event loops in separate threads. Can they all share a single AsyncEngine?

**Reference answer:** Not with the default pool. To share it anyway, create it with poolclass=NullPool, so that no connection is used more than once.

**Expected sources:** orm/extensions/asyncio.rst

### B-099a37

> Answer: Not with the default pool. Call `AsyncEngine.dispose()` before reusing an engine on another loop, or you may get "attached to a different loop" errors. If the engine really must be shared across loops, configure it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-2a780e

> Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If an engine moves to another loop, call `AsyncEngine.dispose()` before reusing it, or you may get a `RuntimeError` saying a "Future [is] attached to a different loop". If it really must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-8c2788

> Answer: Not with the default pool: an AsyncEngine should not be shared between event loops. If an engine moves from one loop to another, call `AsyncEngine.dispose()` before using it on the new loop; otherwise you may get "Future attached to a different loop" errors. If one engine really must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-511e81

> Answer: Not with the default pool: an AsyncEngine shouldn't be shared between event loops. If you move an engine to another loop, call `AsyncEngine.dispose()` before using it there; otherwise you may get "Task … got Future attached to a different loop". If the engine really must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-d6e074

> Answer: Not with the default pool. Don't share one AsyncEngine across different event loops. If you move an engine to another loop, call `AsyncEngine.dispose()` before using it there; otherwise you may get a "Future attached to a different loop" RuntimeError. If it really must be shared, turn pooling off with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-85f7b8

> Answer: Not with the default pool: do not share one AsyncEngine between event loops. If you hand an engine from one loop to another, call `AsyncEngine.dispose()` before using it on the new loop; otherwise you can get "Task … got Future attached to a different loop". If one engine really must be shared across loops, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-cc0bcc

> Answer: Not with the default pool. An AsyncEngine should not be shared across event loops. If you move it to another loop, call `AsyncEngine.dispose()` before reusing it; otherwise you may get a "got Future attached to a different loop" RuntimeError. If the engine must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-3015df

> Answer: Not with the default pool. If an AsyncEngine moves to another event loop, call `AsyncEngine.dispose()` before using it there. Otherwise you may get a RuntimeError ("…attached to a different loop"). If one engine really must be shared between loops, turn off pooling with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-0ee1e7

> Answer: Not with the default pool. An AsyncEngine should not be shared across event loops. If you move an engine to a new loop, call `AsyncEngine.dispose()` before using it there, or you may get a `RuntimeError` ("...attached to a different loop"). If one engine really must be shared between loops, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-997

### B-36774b

> Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If you move an engine to another loop, call `AsyncEngine.dispose()` before reusing it, or you may get `RuntimeError ... attached to a different loop`. If one engine really must be shared, set `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-57802e

> Answer: Not with the default pool. To share one engine across event loops, configure it with `poolclass=NullPool`. If an engine moves from one loop to another, call `AsyncEngine.dispose()` before reusing it. Otherwise you may get "Task got Future attached to a different loop".
> Sources: orm/extensions/asyncio.rst:973-999

### B-a03f4f

> Answer: Not with the default pool. If an engine moves to another event loop, call `AsyncEngine.dispose()` before reusing it; otherwise you may get a "Future attached to a different loop" RuntimeError. If one engine really must be shared across loops, configure it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-7a15dc

> Answer: Not with the default pool: one AsyncEngine should not be shared across event loops. If an engine moves to another loop, call `AsyncEngine.dispose()` before using it there, or you may get "attached to a different loop" errors. If it really must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-564d96

> Answer: Not with the default pool. Don't share one AsyncEngine across event loops. If an engine moves to another loop, call `AsyncEngine.dispose()` before using it there; otherwise you can get "attached to a different loop" errors. If the engine really must be shared, create it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

### B-e237dd

> Answer: Not with the default pool. Call `AsyncEngine.dispose()` before reusing an engine on a different loop, otherwise you can get "Future attached to a different loop" errors. If one engine really must be shared across loops, configure it with `poolclass=NullPool`.
> Sources: orm/extensions/asyncio.rst:973-999

## sqlalchemy sa-20

**Question:** If I update rows with session.execute(update(User).where(...)) instead of changing loaded objects, is my version_id_col still checked, and do my before_update listeners run?

**Reference answer:** Neither happens. The version counter is only checked when the Session flushes individual objects, and mapper events such as before_update also run only during a flush.

**Expected sources:** orm/versioning.rst, orm/session_events.rst

### B-ade39a

> Answer: The version counter isn't checked. Versioning works only in the flush process, which compares in-memory rows, and doesn't apply to multirow UPDATE/DELETE statements. ORM-enabled UPDATE/DELETE skips the unit of work, and the documents say to use `SessionEvents.do_orm_execute` to intercept these operations. That suggests (my inference) that before_update listeners don't run.
> Sources: orm/versioning.rst:14-20, orm/queryguide/dml.rst:1013-1049

### B-e09c81

> Answer: No to both. The version counter applies only to the `Session.flush()` process. It doesn't take effect for multirow UPDATE/DELETE statements, because those don't see the contents of the rows they change. Mapper-level `before_update` and related events apply only to the flush, not to ORM-level INSERT/UPDATE/DELETE statements. To intercept those, use `SessionEvents.do_orm_execute`. (The versioning page names `Query.update()`/`Query.delete()`. Applying the same rule to `session.execute(update(...))` is my inference.)
> Sources: orm/versioning.rst:3-20, orm/session_events.rst:340-365

### B-2afd2e

> Answer: The `before_update` listeners do not run. Mapper-level persistence events apply only to the Session flush, not to ORM-enabled UPDATE statements; to intercept those, use `SessionEvents.do_orm_execute`. The version counter is described as updated and checked during the unit-of-work flush, and ORM-enabled UPDATE bypasses the unit of work. From that I infer that `version_id_col` is not checked either, but no document says so directly.
> Sources: orm/session_events.rst:350-363; orm/queryguide/dml.rst:1016-1049; orm/declarative_config.rst:199-217

### B-00cd59

> Answer: Neither applies. Versioning works only during `Session.flush()`, because it compares against the in-memory object, and does not apply to multi-row UPDATE or DELETE statements. Flush events such as `before_update` also don't run for ORM-enabled UPDATE and DELETE statements; to intercept those, use `SessionEvents.do_orm_execute`.
> Sources: orm/versioning.rst:14-20, orm/session_events.rst:359-363, orm/queryguide/dml.rst:1013-1050

### B-94c068

> Answer: Neither. The version counter applies only to the flush of in-memory objects, not to a multi-row UPDATE/DELETE. Mapper events such as `before_update` also fire only during flush, not for ORM-level UPDATE statements. To intercept those, use `SessionEvents.do_orm_execute`.
> Sources: orm/versioning.rst:12-20, orm/session_events.rst:350-363

### B-fbd1a1

> Answer: No to both.
> - **Version check:** versioning only applies during `Session.flush()`. It does not apply to multi-row UPDATE/DELETE statements, which have no access to the in-memory row contents.
> - **Listeners:** mapper events such as `before_update` also run only during the flush, not for ORM-level UPDATE/DELETE. To intercept those statements, use `SessionEvents.do_orm_execute`.
> Sources: orm/versioning.rst:12-20, orm/session_events.rst:350-363

### B-c74951

> Answer: The version counter is not checked. Versioning relies on the in-memory copy of each object and only applies during `Session.flush()`, not to multi-row UPDATE statements. ORM-enabled UPDATEs skip the unit of work, and to intercept them the docs say to use `SessionEvents.do_orm_execute`. My inference: the per-object `before_update` mapper events don't run either, but the docs don't say this outright.
> Sources: orm/versioning.rst:14-20, orm/queryguide/dml.rst:1013-1017, orm/queryguide/dml.rst:1048-1049

### B-c93498

> Answer: The `before_update` listeners do not run. Mapper flush events apply only to the Session flush, not to ORM-enabled UPDATE/DELETE; to intercept those, use `SessionEvents.do_orm_execute`. These statements skip the unit of work. The version counter is described as updated and checked within the unit of work flush. From that, I infer `version_id_col` is not checked, but no document says so directly.
> Sources: orm/session_events.rst:350-363; orm/queryguide/dml.rst:1013-1049; orm/declarative_config.rst:199-203

### B-4dfb06

> Answer: Neither.
> - **Versioning:** the version counter applies only to the flush process; a multi-row UPDATE/DELETE doesn't use it.
> - **Events:** mapper flush events such as `before_update` don't fire for ORM-enabled UPDATE/DELETE. Use `SessionEvents.do_orm_execute` to intercept those.
> 
> Sources: orm/versioning.rst:3-20, orm/session_events.rst:350-363, orm/queryguide/dml.rst:1048-1049

### B-29743b

> Answer: Neither.
> - **Version check:** versioning only applies to the `Session.flush()` process. It does not take effect for multi-row UPDATE/DELETE statements, which have no access to the in-memory rows. ORM-enabled UPDATE bypasses the unit of work.
> - **Listeners:** mapper-level events such as `before_update` apply only to the flush, not to ORM-level UPDATE/DELETE. To intercept those, use `SessionEvents.do_orm_execute`.
> Sources: orm/versioning.rst:14-20; orm/session_events.rst:350-363; orm/queryguide/dml.rst:1013-1052

### B-8f1c17

> Answer: The documents only partly answer this. ORM-enabled UPDATE and DELETE skip the unit-of-work automation and emit a single statement. To catch these operations with event handlers, the documents say to use `SessionEvents.do_orm_execute`. My inference, not stated in the documents: `before_update` mapper events don't run for these statements. The documents don't say whether `version_id_col` is checked.
> Sources: orm/queryguide/dml.rst:1016-1049

### B-0b14e1

> Answer: The version check doesn't apply. Versioning only works in the `Session.flush()` process and has no effect on a multirow UPDATE or DELETE. ORM-enabled UPDATE and DELETE skip the unit of work; to intercept them, use the `SessionEvents.do_orm_execute` event. The documents don't name `before_update` here. My inference is that it doesn't run, because it is a flush-time mapper event and the unit of work is bypassed.
> Sources: orm/versioning.rst:14-20, orm/queryguide/dml.rst:1013-1049

### B-60c2b5

> Answer: Neither happens. The version counter works only in the flush process and does not apply to multi-row UPDATE or DELETE statements. Mapper events such as before_update also fire only during flush, not for ORM-enabled UPDATE or DELETE. To intercept those statements, use `SessionEvents.do_orm_execute`.
> Sources: orm/versioning.rst:14-20; orm/session_events.rst:350-363; orm/queryguide/dml.rst:1013-1049

### B-8926c0

> Answer: No to both. The version counter only works during `Session.flush()` and is not applied to multi-row UPDATE/DELETE statements. Mapper flush events such as `before_update` also apply only to the flush, not to ORM-level UPDATE/DELETE. To intercept those, use `SessionEvents.do_orm_execute`.
> Sources: orm/versioning.rst:14-20, orm/session_events.rst:350-363, orm/queryguide/dml.rst:1013-1052

### B-784316

> Answer:
> - **Listeners:** No, `before_update` listeners don't run. Mapper-level persistence events apply only to the flush, not to ORM-enabled UPDATE/DELETE. To intercept those statements, use `SessionEvents.do_orm_execute`.
> - **Version check:** The docs never say directly whether `version_id_col` is checked. They do say ORM-enabled UPDATE/DELETE bypass the unit of work, and the versioning feature relies on the unit of work's rowcount checks. So a check is probably not done, but that is my inference.
> 
> Sources: orm/session_events.rst:352-363, orm/queryguide/dml.rst:1013-1049, tutorial/data_update.rst:348-351

## sqlalchemy sa-21

**Question:** After switching from psycopg2 to psycopg, my INET columns come back as ipaddress objects. How do I get plain strings again?

**Reference answer:** Pass native_inet_types=False to create_engine(). The driver's own conversion is then disabled and only strings are returned, as with psycopg2.

**Expected sources:** dialects/postgresql.rst

### B-d1c5b5

> Answer: Pass `native_inet_types=False` to `create_engine`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. This makes psycopg, asyncpg and pg8000 return only strings, as psycopg2 did. The parameter was added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-36011b

> Answer: Pass `native_inet_types=False` to `create_engine` (e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`). psycopg, asyncpg and pg8000 will then return only strings, like psycopg2. This parameter was added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-ce523f

> Answer: Pass `native_inet_types=False` to `create_engine()`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, like psycopg2 does.
> Sources: dialects/postgresql.rst:369-391

### B-49fd92

> Answer: Pass `native_inet_types=False` to `create_engine` (e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`). psycopg, asyncpg and pg8000 then return only strings, as psycopg2 did.
> Sources: dialects/postgresql.rst:369-391

### B-57ad8a

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, as psycopg2 did. Setting it to `True` instead raises NotImplementedError on backends that don't fully support conversion (psycopg2, pg8000).
> Sources: dialects/postgresql.rst:369-391

### B-7d14ee

> Answer: Pass `native_inet_types=False` to `create_engine` (e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`). psycopg, asyncpg and pg8000 then return plain strings, as psycopg2 does.
> Sources: dialects/postgresql.rst:369-391

### B-967ecc

> Answer: Pass `native_inet_types=False` to `create_engine`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, as psycopg2 did. The parameter was added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-70985d

> Answer: Pass `native_inet_types=False` to `create_engine` (e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`). The psycopg, asyncpg and pg8000 dialects then return plain strings, as psycopg2 does.
> Sources: dialects/postgresql.rst:369-391

### B-44dd49

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return strings, as psycopg2 did. Requires 2.0.18 or later.
> Sources: dialects/postgresql.rst:369-393

### B-e2015c

> Answer: Pass `native_inet_types=False` to `create_engine()`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return plain strings, like psycopg2 did. Added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-c7c02f

> Answer: Pass `native_inet_types=False` to `create_engine` (e.g. `postgresql+psycopg://...`). psycopg, asyncpg and pg8000 then return plain strings, as psycopg2 did. The parameter was added in 2.0.18.
> Sources: dialects/postgresql.rst:369-393

### B-15194d

> Answer: Pass `native_inet_types=False` to `create_engine` (e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`). psycopg, asyncpg and pg8000 then return plain strings, as psycopg2 did. Setting it to `True` instead raises `NotImplementedError` on backends without full ipaddress support (psycopg2, pg8000).
> Sources: dialects/postgresql.rst:355-391

### B-1bac58

> Answer: Pass `native_inet_types=False` to `create_engine`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The parameter was added in 2.0.18. It then returns only strings, like psycopg2 did.
> Sources: dialects/postgresql.rst:369-393

### B-711008

> Answer: Pass `native_inet_types=False` to `create_engine`, for example `create_engine("postgresql+psycopg://...", native_inet_types=False)`. psycopg, asyncpg and pg8000 then return only strings, as psycopg2 does.
> Sources: dialects/postgresql.rst:369-391

### B-f8b6e6

> Answer: Pass `native_inet_types=False` to `create_engine()`, e.g. `create_engine("postgresql+psycopg://...", native_inet_types=False)`. The psycopg, asyncpg and pg8000 dialects then return plain strings, as psycopg2 did. The parameter was added in 2.0.18.
> Sources: dialects/postgresql.rst:355-393

## sqlalchemy sa-23

**Question:** My relationship has cascade="all, delete" and passive_deletes=True, and the foreign key is ON DELETE CASCADE. When I delete a parent, for which children does the ORM still send its own DELETE?

**Reference answer:** Only for those that are already loaded in the parent's collection. If the collection is not loaded, the ORM emits no DELETE for the children and the database cascade removes their rows.

**Expected sources:** orm/cascades.rst

### B-8bf6ed

> Answer: Only for children that are currently loaded in the `parent.children` collection: the ORM emits a DELETE for each of them. If the collection isn't loaded, the ORM emits no child DELETEs and, because of `passive_deletes`, no SELECT either. It then deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
> Sources: orm/cascades.rst:439-461

### B-d568b0

> Answer: Only for the children currently loaded in `parent.children`. If the collection isn't loaded, the ORM sends no DELETE for children and doesn't SELECT them, because `passive_deletes=True` is set; the database's ON DELETE CASCADE removes them. The ORM then deletes the parent row itself.
> 
> For many-to-many with ON DELETE CASCADE on the association table, the ORM still loads an unloaded `Parent.children` collection. It deletes the association rows and then sends DELETEs for each Child loaded that way.
> Sources: orm/cascades.rst:414-455; orm/cascades.rst:544-623

### B-785a41

> Answer: Only for children that are already loaded in the `parent.children` collection: the ORM sends one DELETE per loaded child. If the collection isn't loaded, the ORM sends no DELETE for children and no SELECT either. It deletes the parent row, and the database's ON DELETE CASCADE removes the child rows.
> Sources: orm/cascades.rst:436-455

### B-7ff06b

> Answer: The ORM sends its own DELETE only for children that are currently loaded in the `parent.children` collection. If the collection is not loaded, the ORM sends no DELETE and no SELECT for those children, because `passive_deletes=True` is set. It deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
> Sources: orm/cascades.rst:439-462

### B-76bed8

> Answer: In a one-to-many setup, the ORM sends its own DELETE only for the children **currently loaded** in `parent.children`, one DELETE per child. If the collection isn't loaded, it sends no DELETE and no SELECT for them, then deletes the parent and lets ON DELETE CASCADE remove the child rows. (In the many-to-many variant, the ORM loads `Parent.children` and sends DELETEs for each loaded Child.)
> Sources: orm/cascades.rst:414-455, 604-620

### B-e227d7

> Answer: Only for children that are already loaded in the Session (the currently loaded items in `parent.children`). If the collection isn't loaded, the ORM sends no DELETE or SELECT for it. It deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
> Sources: orm/cascades.rst:436-455, orm/cascades.rst:521-527

### B-7f9399

> Answer: Only for children already loaded in the Session. With one-to-many, if `parent.children` is loaded, a DELETE is sent for each loaded child. If it is unloaded, no child DELETE and no SELECT is sent; the database's ON DELETE CASCADE removes those rows. In the many-to-many setup (`passive_deletes=True` on the other side), the ORM first SELECTs an unloaded `Parent.children` collection. It then deletes the association rows and sends a DELETE for each child it loaded.
> Sources: orm/cascades.rst:436-455, orm/cascades.rst:521-529, orm/cascades.rst:604-620

### B-580810

> Answer: Only for children that are already loaded in `parent.children`. At flush time the ORM sends a DELETE for each of them. If the collection is not loaded, the ORM sends no DELETE for children and does not SELECT them either, because of passive_deletes; the database's ON DELETE CASCADE removes those rows.
> Sources: orm/cascades.rst:437-455

### B-14fe17

> Answer: Only for the children that are **currently loaded** in `parent.children`. The ORM sends a DELETE for each of those. If the collection isn't loaded, it sends no DELETE for children (and no SELECT, because of `passive_deletes`). It then deletes the parent row, and the database's ON DELETE CASCADE removes the rest.
> Sources: orm/cascades.rst:439-460

### B-be1cea

> Answer: Only for the children already loaded in the `parent.children` collection; each gets its own DELETE. If the collection is not loaded, the ORM sends no DELETE and no SELECT for the children (`passive_deletes=True` prevents the SELECT). It then deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
> Sources: orm/cascades.rst:440-460

### B-68100f

> Answer: Only for children that are already loaded in the `parent.children` collection. Each of them gets its own DELETE. If the collection is not loaded, the ORM sends no DELETE for children and does not load them. It deletes the parent row and the database's ON DELETE CASCADE removes the child rows.
> Sources: orm/cascades.rst:428-455

### B-dd05a1

> Answer: Only for children that are already loaded in the `parent.children` collection. The ORM emits a DELETE for each of them. If the collection isn't loaded, the ORM emits no DELETE and no SELECT, and the database's ON DELETE CASCADE removes those rows.
> Sources: orm/cascades.rst:436-457

### B-6ce34d

> Answer: Only for child objects already loaded in the Session. With `passive_deletes`, the ORM sends DELETE for rows already present in the Session and leaves unloaded collections to the database's ON DELETE CASCADE, without loading them first. The many-to-many example differs: there the parent's collection is loaded with a SELECT if it isn't already, and each of those children is deleted. Setting `passive_deletes="all"` turns off the ORM's setting of foreign keys to NULL on children.
> Sources: orm/cascades.rst:473-542, orm/cascades.rst:604-623

### B-4e58e0

> Answer: The ORM only sends DELETE for child rows that are already loaded in the Session. It leaves unloaded collections to the database's ON DELETE CASCADE and doesn't SELECT them. For many-to-many, the docs say the ORM still loads `Parent.children`, deletes the association rows, and then sends DELETE for each child it loaded.
> Sources: orm/cascades.rst:521-529, orm/cascades.rst:604-623

### B-f0f029

> Answer: Only for children already loaded in the `parent.children` collection. Each loaded child gets a DELETE from the ORM. If the collection isn't loaded, the ORM sends no DELETE and doesn't SELECT the children either (because of `passive_deletes`). It then deletes the parent row, and the database's ON DELETE CASCADE removes the remaining child rows.
> Sources: orm/cascades.rst:436-457

## sqlalchemy sa-24

**Question:** Which options of Identity() can I actually use on SQL Server?

**Reference answer:** Only start and increment; all other parameters are ignored on SQL Server.

**Expected sources:** core/defaults.rst

### B-d9bf5b

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity parameters.
> Sources: core/defaults.rst:784-793

### B-f0777a

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
> Sources: core/defaults.rst:784-793

### B-47cdd5

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
> Sources: core/defaults.rst:784-795

### B-34c591

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
> Sources: core/defaults.rst:784-804

### B-7b45e1

> Answer: Only `start` and `increment`. SQL Server uses a custom syntax that ignores all other Identity options.
> Sources: core/defaults.rst:784-804

### B-f18bbe

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
> Sources: core/defaults.rst:784-797

### B-2147b9

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
> Sources: core/defaults.rst:784-793

### B-67c77b

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other option.
> Sources: core/defaults.rst:784-793

### B-723944

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
> Sources: core/defaults.rst:784-793

### B-43c016

> Answer: Only `start` and `increment`. MSSQL uses a custom syntax and ignores all other Identity options.
> Sources: core/defaults.rst:784-797

### B-b1f100

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
> Sources: core/defaults.rst:784-794

### B-7fda44

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores every other Identity option.
> Sources: core/defaults.rst:784-797

### B-71714e

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other Identity options.
> Sources: core/defaults.rst:784-793

### B-69f76c

> Answer: Only `start` and `increment`. SQL Server uses its own syntax and ignores all other options.
> Sources: core/defaults.rst:784-804

### B-66e5f3

> Answer: Only `start` and `increment`. SQL Server uses its own syntax, and all other Identity options are ignored.
> Sources: core/defaults.rst:784-793

## sqlalchemy sa-25

**Question:** Does selectinload work for models that have a composite primary key?

**Reference answer:** Yes, except on databases that do not support tuples with IN, where the query fails with a database error. That currently means SQL Server (and very old SQLite versions).

**Expected sources:** orm/queryguide/relationships.rst

### B-bae7cd

> Answer: Yes, but only where the database supports the "tuple IN" form, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server does not support it, and very old SQLite versions lack it too, so selectinload cannot be used there with composite primary keys. All other included backends support it.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:834-839, orm/queryguide/relationships.rst:973-980

### B-499b13

> Answer: Yes, but only on databases that support the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so an unsupported database simply returns an error.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:835-846

### B-e3d8cb

> Answer: Yes, but only on backends that support tuple IN, such as `WHERE (a, b) IN ((?, ?), ...)`. SQL Server does not support it, and SQLite needs version 3.15 or later. SQLAlchemy does not check this in advance; on a backend without support the database returns an error right away.
> Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:836-846, orm/queryguide/relationships.rst:973-980

### B-281698

> Answer: Yes, but only on backends that support tuple IN, i.e. `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check ahead of time; on a backend without support the database returns an error right away.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:835-846, orm/queryguide/relationships.rst:973-980

### B-d9a68a

> Answer: Yes, but it needs "tuple IN" (`WHERE (a, b) IN ((?, ?), ...)`). SQL Server doesn't support this, and SQLite needs version 3.15 or newer. SQLAlchemy doesn't check support in advance, so an unsupported database returns an error right away. All other included backends support it.
> Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:835-846, orm/queryguide/relationships.rst:972-979

### B-f7bf3b

> Answer: Yes, but only on databases that support tuple IN, because it uses `WHERE (a, b) IN ((?, ?), ...)`. That form doesn't work on SQL Server and needs SQLite 3.15 or later. SQLAlchemy doesn't check this beforehand; an unsupported database returns an error right away.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:834-846

### B-eb3d6c

> Answer: Yes, but it uses the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support this, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check support in advance, so on an unsupported database the query fails immediately with an error.
> Sources: orm/queryguide/relationships.rst:747-751; orm/queryguide/relationships.rst:835-846

### B-5824fb

> Answer: Yes, but it uses the "tuple IN" form, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server does not support this, and SQLite needs version 3.15 or later. SQLAlchemy does not check this in advance, so an unsupported database returns an error immediately. All other included backends support it.
> Sources: orm/queryguide/relationships.rst:836-846, orm/queryguide/relationships.rst:973-980

### B-9367bd

> Answer: Yes, but it uses the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support that syntax, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance, so on a backend without support the database returns an error.
> Sources: orm/queryguide/relationships.rst:747-751, orm/queryguide/relationships.rst:836-846, orm/queryguide/relationships.rst:973-980

### B-9d476a

> Answer: Yes, but it uses the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support that, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this beforehand; on a backend that can't do it, the database returns an error immediately.
> Sources: orm/queryguide/relationships.rst:747-760, orm/queryguide/relationships.rst:836-843, orm/queryguide/relationships.rst:973-980

### B-4bd11b

> Answer: Yes, on backends that support "tuple IN", written as `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support it, and SQLite needs at least version 3.15. SQLAlchemy doesn't check this ahead of time, so on an unsupported backend the database returns an error immediately.
> Sources: orm/queryguide/relationships.rst:744-751, 836-843, 973-980

### B-64741f

> Answer: Yes, but with composite primary keys it has to use the tuple form of IN, `WHERE (a, b) IN ((?, ?), ...)`. SQL Server does not support that form, and SQLite needs at least version 3.15. SQLAlchemy does not check this in advance: on a backend without support, the database returns an error.
> Sources: orm/queryguide/relationships.rst:747-751, 834-846, 973-980

### B-e60047

> Answer: Yes, but it has to use the tuple form of IN: `WHERE (a, b) IN ((?, ?), ...)`. SQL Server doesn't support this, and SQLite needs version 3.15 or later. SQLAlchemy doesn't check this in advance; an unsupported database returns an error immediately. For composite primary keys on SQL Server, the documents say `subqueryload()` may still be useful.
> Sources: orm/queryguide/relationships.rst:744-751, 832-860, 973-980

### B-7e3700

> Answer: Yes, with limits. With a composite primary key it uses the tuple form `WHERE (a, b) IN ((?, ?), ...)`, which SQL Server doesn't support and SQLite supports only from version 3.15. SQLAlchemy doesn't check this in advance; an unsupported database returns an error right away.
> Sources: orm/queryguide/relationships.rst:744-751, orm/queryguide/relationships.rst:836-848, orm/queryguide/relationships.rst:965-980

### B-a4f79f

> Answer: Yes, but only on databases that support tuple IN (`WHERE (a, b) IN ((?, ?), ...)`). That syntax isn't supported on SQL Server and needs SQLite 3.15 or newer. SQLAlchemy doesn't check this ahead of time; a database without support returns an error right away.
> Sources: orm/queryguide/relationships.rst:836-845, orm/queryguide/relationships.rst:747-751

## sqlalchemy sa-08

**Question:** My JSON column is wrapped with MutableDict.as_mutable(). Will the ORM also notice when I change a value inside a nested dictionary?

**Reference:** not in the documents.

### B-b7bd93

> Answer: Partly documented. The docs say that without the mutable extension, in-place changes are not detected. They recommend `MutableDict.as_mutable()` so that changes like `obj.json_value["key"] = ...` are tracked. They say nothing either way about changes inside nested dictionaries.
> Sources: core/custom_types.rst:307-335, orm/extensions/mutable.rst:8-32

## go-docs go-01

**Question:** Can I write a conditional expression like cond ? a : b in Go, and what should I use instead?

**Reference answer:** No ?: operator; use an if/else statement assigning the variable.

**Expected sources:** doc/faq.md

### B-2d704c

> Answer: No. Go has no ternary (`?:`) operator. Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
> Sources: doc/faq.md:1524-1540

### B-589030

> Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because it was used too often to build impenetrably complex expressions. The if-else form is longer but clearer, and a language needs only one conditional control flow construct.
> Sources: doc/faq.md:1524-1540

### B-b6fca0

> Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because it was often used to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
> Sources: doc/faq.md:1524-1540

### B-aeb506

> Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says `?:` was left out because it was often used to write very hard-to-read expressions. The longer `if-else` form is clearer, and a language needs only one conditional control flow construct.
> Sources: doc/faq.md:1524-1540

### B-a0f0c0

> Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions, and the `if-else` form, though longer, is clearer.
> Sources: doc/faq.md:1524-1540

### B-8c4027

> Answer: No. Go has no ternary (`?:`) operator. Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
> Sources: doc/faq.md:1524-1540

### B-a91c8a

> Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer.
> Sources: doc/faq.md:1524-1540

### B-ce00f1

> Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer.
> Sources: doc/faq.md:1524-1540

### B-0c8ec2

> Answer: No. Go has no ternary (`?:`) operator. Write an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left it out because they had seen it used too often to build hard-to-read expressions, and a language needs only one conditional control flow construct.
> Sources: doc/faq.md:1524-1540

### B-9c2985

> Answer: No. Go has no ternary `?:` operator. Write an `if expr { n = trueVal } else { n = falseVal }` statement instead. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions, and the if-else form is clearer even though it is longer.
> Sources: doc/faq.md:1524-1540

## go-docs go-02

**Question:** What is the guideline for sharing data between goroutines?

**Reference answer:** Do not communicate by sharing memory; share memory by communicating (use channels).

**Expected sources:** doc/effective_go.html, doc/faq.md

### B-07dfab

> Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
> Sources: doc/effective_go.html:1557; doc/faq.md:1306

### B-297a30

> Answer: "Do not communicate by sharing memory; instead, share memory by communicating." One way to do this is to arrange the program so that only one goroutine at a time is responsible for a given piece of data, and to coordinate through goroutines and channels. Effective Go adds that the approach can be taken too far. For example, a reference count may be best done with a mutex around an integer variable. As a high-level approach, though, using channels to control access makes clear, correct programs easier to write.
> Sources: doc/faq.md:1297-1310; doc/effective_go.html:1557-1559

### B-9e8f51

> Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Use goroutines and channels so that only one goroutine at a time is responsible for a piece of data. Effective Go adds that this can be taken too far: a reference count, for example, may be best done with a mutex around an integer variable.
> Sources: doc/faq.md:1297-1310; doc/effective_go.html:1557-1559

### B-98e15b

> Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any given time. Data races then cannot occur, by design.
> Sources: doc/effective_go.html:1555-1557; doc/faq.md:1306

### B-2065b0

> Answer: "Do not communicate by sharing memory; instead, share memory by communicating." For example, structure the program so that only one goroutine at a time is responsible for a given piece of data, and use channels to control access. Effective Go adds that this can be taken too far: a reference count may be best done with a mutex around an integer variable.
> Sources: doc/faq.md:1297-1306; doc/effective_go.html:1557-1559

### B-228a96

> Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Shared values are passed around on channels, so only one goroutine has access to a value at any given time, and data races cannot occur by design. The approach can be taken too far: a reference count, for example, may be best done with a mutex around an integer variable. The FAQ notes that large concurrent programs are likely to use both channels and mutexes.
> Sources: doc/effective_go.html:1549-1559; doc/faq.md:1297-1312

### B-7cc05e

> Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
> Sources: doc/effective_go.html:1557; doc/faq.md:1306

### B-98dc08

> Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
> Sources: doc/effective_go.html:1557; doc/faq.md:1306

### B-19cd92

> Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." The FAQ points to the Share Memory By Communicating code walk and its article for a detailed discussion.
> Sources: doc/faq.md:1306-1310; doc/effective_go.html:1557

### B-624a8a

> Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." For example, structure the program so that only one goroutine at a time is responsible for a given piece of data, and use goroutines and channels to coordinate. Effective Go adds that this can be taken too far: a reference count may be better done with a mutex around an integer. As a general approach, though, using channels to control access makes clear, correct programs easier to write.
> Sources: doc/faq.md:1297-1312; doc/effective_go.html:1557-1559

## go-docs go-14

**Question:** Does a beta pre-release version of a module promise backward compatibility?

**Reference answer:** No: pre-release versions carry no stability guarantees.

**Expected sources:** doc/modules/version-numbers.md

### B-725f8b

> Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a pre-release milestone like alpha or beta and carries no stability guarantees. The module reference adds that versions with a pre-release suffix are unstable and not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
> Sources: doc/modules/version-numbers.md:73-77; ref/mod.md:130-133

### B-b0434e

> Answer: No. A pre-release such as `vx.x.x-beta.2` marks a milestone like alpha or beta and carries no stability guarantees. Versions with a pre-release suffix count as unstable and are not subject to compatibility requirements: for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
> Sources: doc/modules/version-numbers.md:70-78; ref/mod.md:130-133

### B-dbfa08

> Answer: No. A pre-release version such as `vx.x.x-beta.2` signals an alpha or beta milestone and carries no stability guarantees. Versions with a pre-release suffix count as unstable and are not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
> Sources: doc/modules/version-numbers.md:70-78; doc/modules/version-numbers.md:146-149; ref/mod.md:130-133

### B-8fc14e

> Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a pre-release milestone and carries no stability guarantees. Versions with a pre-release suffix are unstable and not subject to compatibility requirements, so `v1.5.0-beta` may not be compatible with `v1.5.0`.
> Sources: doc/modules/version-numbers.md:70-79, doc/modules/version-numbers.md:146-149; ref/mod.md:130-133

### B-616120

> Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix are unstable and have no compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
> Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

### B-87c0ed

> Answer: No. A version with a pre-release suffix (for example `v1.5.0-beta`) is unstable and is not subject to compatibility requirements, so it may not be compatible with `v1.5.0`. Only a stable major release guarantees backward compatibility.
> Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:70-75

### B-bd1a3b

> Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like alpha or beta and carries no stability guarantees. Pre-release versions count as unstable, so they are not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
> Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

### B-3d0153

> Answer: No. A pre-release such as `vx.x.x-beta.2` carries no stability guarantees, and unstable versions are not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
> Sources: doc/modules/version-numbers.md:73-79; doc/modules/release-workflow.md:99-104; ref/mod.md:130-133

### B-157c1f

> Answer: No. A version with a pre-release suffix (or major version 0) counts as unstable and has no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
> Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:28-33, 73-75

### B-7ac63b

> Answer: No. A version with a pre-release suffix (such as `-beta`) is unstable and has no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
> Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:73-75

## go-docs go-15

**Question:** Which directive keywords may appear in a go.mod file?

**Reference answer:** module, go, require, replace, exclude, retract (plus toolchain, godebug and others in newer versions).

**Expected sources:** ref/mod.md

### B-bb53b5

> Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`. ref/mod.md also documents a separate `toolchain` directive.
> Sources: ref/mod.md:397-401, 629-650

### B-b955e1

> Answer: The go.mod lexical rules list these keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also has a section on a `toolchain` directive.
> Sources: ref/mod.md:397-398, 627-650

### B-e28c2e

> Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`.
> Sources: ref/mod.md:397-398

### B-c10b81

> Answer: The lexical-elements section of the Go Modules Reference lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same documentation also describes `toolchain`, `godebug` and `ignore` directives for go.mod, so that keyword list is not complete.
> Sources: ref/mod.md:383-416; ref/mod.md:654-677, 756-782; doc/modules/gomod-ref.md:221-227, 673-677

### B-a0cabb

> Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same lexical section lists only these, but the go.mod reference also documents a `toolchain` directive (see go-10).
> Sources: ref/mod.md:397-401; ref/mod.md:627-637

### B-580ae0

> Answer: The lexical-elements section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a separate `toolchain` directive, so that list is not complete.
> Sources: ref/mod.md:395-401, ref/mod.md:627-637

### B-347e33

> Answer: The lexical-elements section of the Modules Reference lists these allowed keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference separately documents a `toolchain` directive in go.mod.
> Sources: ref/mod.md:397-401; ref/mod.md:629-650

### B-dd6711

> Answer: The "Lexical elements" section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. Other parts of the same reference also describe more directives. The go.mod grammar includes `tool` and `ignore`, and there are separate sections for the `toolchain` and `godebug` directives.
> Sources: ref/mod.md:397-401, 471-485, 629-634, 654-677

### B-034886

> Answer: The allowed keywords listed are `module`, `go`, `require`, `replace`, `exclude` and `retract`.
> Sources: ref/mod.md:397-398, ref/mod.md:339-353

### B-011aa2

> Answer: The lexical section of the reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a separate `toolchain` directive for go.mod.
> Sources: ref/mod.md:397-398; ref/mod.md:627-637

## go-docs go-16

**Question:** What does the go command do when the first module proxy has no module for a package?

**Reference answer:** It tries the next GOPROXY entry; if none are left it reports an error.

**Expected sources:** ref/mod.md

### B-a00856

> Answer: It moves on to the next entry in the `GOPROXY` list, depending on the separator. The go command contacts each proxy in turn until it gets a successful response or a terminal error. A 404 (Not Found) or 410 (Gone) means the module is not on that server. After a URL followed by a comma, it falls back to later sources only on 404 or 410. After a URL followed by a pipe (`|`), it falls back on any error, including timeouts. The list may also include `direct` or `off`.
> Sources: ref/mod.md:2895-2906; ref/mod.md:4464-4475

### B-d5b915

> Answer: It moves on to the next entry in the `GOPROXY` list. A proxy shows a module is unavailable by answering 404 (Not Found) or 410 (Gone). If no entries are left, the go command reports an error. If modules are found but none contains the package, it also reports an error. The default list is `https://proxy.golang.org,direct`, so it falls back to a direct connection.
> Sources: ref/mod.md:303-311, 4467-4473, 3755-3760

### B-e36b14

> Answer: If no modules are found at the first `GOPROXY` entry, the go command tries the next entry in the `GOPROXY` list. If no entries are left, it reports an error. If modules are found but none of them contains the package, it reports an error. If several modules contain the package, it uses the one with the longest path.
> Sources: ref/mod.md:303-316

### B-129154

> Answer: It depends on the separator after that proxy in `GOPROXY`. After a comma, the go command moves to the next source only if the proxy returns 404 (Not Found) or 410 (Gone). After a pipe (`|`), it moves on after any error, including timeouts. Any other error status after a comma stops the fallback. The default is `https://proxy.golang.org,direct`, so after the public proxy the command downloads straight from the module's repository.
> Sources: ref/mod.md:2895-2906, ref/mod.md:3713-3740; doc/modules/managing-dependencies.md:560-568

### B-5ca7e3

> Answer: If no modules are found at a `GOPROXY` entry, the go command tries the next entry in the list, and reports an error when no entries are left. If modules are found but none contain the package, it reports an error. If several modules contain the package, it uses the one with the longest path.
> Sources: ref/mod.md:303-312

### B-b9fbff

> Answer: It depends on the separator after that proxy's URL in `GOPROXY`. After a comma, the go command tries the next proxy only if it gets a 404 (Not Found) or 410 (Gone) response, and treats other errors as terminal. After a pipe, it moves to the next source after any error, including timeouts. The default `GOPROXY` is `https://proxy.golang.org,direct`.
> Sources: ref/mod.md:4467-4481; doc/go1.15.md:102-111; doc/modules/managing-dependencies.md:574-589

### B-721856

> Answer: The go command contacts each proxy in the `GOPROXY` list in order. A proxy signals that it does not have the module with a 404 (Not Found) or 410 (Gone) response. If the proxy URL is followed by a comma, the go command moves on to the next URL after a 404 or 410; any other error is terminal. If it is followed by a pipe (`|`), the go command moves on after any error.
> Sources: ref/mod.md:4467-4480

### B-cfc0c6

> Answer: If no module is found at a `GOPROXY` entry, the go command tries the next entry in the list. A proxy signals that it doesn't have a module with a 404 (Not Found) or 410 (Gone) response. The go command keeps going down the list until it gets a successful response or a terminal error. If no entries are left, it reports an error. If modules are found but none of them contains the package, it reports an error.
> Sources: ref/mod.md:303-311, 323-328; ref/mod.md:4470-4473

### B-16724f

> Answer: It tries the next entry in the `GOPROXY` list, and if no entries are left it reports an error. The separator decides when it falls back:
> - **Comma after a URL:** it falls back only after a 404 or 410 response; any other error is terminal.
> - **Pipe after a URL:** it falls back after any error, including timeouts.
> 
> With the default `https://proxy.golang.org,direct`, it falls back to a direct connection when the mirror does not have the module.
> Sources: ref/mod.md:310-316; ref/mod.md:4467-4506

### B-bedd0b

> Answer: For each `GOPROXY` entry, the go command asks for the latest version of every module path that could provide the package. If no modules are found, it tries the next entry in the list, and if no entries are left it reports an error. If modules are found but none contains the package, it reports an error. How it falls back depends on the separator:
> - **Comma:** it falls back to later sources only after a 404 or 410 response.
> - **Pipe (`|`):** it falls back after any error, including timeouts.
> The default is `https://proxy.golang.org,direct`.
> Sources: ref/mod.md:300-312; ref/mod.md:2895-2906; ref/mod.md:3755-3760

## go-docs go-18

**Question:** Which command creates the go.mod file in the getting started tutorial?

**Reference answer:** go mod init example/hello.

**Expected sources:** doc/tutorial/getting-started.html

### B-9ce68f

> Answer: `go mod init` with the module path, for example `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
> Sources: doc/tutorial/getting-started.html:50-59

### B-582c06

> Answer: `go mod init` with the module path. The tutorial runs `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
> Sources: doc/tutorial/getting-started.html:48-59

### B-cf2104

> Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello". The argument is the module path; the tutorial uses `example/hello`.
> Sources: doc/tutorial/getting-started.html:48-59

### B-fa1f91

> Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
> Sources: doc/tutorial/getting-started.html:50-60

### B-224a0c

> Answer: `go mod init` followed by the module path, for example `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
> Sources: doc/tutorial/getting-started.html:48-59

### B-7fdbde

> Answer: `go mod init` with the module name, for example `go mod init example/hello`. The output is "go: creating new go.mod: module example/hello".
> Sources: doc/tutorial/getting-started.html:50-59

### B-f55916

> Answer: `go mod init` with the module path, for example `go mod init example/hello`, which prints `go: creating new go.mod: module example/hello`.
> Sources: doc/tutorial/getting-started.html:48-59

### B-626bed

> Answer: `go mod init`, given the module path, e.g. `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
> Sources: doc/tutorial/getting-started.html:48-59

### B-326fac

> Answer: `go mod init <module path>`, for example `go mod init example/hello`.
> Sources: doc/tutorial/getting-started.html:50-59

### B-c277a3

> Answer: `go mod init`, given the module path. The tutorial runs `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
> Sources: doc/tutorial/getting-started.html:48-59

## go-docs go-19

**Question:** How do I run a fuzz test from the command line?

**Reference answer:** go test -fuzz=FuzzTestName.

**Expected sources:** doc/security/fuzz/index.md

### B-c6e585

> Answer: Run `go test -fuzz={FuzzTestName}`; the tutorial uses `go test -fuzz=Fuzz`. The default settings suit most uses. By default fuzzing runs until it finds a failing input or you cancel it (e.g. Ctrl^C). More flags are documented in the cmd/go docs.
> Sources: doc/security/fuzz/index.md:95-100, 179-188; doc/tutorial/fuzz.md:304-306

### B-ad93d0

> Answer: Run `go test -fuzz={FuzzTestName}` (the tutorial uses `-fuzz=Fuzz`). By default fuzzing runs until it finds a failing input or you cancel it (e.g. Ctrl^C). `go test` also has the `-fuzztime` and `-fuzzminimizetime` options.
> Sources: doc/security/fuzz/index.md:95-100; doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-306; doc/go1.18.md:366-381

### B-6195b2

> Answer: Use `go test -fuzz={FuzzTestName}`; the tutorial uses `go test -fuzz=Fuzz`. Without `-fuzztime` it runs until a failing input is found, otherwise forever, and you can stop it with Ctrl-C. To limit the run, add something like `-fuzztime 30s`.
> Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-310, 677-680, 695-699

### B-37ecb3

> Answer: Run `go test` with the `-fuzz` flag set to the fuzz target, for example `go test -fuzz=Fuzz`. You can limit fuzzing time with `-fuzztime`, such as `-fuzztime 10s`. If an input fails, it is written to the seed corpus under testdata/fuzz/<FuzzName>. Plain `go test` (without `-fuzz`) runs that file next time.
> Sources: doc/tutorial/fuzz.md:304-343

### B-d55441

> Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz=Fuzz` in the tutorial. The default settings work for most fuzzing.
> Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-306

### B-a492fc

> Answer: Run `go test` with the `-fuzz` flag, as in `go test -fuzz={FuzzTestName}`. The tutorial sets it to `Fuzz`. The default go command settings work for most fuzzing use cases.
> Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-306

### B-9d6361

> Answer: Run `go test -fuzz={FuzzTestName}`; the tutorial uses `go test -fuzz=Fuzz`. By default fuzzing keeps running until it finds a failing input or you cancel it (for example with Ctrl^C). The go command offers more settings, documented in the cmd/go docs.
> Sources: doc/security/fuzz/index.md:95-102; doc/security/fuzz/index.md:179-191; doc/tutorial/fuzz.md:304-319

### B-b105d8

> Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz=Fuzz` in the tutorial. The default settings work for most cases.
> Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-306

### B-47673f

> Answer: Run `go test -fuzz={FuzzTestName}`, for example `-fuzz=Fuzz` in the tutorial. By default it keeps running until a failing input is found or you cancel it (Ctrl^C). `-fuzztime`, for example `-fuzztime 10s`, limits how long fuzzing runs.
> Sources: doc/security/fuzz/index.md:95-100; doc/security/fuzz/index.md:179-186; doc/tutorial/fuzz.md:304-319

### B-5dd6cf

> Answer: Run `go test -fuzz={FuzzTestName}` (in the tutorial, `go test -fuzz=Fuzz`). The default settings work for most cases. Other options are `-fuzztime` and `-fuzzminimizetime` (see `go help testflag`), and `go clean -fuzzcache` clears the fuzz cache.
> Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:308-310; doc/go1.18.md:368-381

## go-docs go-11

**Question:** Is profile-guided optimization on by default, and where does the go command look for the profile?

**Reference answer:** Since Go 1.21 -pgo=auto uses default.pgo in the main package directory; before 1.21 PGO had to be enabled explicitly.

**Expected sources:** doc/pgo.md

### B-d9f1a6

> Answer: Yes, since Go 1.21, where the `-pgo` build flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if present. `-pgo=off` turns PGO off. In Go 1.20, PGO was a preview and `-pgo=auto` had to be given explicitly.
> Sources: doc/go1.21.md:180-187, 260-268; doc/go1.20.md:152-162

### B-c7eecf

> Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and, if it is there, uses it to enable PGO. In Go 1.20, PGO was a preview, `auto` had to be requested explicitly, and only a single main package could be given.
> Sources: doc/go1.21.md:178-187; doc/go1.21.md:260-268; doc/go1.20.md:151-161

### B-c97c5c

> Answer: Yes, since Go 1.21. PGO is on by default for binaries that have a `default.pgo` profile in the main package's directory. PGO was a preview in Go 1.20. Most programs improve by about 2–7%.
> Sources: doc/go1.21.md:260-268

### B-b6a967

> Answer: Yes, since Go 1.21: the `-pgo` build flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if present. In Go 1.20 PGO was a preview that had to be requested with the `-pgo` flag.
> Sources: doc/go1.21.md:178-187; doc/go1.21.md:260-268; doc/go1.20.md:151-161

### B-71130b

> Answer: Yes, since Go 1.21. `-pgo` now defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it for profile-guided optimization. PGO was a preview in Go 1.20. Most programs gain 2–7%.
> Sources: doc/go1.21.md:178-187; doc/go1.21.md:260-268

### B-a3ebf6

> Answer: Yes, from Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it to enable PGO for that program.
> Sources: doc/go1.21.md:181-187, 260-268

## go-docs go-10

**Question:** What is the default GOTOOLCHAIN setting and which go.mod directive suggests a minimum toolchain?

**Reference answer:** auto, which enables toolchain switching; the toolchain directive (added in Go 1.21).

**Expected sources:** doc/toolchain.md, doc/go1.21.md

### B-06e398

> Answer: The default `GOTOOLCHAIN` is `auto`, which enables toolchain switching. Standard toolchains set this in `$GOROOT/go.env`; if that file is missing or sets nothing, the go command assumes `local`. The `toolchain` directive in go.mod declares a suggested toolchain. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. The suggested version cannot be lower than the `go` directive's version.
> Sources: doc/toolchain.md:47-60; doc/toolchain.md:205-214; ref/mod.md:627-637; doc/modules/gomod-ref.md:219-227

### B-1e5ed4

> Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod declares a suggested toolchain. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. The `go` line sets the minimum required Go version.
> Sources: doc/toolchain.md:20-33, 47-60; doc/modules/gomod-ref.md:221-227

### B-7264ab

> Answer: The default `GOTOOLCHAIN` is `auto`, which turns on toolchain switching. The form `<name>+auto` (e.g. `go1.21.3+auto`) sets the starting default and still allows switching to a newer one. The `toolchain` line in go.mod suggests the toolchain, alongside the `go` line. Setting `GOTOOLCHAIN` explicitly can override both lines.
> Sources: doc/toolchain.md:47-60

