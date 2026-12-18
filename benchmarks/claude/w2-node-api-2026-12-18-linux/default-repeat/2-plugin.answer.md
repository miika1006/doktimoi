## na-01
Answer: By default an EventEmitter prints a warning once more than 10 listeners are added for a single event. This is not a hard cap. Node still adds the extra listeners, but it writes a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`; `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a RangeError is thrown. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1156-1180

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-430

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds) of inactivity after the last response is written; then the socket is destroyed. A value of 0 disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1919-1933, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). It changed in v13.13.0, which raised the default from 8 KiB to 16 KiB. You can set it with `--max-http-header-size` or override it per server or request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. Only one of `cost` and `N` may be specified.
Sources: crypto.md:5242-5248, crypto.md:5155-5174

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was specified, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. The default was raised in v22.0.0 ("bump default highWaterMark").
Sources: stream.md:3464-3468, stream.md:3945-3978, stream.md:3597-3600

## na-09
Answer: The default is round-robin: the primary process accepts connections and distributes them across the workers, with some built-in logic to avoid overloading a worker. It is not the same on every OS. Round-robin is the default on all platforms except Windows. The other approach has the primary create the listen socket and send it to the workers, which then accept connections directly.
Sources: cluster.md:98-109

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1494-1533, errors.md:2426-2429

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag may not work on network file systems.
Sources: fs.md:8286-8296, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2260

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` for promises.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `port` becomes an empty string.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This comes from the table of encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `allocUnsafe` uses the pre-allocated pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). Another passage says "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. You also cannot pass `--max-old-space-size` through the Worker's `execArgv`, because V8 options are not supported there.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1183

## na-18
Answer: It creates a race condition, because other processes can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; the docs point to `fs.stat()` or `fs.access()`.
Sources: fs.md:2728, fs.md:2754-2782

## na-19
Answer: The CLI runs `os.availableParallelism() - 1` test files at once by default (`--test-concurrency`). Yes, it changes: with `--experimental-test-isolation=none` the flag is ignored and concurrency is one. The programmatic `run()` API is different: its `concurrency` option defaults to `false` (one file at a time), and `true` means `os.availableParallelism() - 1`.
Sources: cli.md:2283-2286, test.md:1271-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears anywhere in the documentation.
Sources: none (index-wide search found no matches)

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears anywhere in the documentation.
Sources: none (index-wide search found no matches)

## na-23
Answer: NOT DOCUMENTED. The docs give no default value; they only say that new connections are closed (or, in cluster mode, routed to another worker) once the threshold is reached, and that since v21.0.0 a value of 0 drops all connections instead of meaning Infinity.
Sources: net.md:601-621, net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The docs describe only a browser-compatible `WebSocket` client and an example that handles the HTTP `'upgrade'` event with a hand-written handshake and an echo, not a WebSocket server API.
Sources: http.md:4236, http.md:769-808, http2.md:3731-3733

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` docs set no default request body size limit; the only size limits they mention are `maxHeaderSize` (16 KiB) for headers and the `Content-Length` header for limiting a response body.
Sources: http.md:3478-3559, http.md:401-435