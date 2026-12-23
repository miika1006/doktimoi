## sa-03
Answer: Assign the SQL `null()` construct instead of `None`. Import it with `from sqlalchemy import null`, then set the attribute with `obj = MyObject(id=1, data=null())`. The ORM puts SQL NULL straight into the INSERT and skips both client-side and server-side defaults. This is needed because the ORM treats a plain `None` as if no value was set, so it leaves the column out and the server default is stored.

The documents also give a column-wide alternative. If you declare the column's type with `.evaluates_none()`, for example `String(50).evaluates_none()`, then assigning `None` is also stored as NULL, despite the default.

Sources: orm/persistence_techniques.rst:150-230