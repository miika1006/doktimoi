## na-01
Answer: By default you can register up to 10 listeners for a single event. It is not a hard cap. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" warning to stderr (a `MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence, or for all emitters with `events.defaultMaxListeners`. That property must be a positive number, or a `RangeError` is thrown.
Sources: events.md:1150-1175, events.md:1201

## na-02
Answer: The default `backlog` is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:418-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:236-243 (setTimeout says the same at timers.md:268-276)

## na-04
Answer: 5000 ms (5 seconds), counted after the server finishes writing the last response. Set `server.keepAliveTimeout` or the `keepAliveTimeout` option of `createServer` to change it. A value of 0 disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1913-1934, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3749-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can specify only one of `cost` or `N`.
Sources: crypto.md:5155-5165, crypto.md:5243-5247

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode is different: the default there is 16 objects. The 64 KiB default was raised in v22.0.0. You can read or change the defaults with `stream.getDefaultHighWaterMark()` and `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481, stream.md:3570-3600, stream.md:3976

## na-09
Answer: It uses round-robin (`SCHED_RR`). The primary process accepts connections and hands them to workers in turn, with some logic to avoid overloading a worker. This is the default on every OS except Windows, where distribution is left to the operating system (`SCHED_NONE`). You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:100-106, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an error is thrown for unknown arguments or for values that don't match the configured `type`. With `strict: false` it does not throw. `allowPositionals` defaults to `false` when `strict` is true and to `true` otherwise.
Sources: util.md:1509-1515

## na-11
Answer: `'ax'`: like `'a'` (append), but it fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8289-8294

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2248-2258, fs.md:7919

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`, and you can also use `resolve()` with record type `'CAA'`.
Sources: dns.md:437, dns.md:592, dns.md:1293

## na-14
Answer: Port 21.
Sources: url.md:385-396

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1991

## na-16
Answer: The pool is `Buffer.poolSize`, which defaults to 8192 bytes. `Buffer.allocUnsafe(size)` uses the pool when `size` is no more than half of `Buffer.poolSize` (`Buffer.poolSize >>> 1`, which is 4 KiB by default). The docs disagree on the exact edge: one passage says "less than" half and another says "less than or equal to" half. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:868, buffer.md:1496-1505, buffer.md:5481

## na-17
Answer: `--max-old-space-size` wins. If it is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open/read/write. Instead, open, read or write the file directly and handle the error if it doesn't exist. Only check for existence when you won't use the file directly. To check without using the file afterwards, `fs.access()` is recommended.
Sources: fs.md:2753-2757, fs.md:2857-2862, fs.md:4364-4370

## na-19
Answer: By default the CLI runs `os.availableParallelism() - 1` test files at once, controlled by `--test-concurrency`. Yes, it changes without isolation: with `--experimental-test-isolation=none` the flag is ignored and concurrency is 1. All files are loaded into the runner process and top-level tests run one at a time. The programmatic `run()` option `concurrency` defaults to `false`, which means one file at a time.
Sources: cli.md:2274-2286, test.md:448-466, test.md:1273-1279

## na-20
Answer: No. `basename` compares the extension case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, even though Windows treats the file names as the same.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documentation does not mention GraphQL or MongoDB clients in any built-in module.
Sources: none (searched the whole corpus for GraphQL/MongoDB; no matches)

## na-22
Answer: NOT DOCUMENTED. The documentation does not mention Kubernetes deployment or PostgreSQL support; the only database module documented is `node:sqlite`.
Sources: none (searched the whole corpus for Kubernetes/PostgreSQL/postgres; no matches)

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` as an integer threshold (at the limit, new connections are closed, or routed to another worker in cluster mode; `0` drops all connections since v21.0.0, it used to mean Infinity), but they give no default value.
Sources: net.md:601-626, net.md:307-309

## na-24
Answer: NOT DOCUMENTED. The docs only describe `WebSocket` as a browser-compatible client global (stable since v22.4.0) and the `http` server `'upgrade'` event, which gives you the raw socket for protocol upgrades; they do not explain how to build a WebSocket server with built-in modules.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:1637-1662

## na-25
Answer: NOT DOCUMENTED. The docs describe limits on header size (16 KiB by default, set with `maxHeaderSize` or `--max-http-header-size`) but no default maximum size for request bodies.
Sources: http.md:3545-3560, http.md:3749-3764, cli.md:1594-1606