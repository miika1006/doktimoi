# Blind review, one question per session

## sqlalchemy sa-01

**Question:** If pool_pre_ping keeps failing, how many times does it try before I get the database error?

**Reference answer:** Up to three times, in the case where the database accepts connections but does not answer the ping. If the database is not available at all, the initial connect fails and that error is passed on as usual.

### C-ae5036

> ## sa-01
> Answer: If the database accepts connections but doesn't respond to the "ping", pre_ping tries up to three times. Then it gives up and raises the last database error it received. The docs note an exception: if the database can't be reached at all when pre ping runs, the first connect fails and that connection error is raised normally, with no ping retries.
> Sources: core/pooling.rst:323-327

### C-4efe24

> ## sa-01
> Answer: Up to three times. This retry only applies when the database accepts connections but doesn't answer the "ping". In that case pre_ping tries up to three times, gives up, and raises the last database error it got. If the database can't be reached at all when pre ping runs, the first connect fails and that connection error is raised normally, with no retries.
> Sources: core/pooling.rst:293-327

### C-cf9b3c

> ## sa-01
> Answer: Up to three times. This applies when the database accepts connections but doesn't answer the ping: pre_ping tries up to three times, then gives up and raises the last database error it received. If the database can't be reached at all, there are no retries: the first connect attempt fails and that connection error is raised as usual.
> Sources: core/pooling.rst:323-327

## sqlalchemy sa-02

**Question:** Which dialect package do I need to connect to IBM Netezza from SQLAlchemy 2.1?

**Reference answer:** nzalchemy, but at the moment it supports only the 1.3.x series of SQLAlchemy, so it does not cover 2.1.

### C-adc018

> ## sa-02
> Answer: The external dialect listed for IBM Netezza Performance Server is **nzalchemy** (https://pypi.org/project/nzalchemy/). Netezza is not one of SQLAlchemy's built-in dialects. A footnote on that entry says nzalchemy "Supports version 1.3.x only at the moment." So the documents do not say it works with SQLAlchemy 2.1, and they name no other Netezza dialect.
> Sources: dialects/index.rst:55-64, dialects/index.rst:113, dialects/index.rst:158, dialects/index.rst:163

### C-37762d

> ## sa-02
> Answer: The documentation lists **nzalchemy** (https://pypi.org/project/nzalchemy/) as the external dialect for IBM Netezza Performance Server. However, a footnote on that entry says it "Supports version 1.3.x only at the moment." So the documents do not name a Netezza dialect that supports SQLAlchemy 2.1.
> Sources: dialects/index.rst:57-60, dialects/index.rst:110-115, dialects/index.rst:158, dialects/index.rst:160-168

### C-dc84d8

> ## sa-02
> Answer: The docs list **nzalchemy** (https://pypi.org/project/nzalchemy/) as the external dialect for IBM Netezza Performance Server. It is a third-party package, not part of SQLAlchemy itself. A footnote on that entry says it "Supports version 1.3.x only at the moment", so the docs do not say it works with SQLAlchemy 2.1, and they name no other Netezza dialect.
> Sources: dialects/index.rst:62-156 (Netezza row), dialects/index.rst:158 (footnote [1]), dialects/index.rst:163

## sqlalchemy sa-03

**Question:** One of my columns has a server_default, but for a particular object I want NULL stored. Setting the attribute to None still gives me the default, so what should I assign instead?

**Reference answer:** The null() construct from sqlalchemy, for example data=null(). It goes into the INSERT directly and bypasses client-side and server-side defaults, whereas None is treated as if the attribute had never been set.

### C-c9ecc2

> ## sa-03
> Answer: Assign the SQL `null()` construct instead of `None`. Import it with `from sqlalchemy import null`, then set the attribute with `obj = MyObject(id=1, data=null())`. The ORM puts SQL NULL straight into the INSERT and skips both client-side and server-side defaults. This is needed because the ORM treats a plain `None` as if no value was set, so it leaves the column out and the server default is stored.
> 
> The documents also give a column-wide alternative. If you declare the column's type with `.evaluates_none()`, for example `String(50).evaluates_none()`, then assigning `None` is also stored as NULL, despite the default.
> 
> Sources: orm/persistence_techniques.rst:150-230

### C-a43429

> ## sa-03
> Answer: Set the attribute to the SQL `null()` construct (`from sqlalchemy import null`), e.g. `obj = MyObject(id=1, data=null())`. The ORM puts it straight into the INSERT as NULL, skipping all client-side and server-side defaults. This works on a per-object basis.
> 
> The reason `None` doesn't work: the ORM treats an attribute set to `None` the same as one never set, so it leaves the column out of the INSERT and the server default gets stored.
> 
> There is a second option if you want plain `None` to store NULL. Declare the column's type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`. The ORM then passes `None` through as a value and NULL is stored despite the default.
> 
> Sources: orm/persistence_techniques.rst:164-188, orm/persistence_techniques.rst:190-229

### C-dddc7a

> ## sa-03
> Answer: Assign the SQL `null()` construct (`from sqlalchemy import null`), for example `obj = MyObject(id=1, data=null())`. The ORM treats a plain Python `None` as if the attribute was never set, so it leaves the column out of the INSERT and the server default gets stored. `null()` instead puts SQL NULL directly into the INSERT, which bypasses both client-side and server-side defaults. If you want plain `None` to store NULL every time, you can also declare the column type with `.evaluates_none()`, for example `String(50).evaluates_none()`. That tells the ORM to pass `None` through instead of omitting it.
> Sources: orm/persistence_techniques.rst:134-188, orm/persistence_techniques.rst:190-240

## sqlalchemy sa-05

**Question:** If an UPDATE sets a column to the value it already had, does that row still count in result.rowcount?

**Reference answer:** Yes. rowcount is the number of rows matched by the WHERE clause, no matter whether they were actually modified.

### C-ee50c1

> ## sa-05
> Answer: Yes. `CursorResult.rowcount` gives the number of rows **matched** by the UPDATE's WHERE clause, whether or not each row was actually modified. A row whose column is set to the value it already had still counts. The docs list some caveats:
> - `rowcount` may not be available for an UPDATE that uses RETURNING, or for an executemany execution. This depends on the DBAPI.
> - When the DBAPI can't determine the rowcount, the value is `-1`.
> - Some drivers don't support `rowcount` at all. `supports_sane_rowcount` tells you whether yours does.
> 
> Sources: tutorial/data_update.rst:288-297, tutorial/data_update.rst:323-351

### C-4fcfe6

> ## sa-05
> Answer: Yes, the row still counts. `CursorResult.rowcount` gives the number of rows **matched** by the statement's WHERE clause, and the documentation says it does not matter whether the row was actually modified. The documentation adds some conditions:
> - rowcount is not always available for an UPDATE that uses RETURNING or an executemany execution. This depends on the DBAPI.
> - If the DBAPI cannot determine the rowcount, the value returned is -1.
> - Some third-party drivers do not support rowcount at all, which `supports_sane_rowcount` shows.
> - The value comes from the result of Core `Connection.execute()`. ORM `Session.execute()` normally does not return a `CursorResult`.
> 
> Sources: tutorial/data_update.rst:288-351

### C-bc69bf

> ## sa-05
> Answer: Yes, the row still counts. `CursorResult.rowcount` gives the number of rows **matched** by the UPDATE's WHERE clause, and the docs say it doesn't matter whether a row was actually changed. The docs list some limits:
> - The value is available for statements run through Core `Connection.execute()`. `Session.execute()` in the ORM normally doesn't return a `CursorResult`.
> - It may not be available when the UPDATE uses RETURNING or an executemany execution. This depends on the DBAPI.
> - If the DBAPI can't determine the count, the value is -1.
> - Some third-party drivers don't support rowcount at all. `supports_sane_rowcount` tells you whether yours does.
> 
> Sources: tutorial/data_update.rst:286-351

## sqlalchemy sa-06

**Question:** I turned on INFO logging for SQLAlchemy while the app was already running, but an open Session still doesn't print its SQL. When does the change take effect?

**Reference answer:** When the next connection is taken from the pool, because the level is only checked at that point. For a Session that is after its current transaction has ended and another has begun.

### C-92b7c8

> ## sa-06
> Answer: The change only takes effect once a new Connection is obtained from the connection pool. For a Session, that happens after its current transaction ends and a new one begins. The reason is that the Engine checks the logging level (it only emits log statements at `logging.INFO` or `logging.DEBUG`) only when it procures a new connection from the pool, which saves function-call overhead. So any Connection that is already active, or a Session in the middle of a transaction, won't log SQL under the new setting until then. By default the whole `sqlalchemy` namespace is set to `logging.WARNING`, so nothing is logged unless you raise the level.
> Sources: core/engines.rst:535-556

### C-c858b1

> ## sa-06
> Answer: The change only applies once a new Connection is taken from the connection pool. For a Session, that means after its current transaction ends and a new one begins. The reason is that the Engine checks whether the logging level is INFO or DEBUG only when it gets a new connection from the pool. So a Connection that is already open, or a Session in the middle of a transaction, keeps logging according to the old setting until then.
> Sources: core/engines.rst:544-556

### C-cd98ed

> ## sa-06
> Answer: The change doesn't apply to SQL that's already running. The Engine only checks whether the logging level is `logging.INFO` or `logging.DEBUG` when it gets a new connection from the connection pool. So a `Connection` that's already active, or a `Session` that's in a transaction, keeps logging the old way until it gets a new `Connection`. For a `Session`, that happens once the current transaction ends and a new one begins. The Engine only emits log statements at INFO or DEBUG, to save Python function call overhead.
> Sources: core/engines.rst:544-556

## sqlalchemy sa-07

**Question:** How long can a constraint name from my naming convention get on PostgreSQL before SQLAlchemy shortens it?

**Reference answer:** 63 characters. A longer name is truncated deterministically and gets a 4-character suffix based on the md5 hash of the full name, so the result is the same every time.

### C-d83f4d

> ## sa-07
> Answer: On PostgreSQL the limit is 63 characters. If a name generated from your naming convention is longer than that, SQLAlchemy shortens it in the same way every time: it cuts the name down and ends it with a 4-character suffix taken from the md5 hash of the full name. For example, `uq_long_names_information_channel_code_billing_conventi_a79e` is a shortened name with the suffix `a79e`. Because the suffix is based on the hash, the same schema always gets the same names. This mostly happens with conventions that use the multiple-column tokens, such as `%(column_0_N_name)s`.
> Sources: core/constraints.rst:558-596

### C-4d7d01

> ## sa-07
> Answer: Up to 63 characters. PostgreSQL's identifier limit is 63 characters, so SQLAlchemy only shortens a naming-convention name that is longer than that. When it does, it cuts the name deterministically and ends it with a 4-character suffix taken from the md5 hash of the full long name. The documents' example is `uq_long_names_information_channel_code_billing_conventi_a79e`. Because the suffix comes from the hash, the same schema always gets the same name.
> Sources: core/constraints.rst:558-596

### C-7d48e7

> ## sa-07
> Answer: Up to 63 characters, which is PostgreSQL's identifier length limit. If a generated name is longer than that, SQLAlchemy truncates it to fit and ends it with a 4-character suffix taken from the md5 hash of the full long name. Because the suffix comes from the hash, the same schema always produces the same name. For example, a convention like `uq_%(table_name)s_%(column_0_N_name)s` produces `uq_long_names_information_channel_code_billing_conventi_a79e`. Long names are most likely when the convention uses the multiple-column tokens.
> Sources: core/constraints.rst:558-596

## sqlalchemy sa-09

**Question:** My mapped dataclass fills a column through default_factory, but rows I add with a plain insert() statement don't get that value. What should I use instead?

**Reference answer:** insert_default. default_factory only runs when an object is constructed, so a plain insert() never uses it, while insert_default applies to every INSERT statement.

### C-06c286

> ## sa-09
> Answer: Use `mapped_column.insert_default` (it takes a callable) instead of `default_factory`. `default_factory` only works with dataclasses and only runs when the object is constructed. That means it applies only when you insert objects through the unit of work, i.e. `Session.add()` followed by `Session.flush()` or `Session.commit()`. A plain `insert()` statement never constructs the object, so the factory never runs. `insert_default` is applied to every INSERT statement, however it is invoked. The trade-off is that the value is not on the object right away: the attribute returns `None` until the INSERT happens. With dataclasses you can set `insert_default` or `default` on a field, but not both.
> Sources: faq/ormconfiguration.rst:420-474, faq/ormconfiguration.rst:389-418

### C-aff660

> ## sa-09
> Answer: Use `mapped_column.insert_default` instead. `default_factory` is a dataclass-only parameter. It runs only when the object is constructed, so a plain `insert()` statement that never builds the object doesn't apply it. It only works for objects inserted through the unit of work: `Session.add()` followed by `Session.flush()` or `Session.commit()`. `insert_default` applies to INSERT statements however they are run, and it accepts a callable.
> 
> There is one catch with dataclasses. `insert_default` can't be combined with `default` (use one or the other), and the summary chart marks it "only if no `default`". Also, a constructed object will show `None` for the attribute until the INSERT happens. If you need the value on the object right away and also in INSERTs, `default` with a scalar value does both, but with dataclasses `default` doesn't accept a callable.
> 
> Sources: faq/ormconfiguration.rst:420-474

### C-e71fc1

> ## sa-09
> Answer: Use `mapped_column(insert_default=<callable>)` instead. `default_factory` is a dataclass-only parameter. It runs only when the object is constructed, so it has no effect on a plain `insert()` statement that never builds an object. It only works for objects inserted through the unit of work, meaning `Session.add()` followed by `flush()` or `commit()`. `insert_default` accepts a scalar or a callable and is applied to every INSERT, however it is run.
> 
> There are two caveats:
> - With `insert_default`, a newly constructed object returns `None` for that attribute; the value is only filled in at INSERT time.
> - On a dataclass, `insert_default` cannot be combined with `default`; you can use one or the other. A dataclass `default` also only takes a constant value, not a callable.
> 
> Sources: faq/ormconfiguration.rst:353-475

## sqlalchemy sa-10

**Question:** What are the default batch sizes: how many parent keys does selectinload put into one query, and how many rows does insertmanyvalues put into one INSERT?

**Reference answer:** 500 parent keys per query for selectinload, and 1000 rows per INSERT for insertmanyvalues on most backends, fewer when the statement would exceed the dialect's maximum number of parameters.

### C-eecf5d

> ## sa-10
> Answer: selectinload puts up to **500** parent primary key values into one SELECT, rendered as an IN expression. insertmanyvalues has a default batch size of **1000** rows per INSERT on most backends. A per-dialect cap on the number of bound parameters can lower that batch further for a given statement. The cap is at most 32700, and SQLite older than 3.32.0 uses 999. You can change the INSERT batch size for the whole engine with `create_engine(..., insertmanyvalues_page_size=N)`, or for a single statement with the `insertmanyvalues_page_size` execution option. The 500-row figure in that same section is only an example.
> Sources: orm/queryguide/relationships.rst:828-834; core/connections.rst:2349-2407

### C-d3fd07

> ## sa-10
> Answer: selectinload puts up to 500 parent primary key values into each SELECT. They go into one large IN expression, and the limit exists because some databases, such as Oracle Database, cap how large an IN expression can be. For insertmanyvalues, the batch size defaults to 1000 rows per INSERT on most backends. A per-dialect limit on the total number of bound parameters can shrink a batch further for a given statement. That limit is at most 32700, and SQLite versions before 3.32.0 use 999. You can change the batch size for a whole Engine with `create_engine(..., insertmanyvalues_page_size=N)`, or for one execution or statement with the `insertmanyvalues_page_size` execution option.
> Sources: orm/queryguide/relationships.rst:830-835; core/connections.rst:2351-2416

### C-812f74

> ## sa-10
> Answer: selectinload puts up to 500 parent primary key values into each SELECT, because the keys go into one IN expression. Some databases, such as Oracle Database, limit how large an IN expression can be.
> 
> insertmanyvalues puts up to 1000 rows (parameter sets) into each INSERT by default, for most backends. Each dialect also has a "max number of parameters" limit, which can make the batch smaller for a given statement. That limit depends on the dialect and server version: the largest is 32700, and SQLite older than 3.32.0 uses 999.
> 
> You can change the batch size for a whole Engine with `create_engine(insertmanyvalues_page_size=...)`. You can also change it for one statement or execution with the `insertmanyvalues_page_size` execution option.
> 
> Sources: orm/queryguide/relationships.rst:830-834; core/connections.rst:2361-2365, 2378-2385, 2388-2416

## sqlalchemy sa-11

**Question:** What happens to the association object in between when I set a scalar association proxy to None?

**Reference answer:** It stays in place, unless the proxy was created with cascade_scalar_deletes=True; then it is removed as well.

### C-fdbec7

> ## sa-11
> Answer: By default (when `AssociationProxy.cascade_scalar_deletes` is not set), the association object in between stays where it is. For example, after `a.b = None`, `a.ab` is still there. If you create the proxy with `cascade_scalar_deletes=True`, setting the scalar proxy to `None` removes the association object too: after `a.b = None`, `a.ab is None`. Collection-based association proxies work differently. When members are removed from the proxied collection, the association object in between is always removed. Whether its row is actually deleted depends on the relationship's cascade setting.
> Sources: orm/extensions/associationproxy.rst:621-678

### C-4b776e

> ## sa-11
> Answer: By default the association object stays where it is. In the example, setting `a.b = None` leaves `a.ab` in place when `AssociationProxy.cascade_scalar_deletes` is not set. If you set `cascade_scalar_deletes=True` on the proxy, setting `a.b = None` removes `a.ab` too, so `a.ab is None`. This applies only to scalar association proxies. Collection-based proxies always remove the association object when members are removed from the proxied collection, and whether the database row is then deleted depends on the relationship's cascade setting.
> Sources: orm/extensions/associationproxy.rst:623-682

### C-af79e3

> ## sa-11
> Answer: That depends on whether `cascade_scalar_deletes` is enabled on the association proxy. It is not set by default, and in that case setting the scalar proxy to `None` leaves the intermediary association object in place. In the docs' example, `a.ab` stays after `a.b = None`. With `AssociationProxy.cascade_scalar_deletes=True`, setting the proxy (for example `a.b = None`) to `None` removes the association object as well, so `a.ab is None` afterwards. Collection-based association proxies behave differently: when members are removed from the proxied collection, the intermediary association object is always removed. Whether its row is actually deleted from the database then depends on the relationship's cascade setting.
> Sources: orm/extensions/associationproxy.rst:623-682

## sqlalchemy sa-12

**Question:** We still pass future=True to create_engine from our 1.4 days. Is that a problem in 2.x, or can it stay?

**Reference answer:** It can stay. The parameter is kept for backwards compatibility, but if it is given at all, its value has to be True.

### C-273171

> ## sa-12
> Answer: It can stay. In SQLAlchemy 2.0 the `future` parameter on `create_engine()` (and on `Session`) is still accepted for backwards compatibility. The one condition is that it must stay at `True` if you pass it. Leaving `future=True` in place is fine, and removing it is optional. Setting it to `False` is not allowed in 2.x.
> Sources: core/future.rst:3-16

### C-659604

> ## sa-12
> Answer: It can stay. In 2.x, the `future` parameter on `create_engine()` (and on `Session`) is still accepted for backwards compatibility. The one condition is that if you pass it, it has to be `True`, so `future=True` is fine. The "future" mode itself was only a 1.4-to-2.0 transition feature, so the flag no longer does anything useful in 2.x. You can remove it, but you don't have to.
> Sources: core/future.rst:6-16

### C-50f950

> ## sa-12
> Answer: It can stay. In 2.x the `future` parameter on `create_engine()` (and on `Session`) is still accepted for backwards compatibility. If you pass it, though, it has to stay `True`. Setting it to `False` is not allowed. The 2.0 behaviour that `future=True` switched on in 1.4 is simply how 2.x always works.
> Sources: core/future.rst:3-16

