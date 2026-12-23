## sa-12
Answer: It can stay. In SQLAlchemy 2.0 the `future` parameter on `create_engine()` (and on `Session`) is still accepted for backwards compatibility. The one condition is that it must stay at `True` if you pass it. Leaving `future=True` in place is fine, and removing it is optional. Setting it to `False` is not allowed in 2.x.
Sources: core/future.rst:3-16