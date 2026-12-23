## sa-05
Answer: Yes. `CursorResult.rowcount` gives the number of rows **matched** by the UPDATE's WHERE clause, whether or not each row was actually modified. A row whose column is set to the value it already had still counts. The docs list some caveats:
- `rowcount` may not be available for an UPDATE that uses RETURNING, or for an executemany execution. This depends on the DBAPI.
- When the DBAPI can't determine the rowcount, the value is `-1`.
- Some drivers don't support `rowcount` at all. `supports_sane_rowcount` tells you whether yours does.

Sources: tutorial/data_update.rst:288-297, tutorial/data_update.rst:323-351