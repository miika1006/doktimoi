## sa-12
Answer: It can stay. In 2.x the `future` parameter on `create_engine()` (and on `Session`) is still accepted for backwards compatibility. If you pass it, though, it has to stay `True`. Setting it to `False` is not allowed. The 2.0 behaviour that `future=True` switched on in 1.4 is simply how 2.x always works.
Sources: core/future.rst:3-16