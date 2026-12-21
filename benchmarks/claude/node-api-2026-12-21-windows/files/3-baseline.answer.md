## na-01
Answer: The default is 10 listeners per event. Adding more prints a warning, but it is not a hard limit: the emitter still accepts the extra listeners and writes a trace warning (`MaxListenersExceededWarning`) to stderr. You can change the limit per instance with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited, or for all emitters with `events.defaultMaxListeners`. The per-instance `setMaxListeners` value takes precedence over the global default, and setting `defaultMaxListeners` to anything other than a positive number throws a `RangeError`.
Sources: events.md:1018-1022, events.md:1150-1170, events.md:1201

## na-02
Answer: The `backlog` default is 511 (not 512). The OS determines the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1`. Non-integer delays are truncated to an integer.
Sources: timers.md:242-243, timers.md:275-276

## na-04
Answer: `server.keepAliveTimeout` defaults to `5000` ms (5 seconds). A value of `0` disables the keep-alive timeout. Changing the value only affects new connections, not existing ones.
Sources: http.md:1913-1933

## na-05
Answer: The default is 16 KiB. It was raised from 8 KiB to 16 KiB in v13.13.0. You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3749-3764

## na-06
Answer: `cost` (N) must be a power of two greater than one. The default is `16384`.
Sources: crypto.md:5159-5160, crypto.md:5243

## na-07
Answer: Exit code `9` (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default is `65536` bytes (64 KiB). Object mode differs: the default there is `16` objects.
Sources: stream.md:3467-3468, stream.md:3600, stream.md:3976

## na-09
Answer: By default the primary process accepts connections and hands them to workers round-robin (`SCHED_RR`), with some logic to avoid overloading a worker. It is not the same on every OS: Windows is the exception and uses `SCHED_NONE`, which leaves distribution to the operating system. The setting can be changed with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). It is frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:98-111, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, which throws an error on unknown arguments or on arguments that don't match the configured `type`. With `strict: false` it does not throw. Also, `allowPositionals` defaults to `false` when `strict` is `true`, and to `true` otherwise.
Sources: util.md:1509-1515

## na-11
Answer: `'ax'`, which works like `'a'` (append) but fails if the path exists.
Sources: fs.md:8289

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`. On Windows, only `S_IRUSR` and `S_IWUSR` are available.
Sources: fs.md:2257, fs.md:7919-7920, fs.md:7960

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`, and `resolve()` with rrtype `'CAA'` does the same.
Sources: dns.md:437, dns.md:592, dns.md:1293

## na-14
Answer: Port 21.
Sources: url.md:393

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pool only for small sizes, and `Buffer.poolSize` defaults to `8192` bytes, so the threshold is about 4 KiB. The documents state the boundary two ways:
- "less than `Buffer.poolSize >>> 1`" (line 830).
- "less than or equal to half `Buffer.poolSize`" (line 836).

`Buffer.alloc()` never uses the pool, and `Buffer.poolSize` can be modified.
Sources: buffer.md:826-838, buffer.md:868, buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`. Note also that V8 options such as `--max-old-space-size` are not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1177-1182

## na-18
Answer: It creates a race condition, because other processes may change the file's state between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.access()` is also recommended over `fs.exists()`.
Sources: fs.md:2748-2758, fs.md:1990-1994

## na-19
Answer: For the CLI, `--test-concurrency` defaults to `os.availableParallelism() - 1`. Yes, it changes with isolation: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is one. For the programmatic `run()` API, `concurrency` defaults to `false`, meaning one file at a time; `true` means `os.availableParallelism() - 1`.
Sources: cli.md:2274-2286, test.md:451, test.md:1271-1279

## na-20
Answer: No. `basename` matches the suffix case-sensitively even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none (searched the whole corpus for "GraphQL" and "MongoDB")

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL; the only database module in the corpus is the `sqlite` module.
Sources: none (searched the whole corpus for "Kubernetes", "PostgreSQL" and "Postgres")

## na-23
Answer: NOT DOCUMENTED. The documents give no default value; they only say that when the `server.maxConnections` threshold is reached, new connections are closed (or, in cluster mode, routed to another worker unless `dropMaxConnection` is `true`), and that since v21.0.0 a value of `0` drops all connections instead of meaning `Infinity`.
Sources: net.md:301-318, net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The documents only describe a browser-compatible `WebSocket` client (global, added v22.5.0) and the HTTP `'upgrade'` event with raw sockets, not a built-in WebSocket server API.
Sources: http.md:730-790, http.md:1708-1711, http.md:4229-4236, globals.md:1150-1167

## na-25
Answer: NOT DOCUMENTED. The documents do not state a request body size limit; the only related limit is the 16 KiB default for HTTP headers (`maxHeaderSize`).
Sources: http.md (searched "body size", "request body", "413"), http.md:3749-3764