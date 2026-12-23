## sa-09
Answer: Use `mapped_column.insert_default` instead. `default_factory` is a dataclass-only parameter. It runs only when the object is constructed, so a plain `insert()` statement that never builds the object doesn't apply it. It only works for objects inserted through the unit of work: `Session.add()` followed by `Session.flush()` or `Session.commit()`. `insert_default` applies to INSERT statements however they are run, and it accepts a callable.

There is one catch with dataclasses. `insert_default` can't be combined with `default` (use one or the other), and the summary chart marks it "only if no `default`". Also, a constructed object will show `None` for the attribute until the INSERT happens. If you need the value on the object right away and also in INSERTs, `default` with a scalar value does both, but with dataclasses `default` doesn't accept a callable.

Sources: faq/ormconfiguration.rst:420-474