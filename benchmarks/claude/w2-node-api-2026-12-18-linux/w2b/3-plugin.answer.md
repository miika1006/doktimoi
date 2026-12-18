## na-01
Answer: By default an `EventEmitter` allows 10 listeners for any single event. This is not a hard cap. You can add more, but Node prints a "possible EventEmitter memory leak" trace warning to stderr. The warning is a `MaxListenersExceededWarning`, and it carries `emitter`, `type` and `count` properties. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. Setting `defaultMaxListeners` to anything other than a positive number throws a `RangeError`. If both are set, `setMaxListeners` wins.
Sources: events.md:1156-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS sets the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are cut down to an integer. The default delay is 1.
Sources: timers.md:234-243

## na-04
Answer: The default is 5000 ms (5 seconds). This is how long the server waits for more data after it finishes writing the last response, before it destroys the socket. New data within that time resets the regular inactivity timeout (`server.timeout`). A value of 0 turns off the keep-alive timeout. Changing the value only affects new connections, not existing ones. You can also set it with the `keepAliveTimeout` option of `http.createServer`.
Sources: http.md:1913-1933; http.md:3548-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). Yes, it changed: in v13.13.0 the default went up from 8 KiB to 16 KiB. You can change it with the `--max-http-header-size` CLI option, or per server or client request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606; http.md:3757-3764; http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can pass `cost` or `N`, but not both.
Sources: crypto.md:5242-5247 (crypto.scryptSync); crypto.md:5159-5160 (same text under crypto.scrypt)

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. You can change these defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3464-3468; stream.md:3478-3481

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on every OS except Windows. On Windows the default leaves distribution to the operating system (`SCHED_NONE`). Windows will move to `SCHED_RR` once libuv can distribute IOCP handles without a large performance cost. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` no error is thrown. Strict mode also throws when an argument does not match its configured `type`.
Sources: util.md:1509-1515; errors.md:2426-2427

## na-11
Answer: `'ax'` is like `'a'` (append) but fails if the path exists. `'ax+'` is the same for reading plus appending. The exclusive flag `x` (`O_EXCL`) might not work with network file systems.
Sources: fs.md:8286-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2257; fs.md:7918-7920

## na-13
Answer: `resolveCaa(hostname)` (for example `dnsPromises.resolveCaa`). It resolves `CAA` records and returns an array of certification authority authorization records, such as `{critical: 0, iodef: ...}`.
Sources: dns.md:1301-1307

## na-14
Answer: 21. When the port is an empty string, the port depends on the scheme, and for "ftp" that is 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases, listed under the encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: The pool is used for `Buffer.allocUnsafe()` (and also `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()`) when `size` is less than `Buffer.poolSize >>> 1`, that is, half the pool size rounded down. A second passage says "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838; buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. You also cannot pass `--max-old-space-size` through the Worker's `execArgv`, because V8 options are not supported there.
Sources: worker_threads.md:1148-1152; worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the `open`/`readFile`/`writeFile` call. Open, read or write the file directly and handle the error if it does not exist. `fs.exists` is deprecated; the docs say to use `fs.stat()` or `fs.access()` instead. Its callback also does not follow the usual err-first pattern.
Sources: fs.md:2728; fs.md:2745-2758

## na-19
Answer: By default the test runner CLI runs up to `os.availableParallelism() - 1` test files at once (`--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is one. With isolation off, all test files run in the current process.
Sources: cli.md:2283-2286; test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This holds even though Windows usually treats file names case-insensitively.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documentation never mentions GraphQL or MongoDB.
Sources: none (no matches anywhere in the corpus)

## na-22
Answer: NOT DOCUMENTED. The documentation never mentions Kubernetes or PostgreSQL.
Sources: none (no matches anywhere in the corpus)

## na-23
Answer: NOT DOCUMENTED. The docs say `server.maxConnections` is an integer but give no default. They describe what happens at the threshold: without cluster mode the connection is closed. In cluster mode it is routed to another worker, unless `server.dropMaxConnection` is `true`. A `'drop'` event is also emitted.
Sources: net.md:612-621; net.md:629-631; net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The docs list a browser-compatible `WebSocket` (client) in `node:http`. They also give an example of handling an HTTP `'upgrade'` event by writing a raw 101 handshake to the socket, and mention HTTP/2's Extended CONNECT protocol (`enableConnectProtocol`) for things like WebSockets. None of this is a complete WebSocket server.
Sources: http.md:4229-4236; http.md:725-767; http2.md:3731-3742

## na-25
Answer: NOT DOCUMENTED. The docs give no default limit on request body size. The related limits they do give are `maxHeaderSize` (16 KiB) and `maxRequestsPerSocket` (default 0, no limit).
Sources: http.md:3517-3559; http.md:1882-1891