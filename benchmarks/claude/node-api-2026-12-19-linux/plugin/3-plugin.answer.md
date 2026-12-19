## na-01
Answer: By default you can register up to 10 listeners for a single event. This is not a hard limit. Node still lets you add more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". The warning's name is `MaxListenersExceededWarning`. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. A per-emitter setting takes precedence over the global one. Setting the global value to anything other than a positive number throws a `RangeError`.
Sources: events.md:1156-1201

## na-02
Answer: The default `backlog` is 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: An HTTP server waits 5000 ms (5 seconds) by default (`keepAliveTimeout`). This is how long it waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552; https.md:231-233

## na-05
Answer: The default limit is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3749-3766; http.md:3553-3559

## na-06
Answer: `cost` (alias `N`, and you may only specify one of the two) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5242-5247 (same text for crypto.scrypt at crypto.md:5159-5160)

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4363

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects.
Sources: stream.md:3464-3468; stream.md:3973-3978

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on every OS except Windows. On Windows the default leaves distribution to the OS (`SCHED_NONE`); the docs say Windows will switch to round-robin once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is fixed once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when an argument doesn't match its configured `type`. With `strict: false` it doesn't throw.
Sources: util.md:1494-1512; errors.md:2426-2429

## na-11
Answer: Use `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive `x` flag (`O_EXCL`) might not work on network file systems.
Sources: fs.md:8286-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2264

## na-13
Answer: `dns.resolveCaa(hostname, callback)` returns CAA records. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:388-405

## na-15
Answer: `'iso-8859-2'`. This is listed under the encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pre-allocated pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). The pool is 8192 bytes by default, and `Buffer.poolSize` can be changed. `Buffer.alloc()` never uses the pool. The docs are slightly inconsistent on the boundary: line 830 says "less than", line 836 says "less than or equal to" half the pool size.
Sources: buffer.md:826-838; buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. You also can't pass V8 options like `--max-old-space-size` through the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152; worker_threads.md:1175-1185

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. You should open, read or write the file directly and handle the error if it doesn't exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()` instead), and its callback breaks the usual pattern of taking an error as the first argument.
Sources: fs.md:2728-2782

## na-19
Answer: For the CLI (`--test-concurrency`), the default is `os.availableParallelism() - 1` files at once. If `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. For the `run()` API, `concurrency` defaults to `false`, which runs one file at a time. Passing `true` runs `os.availableParallelism() - 1` files. The default isolation is `'process'`; with `'none'`, all test files run in the current process.
Sources: cli.md:2283-2286; test.md:1271-1300

## na-20
Answer: No. `basename` treats the suffix as case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents never mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give the type of `server.maxConnections` (integer) and what happens when the limit is reached, but no default. Outside cluster mode the connection is closed. In cluster mode it is routed to another worker, unless `server.dropMaxConnection` is `true`. The server also emits `'drop'`.
Sources: net.md:612-631; net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The docs list only a browser-compatible `WebSocket` implementation and show the HTTP `'upgrade'` event with a raw handshake echo example. They don't describe a built-in WebSocket server.
Sources: http.md:4229-4236; http.md:716-767

## na-25
Answer: NOT DOCUMENTED. The docs give the header size limit (`maxHeaderSize`, 16 KiB) and say a `Content-Length` header limits the response body size, but they give no default limit on request body size.
Sources: http.md:3553-3559; http.md:401-435