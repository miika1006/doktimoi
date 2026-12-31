## na-01
Answer: 10 listeners per event by default. Adding more prints a "possible EventEmitter memory leak" warning (`MaxListenersExceededWarning`) to stderr. It is not a hard limit, as further listeners are still added. Change it per emitter with `emitter.setMaxListeners(n)` (`0` or `Infinity` means unlimited), or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence.
Sources: events.md:1156-1201, events.md:1009-1024

## na-02
Answer: 511 (not 512). The actual queue length is determined by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1` (ms). Non-integer delays are truncated to an integer.
Sources: timers.md:234-248

## na-04
Answer: 5 seconds (`server.keepAliveTimeout` = `5000` ms), counted as inactivity after the last response has been written; the socket is then destroyed. `0` disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1913-1935, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). Yes, it changed: v13.13.0 raised the default from 8 KiB to 16 KiB, and the 8 KiB limit had been set in v11.4.0/v10.15.0. It is configurable with `--max-http-header-size`, or per server or client request with `maxHeaderSize`.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3553-3556, errors.md:3287-3302

## na-06
Answer: `cost` (alias `N`; only one of the two may be specified) must be a power of two greater than one. The default is `16384`. It is also bounded by memory: it is an error when approximately `128 * N * r > maxmem` (default `maxmem` is `32 * 1024 * 1024`).
Sources: crypto.md:5158-5167

## na-07
Answer: Exit code `9` (Invalid Argument): either an unknown option was specified, or an option requiring a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default is `65536` bytes (64 KiB). Object mode differs: its default is `16` (objects). The defaults can be read with `stream.getDefaultHighWaterMark(objectMode)` and changed with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3456-3481

## na-09
Answer: Round-robin (`cluster.SCHED_RR`) is the default on every OS except Windows: the primary process accepts connections and distributes them across the workers. On Windows this is not the default; the alternative policy, `SCHED_NONE`, leaves distribution to the operating system. Override it with `cluster.schedulingPolicy` (before the first worker is spawned or `.setupPrimary()` is called) or `NODE_CLUSTER_SCHED_POLICY` (`'rr'` or `'none'`).
Sources: cluster.md:98-105, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, no error is thrown for unknown arguments.
Sources: util.md:1509-1512, errors.md:2418-2427

## na-11
Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag might not work with network file systems.
Sources: fs.md:8281-8294, fs.md:8337-8340

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`, write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:592-615, dns.md:1293-1307

## na-14
Answer: Port 21. Setting `url.port` to the protocol's default makes the `port` value the empty string (`''`).
Sources: url.md:381-398

## na-15
Answer: `'iso-8859-2'`. This encoding is listed as supported by default with full ICU data; it is not in the lists for `small-icu` builds or builds with ICU disabled.
Sources: util.md:1986-1991, util.md:2027-2040

## na-16
Answer: It uses the pool when the requested size is below half of `Buffer.poolSize`. The default pool size is `8192` bytes, so the threshold is 4 KiB. The docs disagree on the exact boundary: some passages say "less than" `Buffer.poolSize >>> 1`, others "less than or equal to half". `Buffer.allocUnsafeSlow()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:867-872, buffer.md:1496-1502, buffer.md:5479-5483

## na-17
Answer: The command-line flag wins: if `--max-old-space-size` is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1180-1182

## na-18
Answer: It introduces a race condition, because other processes may change the file's state between the two calls. Instead, open/read/write the file directly and handle the error raised if it does not exist. `fs.exists()` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback is inconsistent with other Node.js callbacks because it takes only a boolean and no `err`.
Sources: fs.md:2728-2758

## na-19
Answer: On the command line, `--test-concurrency` defaults to `os.availableParallelism() - 1` files. Yes, it changes: with `--experimental-test-isolation` set to `'none'`, the flag is ignored and concurrency is one. The programmatic `run()` API differs: its `concurrency` defaults to `false`, meaning one file at a time.
Sources: cli.md:2283-2286, test.md:460-463, test.md:1274-1280

## na-20
Answer: No. `path.basename` treats the suffix as case-sensitive even on Windows: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:94-106

## na-21
Answer: NOT DOCUMENTED. The documents mention neither GraphQL nor MongoDB; they only cover general-purpose modules such as `node:http` and `node:net`.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents mention neither Kubernetes nor PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` only as an integer, with the behaviour at the threshold (connections are closed, or routed to another worker in cluster mode) and that since v21.0.0 `0` drops all incoming connections (previously interpreted as `Infinity`), but state no default.
Sources: net.md:601-621, net.md:307-309

## na-24
Answer: NOT DOCUMENTED. The docs describe only a browser-compatible `WebSocket` implementation (global and `http.WebSocket`) and generic HTTP `'upgrade'` handling, not how to create a WebSocket server.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:706-725

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options state a header size limit (`maxHeaderSize`, 16 KiB) and a time limit for receiving the entire request (`requestTimeout`, 300000 ms), but no maximum body size.
Sources: http.md:3517-3577