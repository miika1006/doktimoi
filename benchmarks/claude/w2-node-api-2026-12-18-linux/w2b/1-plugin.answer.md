## na-01
Answer: By default an `EventEmitter` prints a warning once more than 10 listeners are added for one event. This is not a hard cap. More listeners can still be added, but Node writes a "possible EventEmitter memory leak" trace warning to stderr (a `MaxListenersExceededWarning`). You can change the limit per emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1156-1201

## na-02
Answer: 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-430

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds) of inactivity after the last response is written; then the socket is destroyed. A value of 0 turns the keep-alive timeout off. Changing the value only affects new connections.
Sources: http.md:1919-1933, http.md:3540-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, cli.md:1594-1606, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. Only one of `cost` and `N` may be given.
Sources: crypto.md:5155-5160, crypto.md:5242-5248

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4363

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects.
Sources: stream.md:3464-3468, stream.md:3973-3981

## na-09
Answer: The default is round-robin (`SCHED_RR`) on every OS except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The other policy is `SCHED_NONE`, which leaves distribution to the OS. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). It is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1494-1533, errors.md:2426-2429

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same and also opens for reading.
Sources: fs.md:8283-8296

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2250-2264

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves CAA records. It is the shorthand for `resolve()` with `rrtype` `'CAA'`.
Sources: dns.md:606-615, dns.md:1301-1307, dns.md:437

## na-14
Answer: Port 21.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. `'latin2'` is listed as an alias in the encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` may use the shared internal pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes and can be modified. `Buffer.alloc` and `Buffer.allocUnsafeSlow` never use the pool.
Sources: buffer.md:832-838, buffer.md:5473-5483, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1183

## na-18
Answer: It creates a race condition, because other processes can change the file's state between the check and the `open()`/`readFile()`/`writeFile()` call. Open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()` instead), and its callback breaks the usual error-first convention.
Sources: fs.md:2728-2784

## na-19
Answer: With the test runner CLI (`--test-concurrency`), the default is `os.availableParallelism() - 1`. If `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is one. In the `run()` API, `concurrency` defaults to `false`, which means one file at a time. With `isolation: 'none'`, all test files run in the current process.
Sources: cli.md:2283-2286, test.md:1271-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, even though Windows itself treats file names case-insensitively.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB clients; they only cover general-purpose modules such as `http`.
Sources: http.md:706-767, globals.md:1165-1168

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes deployment or a PostgreSQL client.
Sources: http.md:706-767, net.md:409-430

## na-23
Answer: NOT DOCUMENTED. The documents say only that `server.maxConnections` is an integer, describe what happens when the threshold is reached (the connection is closed, or routed to another worker in cluster mode), and note that since v21.0.0 setting it to `0` drops all connections (it used to mean Infinity). No default value is given.
Sources: net.md:601-625

## na-24
Answer: NOT DOCUMENTED. The documents describe a browser-compatible `WebSocket` client global and show an `http` server handling the `'upgrade'` event by writing a 101 handshake and echoing the socket, but they give no built-in WebSocket server API.
Sources: http.md:4229-4236, http.md:716-767, globals.md:1165-1168

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` docs set no request-body size limit; they document related limits such as `maxHeaderSize` (16 KiB) and `maxRequestsPerSocket` (0, no limit).
Sources: http.md:3517-3559, http.md:1882-1891