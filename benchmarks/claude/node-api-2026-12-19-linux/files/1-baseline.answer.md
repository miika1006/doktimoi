## na-01
Answer: By default an `EventEmitter` prints a warning once more than 10 listeners are added for a single event. It is not a hard cap. Node still adds the extra listeners, but it writes a "possible EventEmitter memory leak" trace warning to stderr. That warning is a `MaxListenersExceededWarning` with `emitter`, `type` and `count` properties. You can raise the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1018-1022, events.md:1150-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, Node sets it to 1. Non-integer delays are truncated to an integer.
Sources: timers.md:242-243, timers.md:275-276

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response before it destroys the socket. A value of `0` turns the keep-alive timeout off. A change only affects new connections.
Sources: http.md:1913-1933

## na-05
Answer: The default is 16 KiB (16384 bytes). It changed in v13.13.0, when the default went up from 8 KiB to 16 KiB. You can change it with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. `http.maxHeaderSize` is a read-only property.
Sources: cli.md:1594-1606, http.md:3749-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`; you may give only one of the two) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5157-5164, crypto.md:5243-5247

## na-07
Answer: Exit code 9, Invalid Argument. Node uses it when you pass an unknown option, or an option that needs a value without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns these defaults.
Sources: stream.md:3456-3468, stream.md:3600, stream.md:3976

## na-09
Answer: By default the primary process accepts connections and hands them to workers round-robin (`SCHED_RR`), with some logic to avoid overloading a worker. This is not the same on every OS: Windows is the exception. The alternative is `SCHED_NONE`, where workers accept connections directly from a shared socket and the OS decides who gets them. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is fixed once the first worker spawns or `setupPrimary()` is called.
Sources: cluster.md:98-115, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so it throws an error on unknown arguments and on arguments that don't match the configured `type`. With `strict: false` it does not throw. `allowPositionals` defaults to `false` when `strict` is `true`, and to `true` otherwise.
Sources: util.md:1509-1515

## na-11
Answer: `'ax'`. It works like `'a'` (append) but fails if the path already exists.
Sources: fs.md:8289

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner). On Windows, only `S_IRUSR` and `S_IWUSR` are available.
Sources: fs.md:2254-2258, fs.md:7919-7920, fs.md:7960

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promise API. It resolves `CAA` records, for example `{critical: 0, iodef: ...}` or `{critical: 128, issue: ...}`. You can also call `resolve()` with the record type `'CAA'`.
Sources: dns.md:437, dns.md:606-615, dns.md:1199, dns.md:1303

## na-14
Answer: Port 21. If you set the port to the scheme's default, `port` becomes the empty string.
Sources: url.md:383-397

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1991

## na-16
Answer: `Buffer.allocUnsafe()` takes memory from the pre-allocated pool only when `size` is less than `Buffer.poolSize >>> 1`, i.e. half the pool size rounded down. One sentence in the docs says "less than or equal to half". The pool size `Buffer.poolSize` defaults to 8192 bytes, so the threshold is 4 KiB. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:868, buffer.md:1496-1502

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because other processes may change the file's state between the check and the open, read or write. Open, read or write the file directly instead, and handle the error if the file does not exist. The same advice applies to `fs.access()`.
Sources: fs.md:2754-2758, fs.md:1990-1994

## na-19
Answer: With the test runner CLI and isolation on, the default is `os.availableParallelism() - 1` test files at once, controlled by `--test-concurrency`. It does change when isolation is off (`--experimental-test-isolation=none`): the flag is ignored, files are imported into the runner process, and top-level tests run with a concurrency of one. In the programmatic `run()` API, `concurrency` defaults to `false`, meaning one file at a time; `true` means `availableParallelism() - 1`.
Sources: cli.md:2274-2286, test.md:447-467, test.md:1273-1279

## na-20
Answer: No. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, because the suffix match is case-sensitive even though Windows usually treats file names case-insensitively.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documentation says nothing about GraphQL or MongoDB clients in the built-in modules.
Sources: none (searched all docs for "GraphQL" and "MongoDB" with no matches)

## na-22
Answer: NOT DOCUMENTED. The documentation says nothing about Kubernetes deployment or a PostgreSQL client. The only built-in database module documented is `sqlite.md`.
Sources: none (searched all docs for "Kubernetes" and "PostgreSQL" with no matches)

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` as an integer threshold but give no default. When it is reached, Node closes new connections, or in cluster mode routes them to another worker unless `dropMaxConnection` is `true`. Since v21.0.0, setting it to `0` drops all connections, where it used to mean `Infinity`.
Sources: net.md:601-631, net.md:307-309

## na-24
Answer: NOT DOCUMENTED. The docs only cover a browser-compatible WebSocket client (global `WebSocket`, stable since v22.4.0, can be turned off with `--no-experimental-websocket`). The closest they come to a server is an `http` `'upgrade'` event example that writes a raw `101` handshake and echoes the socket. That example does not implement the WebSocket protocol.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:725-743

## na-25
Answer: NOT DOCUMENTED. The docs give no default maximum request body size for `http.createServer`. The related limits they do document are `maxHeaderSize` (16 KiB default) and a note that you can set `Content-Length` to limit the response body size.
Sources: http.md:3553-3556, http.md:429, errors.md:1709