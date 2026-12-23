## sa-03
Answer: Set the attribute to the SQL `null()` construct (`from sqlalchemy import null`), e.g. `obj = MyObject(id=1, data=null())`. The ORM puts it straight into the INSERT as NULL, skipping all client-side and server-side defaults. This works on a per-object basis.

The reason `None` doesn't work: the ORM treats an attribute set to `None` the same as one never set, so it leaves the column out of the INSERT and the server default gets stored.

There is a second option if you want plain `None` to store NULL. Declare the column's type with `.evaluates_none()`, e.g. `String(50).evaluates_none()`. The ORM then passes `None` through as a value and NULL is stored despite the default.

Sources: orm/persistence_techniques.rst:164-188, orm/persistence_techniques.rst:190-229