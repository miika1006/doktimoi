## sa-10
Answer: selectinload puts up to 500 parent primary key values into each SELECT, because the keys go into one IN expression. Some databases, such as Oracle Database, limit how large an IN expression can be.

insertmanyvalues puts up to 1000 rows (parameter sets) into each INSERT by default, for most backends. Each dialect also has a "max number of parameters" limit, which can make the batch smaller for a given statement. That limit depends on the dialect and server version: the largest is 32700, and SQLite older than 3.32.0 uses 999.

You can change the batch size for a whole Engine with `create_engine(insertmanyvalues_page_size=...)`. You can also change it for one statement or execution with the `insertmanyvalues_page_size` execution option.

Sources: orm/queryguide/relationships.rst:830-834; core/connections.rst:2361-2365, 2378-2385, 2388-2416