## na-01
Answer: By default, up to 10 listeners can be registered for a single event. It is not a hard cap. Node still lets you add more listeners, but it writes a "possible EventEmitter memory leak" warning (`MaxListenersExceededWarning`) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`; `setMaxListeners` takes precedence. A value that is not a positive number throws a `RangeError`.
Sources: events.md:1156-1201

## na-02
Answer: The default `backlog` is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it has finished writing the last response, before it destroys the socket.
Sources: http.md:3548-3552; https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3757-3764; http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5159-5165; crypto.md:5242-5247

## na-07
Answer: Exit code `9` (Invalid Argument). It means an unknown option was given, or an option that requires a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects.
Sources: stream.md:3464-3468; stream.md:3973-3978

## na-09
Answer: By default it uses round-robin (`SCHED_RR`), but not on Windows. Windows leaves distribution to the operating system (`SCHED_NONE`). You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, with the default `strict: true`. It throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` when an argument is not configured in `options`. With `strict: false` it does not throw.
Sources: util.md:1509-1512; errors.md:2426-2429

## na-11
Answer: `'ax'` (like `'a'`, but fails if the path exists). `'ax+'` does the same for reading and appending. The exclusive flag may not work with network file systems.
Sources: fs.md:8286-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner). On Windows only the write permission can be changed.
Sources: fs.md:2250-2265; fs.md:2293-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both return CAA records such as `{critical: 0, iodef: ...}` and `{critical: 128, issue: ...}`.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21. If the port is an empty string, it depends on the scheme, and for "ftp" that is 21.
Sources: url.md:388-399

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases.
Sources: util.md:1988-1991

## na-16
Answer: `Buffer.poolSize` defaults to 8192 bytes. `allocUnsafe` takes memory from the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). The same document elsewhere says "less than or equal to half". `Buffer.alloc` never uses the pool.
Sources: buffer.md:826-838; buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the worker's own `execArgv`.
Sources: worker_threads.md:1175-1182; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback has a non-standard signature with no `err` argument.
Sources: fs.md:2728; fs.md:2745-2758

## na-19
Answer: By default, `os.availableParallelism() - 1` files run at the same time (controlled by `--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is set to `'none'`, the flag is ignored and concurrency is one.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` matches the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. A search for GraphQL and MongoDB found no match in any document.
Sources: none

## na-22
Answer: NOT DOCUMENTED. A search for Kubernetes and PostgreSQL found no match in any document.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents do not give a default value. They only say that since v21.0.0, setting `maxConnections` to `0` drops all incoming connections (it used to mean `Infinity`), and they describe what happens when the threshold is reached (the connection is closed, or in cluster mode routed to another worker).
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The documents describe only a browser-compatible `WebSocket` client (added in v22.5.0), an `'upgrade'` event example that writes a 101 handshake by hand on a raw socket, and HTTP/2 extended CONNECT for tunneling protocols such as WebSockets. None of these is a built-in WebSocket server API.
Sources: http.md:4229-4236; http.md:716-767; http2.md:3731-3763

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options list no body size limit. They only cover header size (`maxHeaderSize`, default 16384) and timeouts such as `requestTimeout` (default 300000).
Sources: http.md:3517-3577