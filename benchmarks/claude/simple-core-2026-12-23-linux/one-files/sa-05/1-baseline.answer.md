## sa-05
Answer: Yes, the row still counts. `CursorResult.rowcount` gives the number of rows **matched** by the UPDATE's WHERE clause, and the docs say it doesn't matter whether a row was actually changed. The docs list some limits:
- The value is available for statements run through Core `Connection.execute()`. `Session.execute()` in the ORM normally doesn't return a `CursorResult`.
- It may not be available when the UPDATE uses RETURNING or an executemany execution. This depends on the DBAPI.
- If the DBAPI can't determine the count, the value is -1.
- Some third-party drivers don't support rowcount at all. `supports_sane_rowcount` tells you whether yours does.

Sources: tutorial/data_update.rst:286-351