## na-01
Answer: The default is 10 listeners per event. It is not a hard cap: Node still adds more listeners but prints a "possible EventEmitter memory leak" trace warning (`MaxListenersExceededWarning`) to stderr. You can change the limit per emitter with `emitter.setMaxListeners(n)`, which takes precedence, or for all emitters with `events.defaultMaxListeners`. A value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-447

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:222-281

## na-04
Answer: 5000 ms (5 seconds) by default (`server.keepAliveTimeout`). A value of 0 turns off the keep-alive timeout. A changed value only applies to new connections.
Sources: http.md:1913-1933; http.md:3517-3577; https.md:225-233

## na-05
Answer: The default is 16 KiB (16384 bytes). It changed in v13.13.0, when the default rose from 8 KiB to 16 KiB. You can set it with `--max-http-header-size` or override it with the `maxHeaderSize` option on servers and client requests.
Sources: cli.md:1594-1606; http.md:3749-3764; http.md:3517-3577

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. Only one of `cost` and `N` may be given. There is also a memory bound: it is an error when roughly `128 * N * r > maxmem`, and `maxmem` defaults to 32 MiB.
Sources: crypto.md:5155-5168; crypto.md:5223-5281

## na-07
Answer: Exit code 9, Invalid Argument: either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4323-4363

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode streams differ: their default is 16 objects.
Sources: stream.md:3456-3468; stream.md:3952-4008; stream.md:3597-3645

## na-09
Answer: By default the primary process accepts connections and hands them to workers round-robin (`SCHED_RR`). This default applies on every OS except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The other method lets the operating system handle it (`SCHED_NONE`): the primary creates the listen socket and workers accept connections themselves. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` variable (`'rr'` or `'none'`).
Sources: cluster.md:90-136; cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and an argument not configured in `options` then throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, no error is thrown.
Sources: util.md:1494-1533; errors.md:2418-2429

## na-11
Answer: `'ax'` (like `'a'`, but fails if the path exists). For read and append, use `'ax+'`.
Sources: fs.md:8281-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`.
Sources: fs.md:2248-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)`. It resolves `CAA` records.
Sources: dns.md:592-615; dns.md:1293-1307

## na-14
Answer: Port 21.
Sources: url.md:370-458

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1986-2023

## na-16
Answer: The pool is used only when `size` is less than `Buffer.poolSize >>> 1`, that is, under half the pool size. Another passage says "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.allocUnsafeSlow()` and `Buffer.alloc()` never use the pool.
Sources: buffer.md:766-838; buffer.md:1496-1505; buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins. If the command-line flag is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1135-1192

## na-18
Answer: It creates a race condition, because other processes may change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback parameters do not match other Node.js callbacks.
Sources: fs.md:2711-2784

## na-19
Answer: For the CLI, `--test-concurrency` defaults to `os.availableParallelism() - 1` test files. Yes, it changes without isolation: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. For the programmatic `run()` API, `concurrency` defaults to `false`, which means one file at a time.
Sources: cli.md:2274-2286; test.md:1271-1354

## na-20
Answer: No. `basename` matches the suffix case-sensitively: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: none (full-corpus search for "GraphQL" and "MongoDB" found no match)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL anywhere.
Sources: none (full-corpus search for "Kubernetes" and "PostgreSQL" found no match)

## na-23
Answer: NOT DOCUMENTED. The docs give no default for `server.maxConnections`. They only say what happens at the threshold: outside cluster mode the connection is closed, and in cluster mode it is routed to another worker unless `dropMaxConnection` is `true`. Since v21.0.0, setting it to 0 drops all connections; before that, 0 was treated as Infinity.
Sources: net.md:601-631; net.md:299-317

## na-24
Answer: NOT DOCUMENTED. No built-in WebSocket server is documented. `WebSocket` (added v22.5.0) is only described as a browser-compatible implementation. The docs show a hand-written HTTP `'upgrade'` handler example, and mention that HTTP/2's extended CONNECT can be used to bootstrap protocols such as WebSockets.
Sources: http.md:4229-4268; http.md:706-808; http2.md:3729-3774

## na-25
Answer: NOT DOCUMENTED. `http.createServer` options list no request-body size limit. They do list `maxHeaderSize` (default 16384), `requestTimeout` (default 300000 ms) and `headersTimeout` (default 60000 ms).
Sources: http.md:3517-3577; http.md:395-435