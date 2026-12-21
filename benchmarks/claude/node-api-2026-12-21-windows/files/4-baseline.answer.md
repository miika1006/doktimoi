## na-01
Answer: The default is 10 listeners per event. It is not a hard cap: Node still adds more listeners but prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)` or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence over the global one, and a value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1172

## na-02
Answer: The default `backlog` is 511 (not 512). The OS decides the actual queue length through settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1`. Non-integer delays are truncated to an integer.
Sources: timers.md:240-243

## na-04
Answer: `server.keepAliveTimeout` defaults to `5000` ms (5 seconds). This is how long the server waits for more data after writing the last response before destroying the socket. If new data arrives first, the regular `server.timeout` is reset instead.
Sources: http.md:1913-1925, http.md:3548-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). It changed in v13.13.0, when it went from 8 KiB to 16 KiB. You can change it with the `--max-http-header-size` option or override it per server or request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3749-3764

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is `16384`. You may give only one of `cost` or `N`. It is an error when roughly `128 * N * r > maxmem`; `maxmem` defaults to 32 MiB.
Sources: crypto.md:5159-5167

## na-07
Answer: Exit code `9` (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default is `65536` (64 KiB). Object mode differs: its default is `16` objects.
Sources: stream.md:3464-3468

## na-09
Answer: The default is `cluster.SCHED_RR` (round-robin) on every OS except Windows, where it is left to the operating system (`SCHED_NONE`). Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance cost. The policy is effectively fixed once the first worker is spawned or `.setupPrimary()` is called, whichever comes first.
Sources: cluster.md:885-892

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an error is thrown for unknown arguments and for arguments that do not match the configured `type`. Set `strict: false` to allow them.
Sources: util.md:1509-1512

## na-11
Answer: `'ax'` works like `'a'` but fails if the path exists. `'ax+'` does the same for `'a+'` (read and append).
Sources: fs.md:8289-8294

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner). On Windows, only `S_IRUSR` and `S_IWUSR` are available.
Sources: fs.md:2257, fs.md:7960

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, which also exists as `dnsPromises.resolveCaa(hostname)` and `resolver.resolveCaa()`. It corresponds to the `'CAA'` record type.
Sources: dns.md:437, dns.md:592, dns.md:1293

## na-14
Answer: Port 21.
Sources: url.md:393

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` takes memory from the pool only for small sizes, and the pool is `Buffer.poolSize`, which defaults to `8192` bytes. The documents give two slightly different thresholds: one passage says `size` must be less than `Buffer.poolSize >>> 1` (4 KiB by default), and another says less than or equal to half of `Buffer.poolSize`. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:868, buffer.md:1496-1502, buffer.md:5481

## na-17
Answer: `--max-old-space-size` wins: if it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Open, read or write the file directly and handle the error if it does not exist.
Sources: fs.md:2754-2758

## na-19
Answer: By default, the test runner CLI runs `os.availableParallelism() - 1` test files at once, and `--test-concurrency` changes that. If `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2274-2286, test.md:448-466

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, even though Windows treats the two names as the same file.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB clients in the built-in modules.
Sources: grep across all docs (*.md) for "GraphQL" and "MongoDB" (no matches)

## na-22
Answer: NOT DOCUMENTED. The documents do not cover Kubernetes deployment or a PostgreSQL client; the only built-in database module documented is `sqlite`.
Sources: grep across all docs (*.md) for "Kubernetes", "PostgreSQL" and "Postgres" (no matches)

## na-23
Answer: NOT DOCUMENTED. The documents give the type (`{integer}`) and say that since v21.0.0 a value of `0` drops all incoming connections (before that, `0` meant `Infinity`), but they state no default.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The documents describe only a browser-compatible `WebSocket` client (global, or disabled with `--no-experimental-websocket`) and HTTP `'upgrade'` handling examples, not a built-in WebSocket server.
Sources: http.md:4229-4236, globals.md:1150-1168, http.md:738-795, cli.md:1718-1724

## na-25
Answer: NOT DOCUMENTED. The documents give no default request body size limit; they document only the 16 KiB header limit (`maxHeaderSize`) and timeouts such as `headersTimeout` (60000 ms).
Sources: http.md:3517-3556, http.md:3749-3764