## na-01
Answer: The default is 10 listeners per event. Adding more than that makes Node print a "possible EventEmitter memory leak" warning to stderr. It is not a hard cap: the extra listeners are still added. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1150-1189

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are cut down to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds), set by `server.keepAliveTimeout` or the `keepAliveTimeout` option of `http.createServer`. A value of 0 turns off the keep-alive timeout. Changing the value only affects new connections, not existing ones.
Sources: http.md:1913-1933, http.md:3548-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3749-3764, http.md:3553-3556

## na-06
Answer: `cost` (also called `N`; only one of the two may be given) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5155-5162, crypto.md:5242-5247

## na-07
Answer: Exit code 9, "Invalid Argument". Node uses it when an unknown option is given, or when an option that needs a value gets none.
Sources: process.md:4352-4355

## na-08
Answer: 65536 bytes (64 KiB) by default. Object mode is different: the default there is 16 (objects).
Sources: stream.md:3464-3468, stream.md:3973-3978

## na-09
Answer: By default it uses round-robin (`cluster.SCHED_RR`) on every OS except Windows. On Windows the default leaves distribution to the operating system (`SCHED_NONE`). You can set the policy with `cluster.schedulingPolicy` or with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is fixed once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. If you set `strict: false`, it does not throw.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8286-8297

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`. This is listed under the encodings supported with full ICU data.
Sources: util.md:1986-1993

## na-16
Answer: `Buffer.allocUnsafe()` uses the pool only when the size is less than `Buffer.poolSize >>> 1`, that is, half the pool size rounded down. The pool size (`Buffer.poolSize`) defaults to 8192 bytes, and you can change it. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. You also cannot pass V8 options like `--max-old-space-size` to a Worker through `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1185

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback does not follow the usual Node signature (it gets only a boolean, no error).
Sources: fs.md:2728-2760

## na-19
Answer: By default, `os.availableParallelism() - 1` test files run at once (this is what `--test-concurrency` controls). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears in the documents. The only deployment-related text is about preparing a deploy image with `corepack pack` for offline environments.
Sources: corepack.md:92-100

## na-23
Answer: NOT DOCUMENTED. The documents give no default for `maxConnections`. They only say what happens at the threshold: outside cluster mode the connection is closed and a `'drop'` event is emitted. In cluster mode the connection is routed to another worker, unless `server.dropMaxConnection` is `true`.
Sources: net.md:612-621, net.md:629-631, net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The documents do not describe a built-in WebSocket server. `node:http` only provides a browser-compatible `WebSocket` client (added in v22.5.0). There is also an example that handles the HTTP `'upgrade'` event on an `http.createServer` server: it writes a 101 handshake response by hand and echoes the socket.
Sources: http.md:4229-4236, http.md:716-767

## na-25
Answer: NOT DOCUMENTED. The documents give no default limit on request body size. Related limits that are documented: headers max out at 16 KiB, `server.requestTimeout` is 300000 ms, and `server.maxRequestsPerSocket` is 0 (no limit).
Sources: http.md:3553-3556, http.md:1839-1849, http.md:1882-1891