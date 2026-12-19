I found answers for 20 of the 25 questions. The other five (na-21 to na-25) are not covered by the documentation; for each I say what the documents do mention.

## na-01
Answer: An `EventEmitter` prints a warning once more than 10 listeners are added for a single event. This is not a hard cap: more listeners are still added, but a trace warning about a "possible EventEmitter memory leak" (`MaxListenersExceededWarning`) goes to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`; `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. `setMaxListeners` takes precedence over the default.
Sources: events.md:1018-1022, events.md:1150-1172, events.md:1201

## na-02
Answer: 511 (not 512). The OS decides the real queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: A delay larger than 2147483647 or smaller than 1 is set to 1. Non-integer delays are truncated to an integer.
Sources: timers.md:240-243, timers.md:273-276

## na-04
Answer: 5000 ms (5 seconds) by default (`server.keepAliveTimeout`). Setting it to `0` turns the keep-alive timeout off. Changing the value only affects new connections.
Sources: http.md:1913-1933

## na-05
Answer: 16 KiB by default. You can change it with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. Only one of `cost` and `N` may be given. It also has to satisfy `maxmem`: it is an error when roughly `128 * N * r > maxmem`, and `maxmem` defaults to 32 × 1024 × 1024.
Sources: crypto.md:5155-5167

## na-07
Answer: Exit code `9` (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: 65536 bytes (64 KiB) by default. Object mode differs: its default is 16 objects.
Sources: stream.md:3456-3468, stream.md:3600, stream.md:3976

## na-09
Answer: By default it uses round-robin (`SCHED_RR`): the primary process accepts connections and hands them to workers in turn. It is not the same on every OS. Windows is the exception and leaves distribution to the operating system (`SCHED_NONE`): the primary creates the listen socket and the workers accept connections directly. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:98-115, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, which throws an error on unknown arguments or on arguments that don't match the configured `type`. Set `strict: false` to stop this.
Sources: util.md:1509-1512

## na-11
Answer: `'ax'`. It works like `'a'` (append) but fails if the path exists.
Sources: fs.md:8289

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`.
Sources: fs.md:2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` for promises. It is also available as `resolver.resolveCaa()`.
Sources: dns.md:437, dns.md:592-615, dns.md:1293-1303

## na-14
Answer: 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1991

## na-16
Answer: The pool is used only when `size` is less than `Buffer.poolSize >>> 1`, i.e. half the pool size rounded down. Elsewhere the same page says "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes, so the cut-off is 4 KiB. The value can be changed. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:868, buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins. When that command-line option is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1182

## na-18
Answer: It creates a race condition. Another process can change the file's state between the check and the `open`/`readFile`/`writeFile` call. Open or read the file directly and handle the error if it doesn't exist. The docs also recommend `fs.access()` over `fs.exists()` because `fs.exists()`'s callback breaks the usual error-first pattern.
Sources: fs.md:2745-2758

## na-19
Answer: With isolation on, the default is `os.availableParallelism() - 1` test files at once, each in its own child process, controlled by `--test-concurrency`. With isolation off (`--experimental-test-isolation=none`), the flag is ignored and concurrency is one: all files are loaded into the runner process and the top-level tests run one at a time. Separately, the `run()` API's `concurrency` option defaults to `false` (one file at a time).
Sources: cli.md:2274-2286, test.md:447-465, test.md:1273-1279

## na-20
Answer: No. The suffix is matched case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, even though Windows treats the two names as the same file.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents don't mention GraphQL or MongoDB anywhere; the closest thing is the global browser-compatible `fetch()`.
Sources: grep across all docs/*.md; globals.md:509

## na-22
Answer: NOT DOCUMENTED. The documents don't mention Kubernetes or PostgreSQL; the only built-in database module covered is `node:sqlite`.
Sources: grep across all docs/*.md; sqlite.md (existence only)

## na-23
Answer: NOT DOCUMENTED. `server.maxConnections` is listed only as an `{integer}` with no default. The docs say what happens at the threshold (the connection is closed, or in cluster mode sent to another worker unless `server.dropMaxConnection` is `true`), and that since v21.0.0 a value of `0` drops all connections instead of meaning `Infinity`.
Sources: net.md:601-631, net.md:307-309

## na-24
Answer: NOT DOCUMENTED. The documents describe only a browser-compatible global `WebSocket` client. The closest building block is the `http` server's `'upgrade'` event, which hands you the raw socket when a client asks to switch protocols; there is no built-in WebSocket server.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:1637-1662

## na-25
Answer: NOT DOCUMENTED. The documents give no default limit on request body size; the only built-in size limit described is for headers (`maxHeaderSize`, 16 KiB by default).
Sources: http.md (grep for body size/413/maxBodySize), http.md:3749-3764