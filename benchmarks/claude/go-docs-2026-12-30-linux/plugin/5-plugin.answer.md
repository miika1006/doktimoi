## go-01
Answer: No, Go has no ternary `?:` operator. Use an `if-else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was used too often to create impenetrably complex expressions; `if-else` is longer but clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels, so that only one goroutine has access to a value at any given time. The approach can be taken too far: a reference count, for instance, may be best done with a mutex around an integer.
Sources: doc/effective_go.html:extracted-lines:1549-1559, doc/faq.md:1297-1312

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map; for a slice, it zeroes all the elements.
Sources: doc/go1.21.md:36-50

## go-04
Answer: No, not since Go 1.22, which creates a new variable for each iteration. Before Go 1.22, every iteration used the same variable, so closures shared it. The workaround was to pass the variable as an argument to the closure or to redeclare it with `v := v` inside the loop.
Sources: doc/faq.md:1444-1518

## go-05
Answer: Since Go 1.25, on Linux, the runtime considers the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs available, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option; the "CPU requests" option is not considered.
- **Updates:** On all OSes, the runtime periodically updates the value if the logical CPU count or the cgroup limit changes.
- **Exceptions:** Both behaviors are disabled if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS` call), or by the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0` respectively.
- **Earlier versions:** The default was the number of logical CPUs available at startup.

Sources: doc/go1.25.md:94-121

## go-06
Answer:
- **Go 1.17:** about 5% faster in benchmarks (and binaries typically about 2% smaller), enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
- **Go 1.18:** expanded to 64-bit ARM (`arm64`), 64-bit PowerPC (`ppc64`, `ppc64le`) and `amd64` on all operating systems. Typical improvements were 10% or more on 64-bit ARM and PowerPC.
- **Go 1.19:** `riscv64` also gained register passing, with typical improvements of 10% or more.

Sources: doc/go1.17.md:373-384, doc/go1.18.md:474-485, doc/go1.19.md:64-67

## go-07
Answer: `0b` or `0B`, e.g. `0b1011` (Go 1.13). Yes, the digits of any number literal can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits or between the literal prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 had only preview support, behind `GOEXPERIMENT=aliastypeparams`. In 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`, a setting slated for removal in Go 1.25. Starting with Go 1.28, declaring a generic type alias requires language version Go 1.24 or later.
Sources: doc/go1.24.md:20-25, doc/go1.23.md:38-41, doc/go1.28.md:110-119

## go-09
Answer: Go 1.19 introduced it, and the environment variable is `GOMEMLIMIT` (equivalent to `runtime/debug.SetMemoryLimit`). The limit is respected even if `GOGC=off`, but small limits (tens of megabytes or less) are less likely to be respected.
Sources: doc/go1.19.md:147-171, doc/gc-guide.html:extracted-lines:139-139

## go-10
Answer: The default is `GOTOOLCHAIN=auto` (shorthand for `local+auto`), set in `$GOROOT/go.env` in standard toolchains. Repackaged toolchains may change it, and if that file is missing or sets no default, `local` is assumed. The `toolchain` directive (e.g. `toolchain go1.21.0`) suggests a minimum toolchain. It only has an effect when the module is the main module and the default toolchain is older than the suggested one. The `go` directive, by contrast, sets the required minimum Go version.
Sources: doc/toolchain.md:52-60, doc/toolchain.md:205-226, ref/mod.md:627-650, doc/go1.21.md:167-176, ref/mod.md:553-562

## go-11
Answer: Yes, since Go 1.21: the `-pgo` build flag defaults to `-pgo=auto`. The `go` command looks for a file named `default.pgo` in the main package's directory and enables PGO if it is present. `-pgo=off` disables PGO, and `-pgo=<path>` uses a specific profile. In Go 1.20, PGO was a preview that had to be enabled with the flag.
Sources: doc/go1.21.md:178-186, doc/go1.21.md:260-267, doc/pgo.md:53-65, doc/go1.20.md:151-162, doc/go1.20.md:280-290

## go-12
Answer: Two idle connections at any given moment. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders vary depending on the DBMS and driver. For example, the `pq` driver for Postgres requires a placeholder like `$1` instead of `?`.
Sources: doc/database/querying.md:59-62, doc/database/querying.md:159-167, doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version (alpha or beta, e.g. `vx.x.x-beta.2`) carries no stability guarantees. Versions with a pre-release suffix are considered unstable and are not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-79, ref/mod.md:130-133, doc/modules/release-workflow.md:97-111

## go-15
Answer: The lexical section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. That list is incomplete compared with the rest of the same reference, which also documents these `go.mod` directives: `toolchain`, `godebug`, `tool` (since Go 1.24) and `ignore` (new in Go 1.25). Together that makes ten.
Sources: ref/mod.md:397-398, ref/mod.md:469-488, ref/mod.md:627-650, ref/mod.md:652-677, ref/mod.md:727-729, ref/mod.md:756-782, doc/go1.25.md:43-47

## go-16
Answer: It tries the next entry in the `GOPROXY` list; if no entries are left, it reports an error.
- **Comma after the proxy URL:** it falls back only after a 404 or 410 response; other errors are terminal.
- **Pipe (`|`) after the proxy URL:** it falls back after any error, including timeouts.
- **Exception:** if modules are found but none contains the requested package, an error is reported.
- **Default:** `https://proxy.golang.org,direct`, so it falls back to a direct connection.

Sources: ref/mod.md:303-326, ref/mod.md:4467-4482, ref/mod.md:3755-3759

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set (goroutine stacks and global pointers) counts, but only as of Go 1.18; previously only the live heap counted. The formula is: new heap memory = (live heap + GC roots) × GOGC / 100.
Sources: doc/gc-guide.html:extracted-lines:97-103, doc/gc-guide.html:extracted-lines:533-541

## go-18
Answer: `go mod init`, followed by the module path. The tutorial uses `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`; the tutorial uses `-fuzz` with the parameter `Fuzz`. By default it runs until a failing input is found or you cancel it (e.g. Ctrl-C). Optional flags:
- `-fuzztime`: total time or number of iterations (default indefinite), e.g. `-fuzztime 10s`.
- `-fuzzminimizetime`: time or iterations per minimization attempt (default 60sec).
- `-parallel`: number of fuzzing processes (default `$GOMAXPROCS`).

Sources: doc/security/fuzz/index.md:181-199, doc/security/fuzz/index.md:95-100, doc/tutorial/fuzz.md:304-319

## go-20
Answer: NOT DOCUMENTED
The documents never mention Django or Ruby on Rails; the nearest material is a tutorial on building a RESTful web service with Go and Gin.
Sources: doc/tutorial/web-service-gin.md:6-35

## go-21
Answer: NOT DOCUMENTED
The documents never mention Terraform or Ansible; the FAQ only notes that cloud infrastructure projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:202-219

## go-22
Answer: NOT DOCUMENTED
Searches found nothing on training machine learning models, and the word "blockchain" does not appear in the documents.
Sources: none

## go-23
Answer: NOT DOCUMENTED
The GC guide explains what GOGC does, uses 100 as an example value, and says it can be set via the `GOGC` environment variable or `SetGCPercent` (or turned off with `GOGC=off`), but I found no passage stating the default.
Sources: doc/gc-guide.html:extracted-lines:93-119, doc/gc-guide.html:extracted-lines:157-157, doc/gc-guide.html:extracted-lines:527-565

## go-24
Answer: NOT DOCUMENTED
The documents describe proxy.golang.org as a public Google-run module mirror used by default, but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:548-568, ref/mod.md:3879-3885