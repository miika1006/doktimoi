## na-01
Answer: The default is 10 listeners per event. Adding more than 10 makes Node print a warning. It is not a hard cap: the emitter still accepts more listeners, but it writes a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which affects every emitter, including ones created before the change. `setMaxListeners` takes precedence over `defaultMaxListeners`. Setting `defaultMaxListeners` to a value that is not a positive number throws a `RangeError`.
Sources: events.md:1015-1024, events.md:1150-1175

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. If you leave the delay out, the default is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `server.keepAliveTimeout` is 5000 ms (5 seconds). This is how long the server waits for more data after it has finished writing the last response, before it destroys the socket. A value of 0 turns the keep-alive timeout off. A new value only applies to new connections. The https server has the same default.
Sources: http.md:1919-1933, http.md:3549-3552, https.md:231-233

## na-05
Answer: The default limit is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. It did change: in v13.13.0 the default went up from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3553-3556

## na-06
Answer: `cost` (N) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5242-5244 (scryptSync options; the docs give the same `cost` option for `crypto.scrypt`, crypto.md:5155-5174)

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode is different: there the default is 16 objects.
Sources: stream.md:3464-3468, stream.md:3973-3981

## na-09
Answer: By default the cluster module uses round-robin: the primary process accepts connections and hands them to the workers in turn. It is not the same on every OS: round-robin is the default on all platforms except Windows. The other approach is for the primary to send the listen socket to the workers, which then accept connections directly. In theory that is faster, but in practice the load is often very unbalanced.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode `parseArgs` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` when it sees an option that is not configured in `options`. With `strict: false` it does not throw.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'` works like `'a'` (append, creating the file if needed) but fails if the path already exists. `'ax+'` does the same for read and append. The exclusive `x` flag (`O_EXCL`) may not work with network file systems.
Sources: fs.md:8283-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It returns CAA records such as `{critical: 0, iodef: ...}` and `{critical: 128, issue: ...}`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes an empty string.
Sources: url.md:381-401

## na-15
Answer: `'latin2'` is an alias of `'iso-8859-2'`. This is listed under the encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: The default pool size is `Buffer.poolSize` = 8192 bytes, and you can change it. `Buffer.allocUnsafe()` slices from the pool only for small sizes, and the docs word the cut-off in two ways:
- **Less than half:** two passages say `size` must be less than `Buffer.poolSize >>> 1` (4 KiB with the default pool).
- **Less than or equal to half:** another passage says `allocUnsafe(size).fill()` uses the pool if `size` is "less than or equal to half" of `poolSize`.

`Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:867-873, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. You also cannot pass V8 options like `--max-old-space-size` through the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1185

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated and has an unusual callback (a single boolean, with no `err`). Use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728-2760

## na-19
Answer: It depends on how you run the tests:
- **CLI (`--test-concurrency`):** the default is `os.availableParallelism() - 1` test files at once. If `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
- **`run()` API:** `concurrency` defaults to `false`, which runs one file at a time; `true` means `os.availableParallelism() - 1`.

With `isolation: 'none'`, all test files run in the current process.
Sources: cli.md:2274-2286, test.md:1271-1302

## na-20
Answer: No. `basename` compares the suffix case-sensitively, even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` as an integer threshold but give no default. When the limit is reached, Node closes the connection, or in cluster mode routes it to another worker by default. Since v21.0.0, a value of 0 drops all incoming connections; before that, 0 was treated as Infinity.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The only WebSocket the docs mention is a browser-compatible `WebSocket` implementation, a client added in v22.5.0. They describe no built-in WebSocket server.
Sources: http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options do not include a request body size limit. They cover the header limit (`maxHeaderSize`, default 16384) and timeouts (`requestTimeout` 300000 ms, `headersTimeout` 60000 ms).
Sources: http.md:3517-3577