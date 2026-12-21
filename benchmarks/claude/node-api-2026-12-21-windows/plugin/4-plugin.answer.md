## na-01
Answer: An `EventEmitter` prints a warning once more than 10 listeners are added for one event. This is not a hard cap. Node still lets you add more listeners, but it writes a "possible EventEmitter memory leak" trace warning (`MaxListenersExceededWarning`) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1156-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds) of inactivity after the server finishes writing the last response. After that the socket is destroyed. You can change this with the `keepAliveTimeout` option or `server.keepAliveTimeout`.
Sources: http.md:3548-3552, https.md:231-233

## na-05
Answer: 16 KiB (16384 bytes). You can change it with `--max-http-header-size` or with the per-server or per-request `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`, and only one of the two may be given) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5242-5247, crypto.md:5159-5160

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects.
Sources: stream.md:3464-3468, stream.md:3973-3978

## na-09
Answer: The default is round-robin (`SCHED_RR`) on every OS except Windows. On Windows the default leaves distribution to the OS (`SCHED_NONE`); Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'` (like `'a'`, but fails if the path exists). `'ax+'` does the same for reading and appending.
Sources: fs.md:8286-8297

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`. On Windows only the write permission can be changed, and owner, group and others are not distinguished.
Sources: fs.md:2254-2257, fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`. This applies with full ICU data.
Sources: util.md:1988-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the pool only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size. The pool size defaults to 8192 bytes and can be changed. `Buffer.alloc` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1180-1182, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process can change the file between the two calls. Open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback takes a single boolean instead of the usual `err` parameter. Use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once (set with `--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` treats the suffix as case-sensitive: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:96-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL. "Deploy" appears only in passing, in Corepack's offline workflow and in HTTP timeout advice.
Sources: corepack.md:92-100, http.md:1839-1849

## na-23
Answer: NOT DOCUMENTED. The documents describe `server.maxConnections` only as an integer threshold: once it is reached, Node closes new connections, or in cluster mode routes them to another worker unless `dropMaxConnection` is `true`. No default value is given.
Sources: net.md:612-621, net.md:629-631, net.md:307-317

## na-24
Answer: NOT DOCUMENTED. There is no built-in WebSocket server API. The documents list only a browser-compatible `WebSocket` client (added in v22.5.0) and an HTTP `'upgrade'` example that writes a 101 handshake manually and echoes the socket.
Sources: http.md:4229-4236, http.md:712-767

## na-25
Answer: NOT DOCUMENTED. The documents give no default limit on request body size for `http.createServer`. They document only time limits (`requestTimeout` 300000 ms, `headersTimeout` 60000 ms) and the 16 KiB header limit (`maxHeaderSize`).
Sources: http.md:3517-3577