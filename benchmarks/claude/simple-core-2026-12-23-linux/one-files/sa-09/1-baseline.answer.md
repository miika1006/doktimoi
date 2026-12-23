## sa-09
Answer: Use `mapped_column(insert_default=<callable>)` instead. `default_factory` is a dataclass-only parameter. It runs only when the object is constructed, so it has no effect on a plain `insert()` statement that never builds an object. It only works for objects inserted through the unit of work, meaning `Session.add()` followed by `flush()` or `commit()`. `insert_default` accepts a scalar or a callable and is applied to every INSERT, however it is run.

There are two caveats:
- With `insert_default`, a newly constructed object returns `None` for that attribute; the value is only filled in at INSERT time.
- On a dataclass, `insert_default` cannot be combined with `default`; you can use one or the other. A dataclass `default` also only takes a constant value, not a callable.

Sources: faq/ormconfiguration.rst:353-475