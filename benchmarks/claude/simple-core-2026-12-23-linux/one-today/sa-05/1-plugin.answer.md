## sa-05
Answer: Yes, the row still counts. `CursorResult.rowcount` gives the number of rows **matched** by the statement's WHERE clause, and the documentation says it does not matter whether the row was actually modified. The documentation adds some conditions:
- rowcount is not always available for an UPDATE that uses RETURNING or an executemany execution. This depends on the DBAPI.
- If the DBAPI cannot determine the rowcount, the value returned is -1.
- Some third-party drivers do not support rowcount at all, which `supports_sane_rowcount` shows.
- The value comes from the result of Core `Connection.execute()`. ORM `Session.execute()` normally does not return a `CursorResult`.

Sources: tutorial/data_update.rst:288-351