## na-01
Answer: 10 listeners per event by default. This is a soft limit. Adding more triggers a possible memory leak warning on stderr, but Node still accepts them. Use `emitter.setMaxListeners(n)` to change it, or `0` or `Infinity` for unlimited listeners.
Sources: events.md:1156-1182, events.md:1015-1024

## na-02
Answer: 511 pending connections by default. The operating system determines the actual queue length through its settings.
Sources: net.md:419-438

## na-03
Answer: Delays greater than 2,147,483,647 ms or less than 1 ms are reset to 1 ms. Non-integer delays are truncated to integers.
Sources: timers.md:239-248

## na-04
Answer: 5,000 ms (5 seconds) of inactivity after the server finishes writing the last response.
Sources: http.md:3517-3577

## na-05
Answer: 16 KiB (16,384 bytes). Node.js v13.13.0 increased the default from 8 KiB to 16 KiB. It can be overridden using `--max-http-header-size` or `maxHeaderSize`.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3553-3568

## na-06
Answer: `cost` must be a power of two greater than 1. The default is `16384`. Its alias is `N`, and only one of the two may be specified.
Sources: crypto.md:5158-5163

## na-07
Answer: Exit status `9` (Invalid Argument). This also applies when an option requiring a value is supplied without one.
Sources: process.md:4352-4361

## na-08
Answer: The default `highWaterMark` is 65,536 bytes (64 KiB), or 16 objects in object mode.
Sources: stream.md:3464-3468

## na-09
Answer: On all platforms except Windows, the primary process accepts connections and distributes them round-robin among workers, with safeguards against overloading workers. On Windows, workers accept connections directly from a shared listening socket.
Sources: cluster.md:98-99, cluster.md:100-116

## na-10
Answer: Yes. `strict` defaults to `true`, so an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Set `strict: false` to allow unknown options.
Sources: util.md:1500-1518, errors.md:2418-2429

## na-11
Answer: `'ax'` appends and fails if the path already exists. Use `'ax+'` if reading is also required.
Sources: fs.md:8286-8297

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`).
Sources: fs.md:2254-2258

## na-13
Answer: `dns.resolveCaa(hostname, callback)` returns CAA records through its callback. The promise-based equivalent is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:592-615, dns.md:1293-1307

## na-14
Answer: Port `21`. Setting the FTP URL to its default port makes the `port` property an empty string.
Sources: url.md:381-386, url.md:391-398

## na-15
Answer: `iso-8859-2`, supported by default with full ICU data.
Sources: util.md:1986-1992

## na-16
Answer: The shared pool defaults to 8,192 bytes (8 KiB). `Buffer.allocUnsafe()` uses it for sizes below `Buffer.poolSize >>> 1` (4,096 bytes by default). The documentation is inconsistent at exactly half the pool size, with another passage including that boundary.
Sources: buffer.md:826-838, buffer.md:1496-1502, buffer.md:5479-5483

## na-17
Answer: The command-line flag `--max-old-space-size` overrides the Worker's `resourceLimits.maxOldGenerationSizeMb` setting.
Sources: worker_threads.md:1174-1192

## na-18
Answer: It creates a race condition because another process can change the file between the existence check and the open operation. Open the file directly and handle any resulting error.
Sources: fs.md:2754-2782

## na-19
Answer: The CLI defaults to `os.availableParallelism() - 1` concurrent test files. With `--experimental-test-isolation=none`, concurrency is one and `--test-concurrency` is ignored. The programmatic `run()` API separately defaults to one file at a time.
Sources: cli.md:2283-2286, test.md:449-467, test.md:1271-1281

## na-20
Answer: No. Suffix matching is case-sensitive even on Windows, so removing `.html` from `foo.HTML` returns `foo.HTML`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The supplied documentation contains no references to GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The supplied documentation contains no references to Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documentation explains what happens when `server.maxConnections` is reached and says that setting it to `0` drops all incoming connections since v21.0.0, but gives no default value.
Sources: net.md:601-621, net.md:629-631, net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The documentation describes a browser-compatible `WebSocket` implementation and demonstrates an HTTP `'upgrade'` handshake with a socket echo, but does not document a complete built-in WebSocket server implementation.
Sources: http.md:4229-4236, http.md:716-740, http.md:769-808

## na-25
Answer: NOT DOCUMENTED. The `http.createServer()` options specify a default request header limit of 16 KiB and a request timeout of 300,000 ms, but give no maximum request body size.
Sources: http.md:3517-3577