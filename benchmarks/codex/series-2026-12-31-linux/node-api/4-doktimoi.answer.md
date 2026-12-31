## na-01
Answer: 10 listeners per event by default. This is a soft limit. Adding more emits a possible memory leak warning to stderr. You can change the limit with `emitter.setMaxListeners(n)` or `events.defaultMaxListeners`.
Sources: events.md:1156-1176

## na-02
Answer: 511 pending connections by default. The operating system determines the actual queue length through its settings.
Sources: net.md:420-423

## na-03
Answer: Delays greater than 2,147,483,647 ms or less than 1 ms are reset to 1 ms. Fractional delays are truncated to integers.
Sources: timers.md:235-248

## na-04
Answer: 5,000 ms (5 seconds) of inactivity after finishing the last response, before destroying the socket.
Sources: http.md:3517-3577

## na-05
Answer: 16 KiB (16,384 bytes). The default increased from 8 KiB to 16 KiB in Node.js v13.13.0. It can be overridden with `--max-http-header-size` or the server’s `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3517-3577

## na-06
Answer: `cost` must be a power of two greater than 1 and defaults to 16,384. Its alias is `N`, and only one may be specified. The memory limit also requires approximately `128 * N * r <= maxmem`.
Sources: crypto.md:5158-5170

## na-07
Answer: Exit code `9` (Invalid Argument). This also applies when an option requiring a value is supplied without one.
Sources: process.md:4352-4361

## na-08
Answer: The general default is 65,536 bytes (64 KiB), or 16 objects in object mode. Specific streams can have different defaults, such as `fs.createWriteStream()` at 16,384 bytes.
Sources: stream.md:3464-3468, fs.md:2665-2691

## na-09
Answer: On all platforms except Windows, the primary process distributes connections round-robin, with adjustments to avoid overloading workers. On Windows, workers accept connections directly from a shared listening socket.
Sources: cluster.md:98-109

## na-10
Answer: Yes. `strict` defaults to `true`, so an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Set `strict: false` to allow unknown options.
Sources: util.md:1498-1518, errors.md:2426-2429

## na-11
Answer: `'ax'` opens for appending and fails if the path exists. Use `'ax+'` if reading is also required. Exclusivity might not work on network file systems.
Sources: fs.md:8281-8300, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2248-2263

## na-13
Answer: `dns.resolveCaa(hostname, callback)` returns CAA records. The promise-based equivalent is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:592-615, dns.md:1293-1307

## na-14
Answer: Port `21`. Explicitly setting the default port makes `url.port` an empty string.
Sources: url.md:382-401

## na-15
Answer: `iso-8859-2`, with full ICU data.
Sources: util.md:1986-1992

## na-16
Answer: `Buffer.allocUnsafe()` may use the shared pool when the requested size is at most half of `Buffer.poolSize`. The pool defaults to 8,192 bytes, giving a threshold of 4,096 bytes.
Sources: buffer.md:1496-1502, buffer.md:5468-5483

## na-17
Answer: The command-line flag `--max-old-space-size` overrides the Worker’s `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1170-1192

## na-18
Answer: It creates a race condition because another process can change the file between the existence check and opening it. Open the file directly and handle any error.
Sources: fs.md:2748-2759

## na-19
Answer: The CLI defaults to `os.availableParallelism() - 1` concurrent test files. With `--experimental-test-isolation=none`, concurrency is one and `--test-concurrency` is ignored. The programmatic `run()` API separately defaults to one file at a time.
Sources: cli.md:2283-2286, test.md:449-467, test.md:1271-1287

## na-20
Answer: No. Suffix matching is case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The supplied documentation contains no GraphQL or MongoDB instructions.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The supplied documentation contains no Kubernetes deployment or PostgreSQL connection instructions.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documentation explains what happens when `maxConnections` is reached and that setting it to `0` drops all incoming connections since v21.0.0, but gives no default value.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The documentation provides an HTTP upgrade and socket echo example, a browser-compatible `WebSocket` implementation, and HTTP/2 tunneling support, but no complete WebSocket server implementation.
Sources: http.md:769-789, http.md:4229-4236, http2.md:3731-3748

## na-25
Answer: NOT DOCUMENTED. The `http.createServer()` options specify a 16 KiB default request-header limit and a 300,000 ms request timeout, but no default maximum request body size.
Sources: http.md:3517-3577