## sa-01
Answer: Up to three times. This applies when the database accepts connections but doesn't answer the ping: pre_ping tries up to three times, then gives up and raises the last database error it received. If the database can't be reached at all, there are no retries: the first connect attempt fails and that connection error is raised as usual.
Sources: core/pooling.rst:323-327