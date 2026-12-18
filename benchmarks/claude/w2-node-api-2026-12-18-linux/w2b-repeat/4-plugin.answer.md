## na-01
Answer: The default is 10 listeners per event. It is not a hard cap. Node still lets you add more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak" (`MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. Setting `events.defaultMaxListeners` to a value that is not a positive number throws a `RangeError`. If both are set, `setMaxListeners` takes precedence.
Sources: events.md:1150-1201, process.md:631-638

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds). A value of 0 turns the keep-alive timeout off. A change only applies to new connections.
Sources: http.md:1913-1933, http.md:3548-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). It can be set with `--max-http-header-size` or the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3749-3764, http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can give only one of `cost` and `N`. There is a related memory limit: it is an error when roughly `128 * N * r > maxmem` (default `maxmem` is 32 MiB).
Sources: crypto.md:5130-5170, crypto.md:5242-5247

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects).
Sources: stream.md:3464-3468, stream.md:3973-3978

## na-09
Answer: By default it uses round-robin (`SCHED_RR`) on every OS except Windows. On Windows the default leaves distribution to the OS (`SCHED_NONE`), until libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). It is effectively fixed once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2429

## na-11
Answer: `'ax'` opens for appending but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag may not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2260

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` for promises. It returns an array of CAA records, for example `{critical, issue/iodef}`.
Sources: dns.md:600-615, dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:388-399

## na-15
Answer: `'iso-8859-2'` (this is in the table for full ICU data).
Sources: util.md:1988-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the pool only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size. A later passage in the same section says "less than or equal to" half. The default `Buffer.poolSize` is 8192 bytes, and you can change it. `Buffer.alloc` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins: when it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. You cannot pass V8 options like `--max-old-space-size` through the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1180-1182

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback is inconsistent with other Node callbacks (it gets only a boolean, no `err`).
Sources: fs.md:2728-2782

## na-19
Answer: With the CLI (`--test-concurrency`), the default is `os.availableParallelism() - 1` files at once. If isolation is `'none'`, the flag is ignored and concurrency is 1. The `run()` API is different: `concurrency` defaults to `false` (one file at a time), and `true` means `os.availableParallelism() - 1`.
Sources: cli.md:2283-2286, test.md:1271-1297

## na-20
Answer: No. The suffix match is case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documentation does not mention GraphQL or MongoDB anywhere.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documentation does not mention Kubernetes or PostgreSQL anywhere.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs describe what happens when the `server.maxConnections` threshold is reached: the connection is closed, or in cluster mode it is routed to another worker unless `dropMaxConnection` is true, and a `'drop'` event is emitted. They give no default value.
Sources: net.md:307-317, net.md:612-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` client. The closest material is an example that handles the HTTP `'upgrade'` event by writing a raw 101 handshake, and an HTTP/2 extended CONNECT setting (`enableConnectProtocol`) that can be used to bootstrap protocols such as WebSockets.
Sources: http.md:4229-4236, http.md:716-767, http2.md:3731-3763

## na-25
Answer: NOT DOCUMENTED. The docs give limits for headers (16 KiB) and for requests per socket (`maxRequestsPerSocket`, default 0 = no limit), but no default limit on request body size.
Sources: http.md:3757-3764, http.md:1882-1891