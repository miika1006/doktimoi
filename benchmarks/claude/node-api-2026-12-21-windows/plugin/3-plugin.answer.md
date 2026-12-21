## na-01
Answer: The default is 10 listeners per event. Going over it is not a hard cap. Node still adds the extra listeners but prints a "possible EventEmitter memory leak" trace warning to stderr (a `MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, but `setMaxListeners` takes precedence over it.
Sources: events.md:1015-1024, events.md:1156-1201

## na-02
Answer: 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds) of inactivity after the last response is written, and then the socket is destroyed. If new data arrives first, the regular `server.timeout` restarts. A value of 0 turns the keep-alive timeout off. Changing the value only affects new connections.
Sources: http.md:1919-1933, http.md:3548-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. The documents do not say whether this default ever changed.
Sources: http.md:3757-3764, http.md:3553-3559, cli.md:1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can give only one of `cost` and `N`.
Sources: crypto.md:5242-5247 (same text for crypto.scrypt at crypto.md:5159-5160)

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4363

## na-08
Answer: 65536 bytes (64 KiB). Object mode differs: its default is 16 objects.
Sources: stream.md:3464-3468, stream.md:3973-3978

## na-09
Answer: It uses round-robin: the primary process accepts connections and hands them to the workers in turn. This is the default on every platform except Windows. The other method is for the primary to share the listen socket so that workers accept connections directly, but that tends to spread the load very unevenly.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'` (append, but fails if the path exists). `'ax+'` does the same for reading and appending. The exclusive flag may not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`.
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:388-405

## na-15
Answer: `'iso-8859-2'`. This is listed under the encodings supported with full ICU data.
Sources: util.md:1986-1992

## na-16
Answer: Only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size rounded down. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins: if that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1185

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open. Open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback is unusual: it takes only one boolean argument and no `err`. Use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2737-2782

## na-19
Answer: With the CLI, the default is `os.availableParallelism() - 1` files at once. If isolation is `'none'`, `--test-concurrency` is ignored and only one file runs at a time. The `run()` API is different: `concurrency` defaults to `false` (one file at a time), and `true` means `os.availableParallelism() - 1`.
Sources: cli.md:2283-2286, test.md:1271-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL. "Deploy" appears only in passing: Corepack's offline workflow (preparing a deploy image) and HTTP timeouts for servers deployed without a reverse proxy.
Sources: corepack.md:92-100, http.md:1839-1849

## na-23
Answer: NOT DOCUMENTED. The documents give the type (integer) and what happens at the threshold: outside cluster mode the connection is closed, and in cluster mode it is routed to another worker unless `server.dropMaxConnection` is `true`. They do not state a default value.
Sources: net.md:612-631, net.md:307-317

## na-24
Answer: NOT DOCUMENTED. There is no built-in WebSocket server API in the documents. They describe `WebSocket` only as a browser-compatible implementation. The only server-side material is an example that handles the HTTP server's `'upgrade'` event, writes a "101 Web Socket Protocol Handshake" response by hand, and pipes the socket back to itself.
Sources: http.md:4229-4236, http.md:712-808

## na-25
Answer: NOT DOCUMENTED. The documents give no default limit on request body size. The related limits they do document are `maxHeaderSize` (16 KiB), `server.requestTimeout` (300000 ms) and `headersTimeout`.
Sources: http.md:3517-3577, http.md:1839-1849, http.md:3757-3764