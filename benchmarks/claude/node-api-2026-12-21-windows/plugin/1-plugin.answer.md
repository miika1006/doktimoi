## na-01
Answer: By default you can register at most 10 listeners for one event. It is not a hard cap. The EventEmitter still accepts more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. A value that is not a positive number throws a `RangeError`, and `setMaxListeners(n)` takes precedence over `defaultMaxListeners`. The `--trace-warnings` flag shows the stack trace for the warning.
Sources: events.md:1150-1182, events.md:1194-1195

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: A delay larger than 2147483647 or less than 1 is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds). This is how long the server waits for more incoming data after it has finished writing the last response, before it destroys the socket.
Sources: http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. Only one of `cost` and `N` may be given.
Sources: crypto.md:5242-5247 (same text for crypto.scrypt at crypto.md:5159-5160)

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object-mode streams differ: their default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns these values. The default highWaterMark was raised in v22.0.0.
Sources: stream.md:3464-3468, stream.md:3952-3977

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on all operating systems except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The alternative is `SCHED_NONE`, which leaves distribution to the OS. You can set the policy with `cluster.schedulingPolicy` or with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `.setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2427

## na-11
Answer: Use `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag `'x'` (`O_EXCL`) might not work with network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner). On Windows only the write permission can be changed, and the group/owner/others distinction is not implemented.
Sources: fs.md:2254-2260, fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases in the list of encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: The pool is used only when `size` is less than `Buffer.poolSize >>> 1`, that is half the pool size. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. Also, V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition: other processes can change the file's state between the check and the open. Open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes only a boolean, unlike other Node.js callbacks.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at once, configurable with `--test-concurrency`. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2283-2286

## na-20
Answer: No. The suffix match is case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none (index search for "GraphQL" and "MongoDB" found no source)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL. The only deployment-related text is general, such as Corepack's offline workflow for deploy images.
Sources: corepack.md:92-100

## na-23
Answer: NOT DOCUMENTED. No default value is stated. The documents say that when the number of connections reaches `maxConnections`, the server closes the connection, or in cluster mode routes it to another worker unless `server.dropMaxConnection` is `true`. Since v21.0.0, setting it to `0` drops all connections; before that, `0` meant `Infinity`.
Sources: net.md:601-621, net.md:629-631

## na-24
Answer: NOT DOCUMENTED. The documents describe no built-in WebSocket server. They do describe a browser-compatible `WebSocket` client, an example that handles the HTTP `'upgrade'` event by writing a 101 handshake by hand, and the HTTP/2 extended CONNECT protocol (`enableConnectProtocol`) for tunnelling protocols such as WebSockets.
Sources: http.md:4229-4236, http.md:725-767, http2.md:3731-3742

## na-25
Answer: NOT DOCUMENTED. No maximum request body size is documented for `http.createServer`. The related limits are `maxHeaderSize` (default 16384 bytes) and `requestTimeout` (default 300000 ms).
Sources: http.md:3517-3577