## na-01
Answer: The default is 10 listeners per event. It is not a hard cap. The EventEmitter still accepts more listeners but prints a "possible EventEmitter memory leak" trace warning to stderr (a `MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. A value that is not a positive number throws a `RangeError`. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1150-1172, events.md:1201

## na-02
Answer: The backlog defaults to 511 (not 512). The OS sets the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. A non-integer delay is truncated to an integer.
Sources: timers.md:242-243, timers.md:275-276

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). A value of `0` disables the keep-alive timeout. A change applies only to new connections.
Sources: http.md:1913-1933

## na-05
Answer: The default limit is 16 KiB (16384 bytes). It changed in v13.13.0, when it went up from 8 KiB to 16 KiB. You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3749-3764

## na-06
Answer: `cost` (alias `N`, and only one of the two may be given) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5159-5163, crypto.md:5243-5247

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). In `objectMode` it is 16 objects.
Sources: stream.md:3456-3468, stream.md:3600, stream.md:3976

## na-09
Answer: The default is round-robin (`SCHED_RR`): the primary process accepts connections and distributes them to the workers. It is not the same on every OS. On Windows the default leaves distribution to the operating system (`SCHED_NONE`), until libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:98-115, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an unknown argument, or an argument that does not match its configured `type`, throws an error. With `strict: false` it does not throw, and `allowPositionals` then defaults to `true`.
Sources: util.md:1509-1515

## na-11
Answer: The `'ax'` flag. It works like `'a'` (append, creating the file if needed) but fails if the path already exists.
Sources: fs.md:8286-8289

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2257

## na-13
Answer: `dns.resolveCaa()` (or `dnsPromises.resolveCaa()`). It resolves CAA records, and you can also get them with `rrtype` `'CAA'` in `resolve()`.
Sources: dns.md:437, dns.md:592-611, dns.md:1293-1303

## na-14
Answer: Port 21.
Sources: url.md:393

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pre-allocated pool only for small sizes. The docs say this happens when `size` is less than `Buffer.poolSize >>> 1`, and elsewhere "less than or equal to half" of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes, so the threshold is about 4 KiB. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:868, buffer.md:1496-1502, buffer.md:5481

## na-17
Answer: The `--max-old-space-size` command-line flag wins. It overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition: another process can change the file between the check and the open. Open, read or write the file directly and handle the error if the file does not exist.
Sources: fs.md:2754-2758

## na-19
Answer: From the CLI, the default is `os.availableParallelism() - 1` test files at once, controlled by `--test-concurrency`. If isolation is set to `'none'`, the flag is ignored and concurrency is 1. In the `run()` API, `concurrency` defaults to `false`, which runs one file at a time, and `true` means `os.availableParallelism() - 1`.
Sources: cli.md:2274-2286, test.md:1273-1279

## na-20
Answer: No. `basename` compares the extension case-sensitively, even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: searched all docs/*.md (no matches for GraphQL/MongoDB)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL. The only built-in database module documented is `node:sqlite`.
Sources: searched all docs/*.md (no matches for Kubernetes/PostgreSQL/Postgres)

## na-23
Answer: NOT DOCUMENTED. The docs define `server.maxConnections` as an integer and describe what happens at the threshold (the connection is closed, or in cluster mode routed to another worker), but give no default value. Since v21.0.0, setting it to `0` drops all connections; before that, `0` meant Infinity.
Sources: net.md:601-621, net.md:307-309

## na-24
Answer: NOT DOCUMENTED. The docs cover only a browser-compatible `WebSocket` client global (stable since v22.4.0, can be disabled with `--no-experimental-websocket`) and the HTTP `'upgrade'` example with `Upgrade: WebSocket` headers. They describe no built-in WebSocket server API.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:738-779

## na-25
Answer: NOT DOCUMENTED. The http docs describe limits on header size (`maxHeaderSize`, 16 KiB default) and on requests per socket (`maxRequestsPerSocket`), but no default limit on request body size.
Sources: http.md (searched for body size/maxBodySize/request body), http.md:3553-3556