## na-01
Answer: By default you can register up to 10 listeners for a single event. Adding more prints a trace warning to stderr about a "possible EventEmitter memory leak". The warning is a `MaxListenersExceededWarning` with `emitter`, `type` and `count` properties. This is not a hard limit: the emitter still accepts the extra listeners. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. A change to `defaultMaxListeners` also affects emitters created before it, but `setMaxListeners(n)` takes precedence over it. Setting `defaultMaxListeners` to anything other than a positive number throws a `RangeError`.
Sources: events.md:1150-1182, events.md:1197-1201

## na-02
Answer: The default backlog is 511 (not 512). The operating system decides the actual queue length through sysctl settings, such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds) of inactivity after the last response is written; then the socket is destroyed. New incoming data resets the regular `server.timeout`. A value of 0 turns the keep-alive timeout off. Changing the value only affects new connections. `https.Server` uses the same 5000 ms default.
Sources: http.md:1913-1933, https.md:225-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option or the `maxHeaderSize` option for servers and client requests. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3749-3764, http.md:3838-3841

## na-06
Answer: `cost` (the CPU/memory cost parameter, N) must be a power of two greater than one. The default is 16384. This applies to both `crypto.scrypt` and `crypto.scryptSync`.
Sources: crypto.md:5155-5160, crypto.md:5242-5244

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects). The default was raised in v22.0.0. You can read the default with `stream.getDefaultHighWaterMark()` and change it with `stream.setDefaultHighWaterMark()`. For comparison, `http.OutgoingMessage` uses 16384 when no socket is assigned.
Sources: stream.md:3456-3481, stream.md:3973-3976, http.md:3402-3405

## na-09
Answer: On every platform except Windows, the default is round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across the workers. Windows does not default to round-robin; there, the setting leaves distribution to the operating system (`SCHED_NONE`). With that approach the primary process creates the listen socket and sends it to workers, which accept connections directly. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is fixed once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:98-109, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when an argument does not match its configured `type`. With `strict: false` there is no error.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'` opens for appending but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag `x` (`O_EXCL`) may not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It returns CAA records, for example `[{critical: 0, iodef: 'mailto:pki@example.com'}, {critical: 128, issue: 'pki.example.com'}]`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`, which is listed among the encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the internal pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.alloc()` never uses the pool. `Buffer.poolSize` defaults to 8192 bytes and can be changed.
Sources: buffer.md:832-838, buffer.md:1502-1505

## na-17
Answer: The `--max-old-space-size` command-line argument wins: if it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition: another process can change the file between the check and the `open`/`readFile`/`writeFile` call. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is deprecated; the docs point to `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2754-2782

## na-19
Answer: By default the test runner runs `os.availableParallelism() - 1` test files at once; `--test-concurrency` sets the maximum. Yes, it changes: if `--experimental-test-isolation` is `'none'`, that flag is ignored and concurrency is 1.
Sources: cli.md:2274-2286

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, even though Windows treats the two names as the same file.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears anywhere in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears anywhere in the documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs say `server.maxConnections` is an integer but give no default. When the limit is reached, Node closes the connection, or in cluster mode routes it to another worker unless `dropMaxConnection` is true. Since v21.0.0 a value of 0 drops all connections; before that, 0 meant Infinity.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` (client) implementation, added in v22.5.0, and mention that `closeAllConnections()` does not destroy sockets upgraded to WebSocket. They do not describe a built-in WebSocket server.
Sources: http.md:4229-4236, http.md:1708-1716

## na-25
Answer: NOT DOCUMENTED. The docs give no default request body size limit for `http.createServer`. They only describe header limits (`maxHeaderSize`, 16 KiB) and using `Content-Length` with `strictContentLength` to limit or check outgoing body size.
Sources: http.md:401-435, http.md:3749-3764