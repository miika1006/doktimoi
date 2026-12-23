## sa-01
Answer: If the database accepts connections but doesn't respond to the "ping", pre_ping tries up to three times. Then it gives up and raises the last database error it received. The docs note an exception: if the database can't be reached at all when pre ping runs, the first connect fails and that connection error is raised normally, with no ping retries.
Sources: core/pooling.rst:323-327