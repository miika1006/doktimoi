Seven of the 24 questions aren't answered by the docs: go-20 to go-24 fully, and go-05 and go-13 in part. On go-15 the docs contradict each other; that section quotes both versions.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers had seen `?:` used too often to build hard-to-read expressions; the if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass data between goroutines over channels rather than sharing variables.
Sources: doc/faq.md:1283-1312 (line 1306); doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. On a map it clears the contents; on a slice it zeros the elements (this is how the matching `reflect.Value.Clear` is described).
Sources: doc/go1.21.md:932-946

## go-04
Answer: No, not since Go 1.22. Each loop iteration now creates new variables, to avoid accidental sharing bugs; before 1.22 the variables were created once and updated each iteration. `vet` therefore no longer reports such captures in files that require Go 1.22 or newer (set by go.mod or a per-file build constraint). In older versions, the FAQ's fix is to pass the variable to the closure as an argument, e.g. `go func(u string){...}(v)`.
Sources: doc/go1.22.md:24-33; doc/go1.22.md:129-143; doc/faq.md:1481-1494

## go-05
Answer: Since Go 1.25, on Linux the runtime looks at the cgroup CPU bandwidth limit. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit. In Kubernetes this usually corresponds to the "CPU limit" option. The "CPU requests" option is not considered.
- On all OSes, the runtime periodically updates GOMAXPROCS if the CPU count or the cgroup limit changes.
- Both behaviours turn off if GOMAXPROCS is set manually, either through the env var or `runtime.GOMAXPROCS`.
- They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: Use the prefix `0b` or `0B`, e.g. `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, e.g. `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-57

## go-08
Answer: Since Go 1.24. For now it can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`.
- The limit is respected even when `GOGC=off`.
- Small limits (tens of MB or less) are less likely to be respected.
- Large limits (hundreds of MB or more) are stable and production-ready.
Sources: doc/go1.19.md:147-172

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the strict `go` minimum. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:133-176; ref/mod.md:629-650; doc/modules/gomod-ref.md:221-227

## go-11
Answer: Yes, from Go 1.21 the `-pgo` build flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it for that program. (In Go 1.20 PGO was only a preview.)
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`; raising it can avoid frequent reconnects in highly parallel programs.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. The examples use `?`, but the pq driver for Postgres uses `$1` instead.
Sources: doc/database/sql-injection.md:10-33; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix are unstable and not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

## go-15
Answer: The docs give two different lists:
- **Lexical-elements section:** the allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`.
- **EBNF grammar:** also lists `tool` and `ignore` directives.
- **Separately:** a `toolchain` directive is defined at ref/mod.md:629-650.
Sources: ref/mod.md:397-401; ref/mod.md:469-491; ref/mod.md:629-650

## go-16
Answer: `GOPROXY` is a list, and the go command tries each source in order. What happens next depends on the separator after the proxy URL:
- **Comma:** it moves on to the next source only after a 404 (Not Found) or 410 (Gone) response.
- **Pipe:** it moves on after any error, including timeouts.

Other errors, such as 403, stop the lookup. The default is `https://proxy.golang.org,direct`: the public proxy first, then direct download from the repository.
Sources: ref/mod.md:2895-2906; ref/mod.md:4468-4473; doc/modules/managing-dependencies.md:560-568

## go-17
Answer: 5 MiB (50% of the 10 MiB of GC work). Yes, the root set (stacks and globals) counts: new heap = (live heap + GC roots) × GOGC/100. Roots have only been included since Go 1.18; before that only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107; doc/gc-guide.html:extracted-lines:527-565

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello". The argument is the module path.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz FuzzFoo`, using the fuzz target's name. It keeps going until it fails or you cancel it (e.g. Ctrl^C). `go test` also takes `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:100-116; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The docs don't mention Django or Ruby on Rails at all.
Sources: none (search returned no matches)

## go-21
Answer: NOT DOCUMENTED. The docs don't mention Terraform, Ansible or infrastructure provisioning.
Sources: none (search returned no matches)

## go-22
Answer: NOT DOCUMENTED. The docs say nothing about training machine learning models or running blockchain nodes.
Sources: none (search returned no relevant matches)

## go-23
Answer: NOT DOCUMENTED. The GC guide never states the default; it explains that GOGC is set through the `GOGC` env var or `SetGCPercent` (`GOGC=off` turns the GC off), and its examples use a value of 100.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The docs give no count of modules on the public proxy; they only say that by default `GOPROXY` points first to a public Google-run proxy (`https://proxy.golang.org`).
Sources: doc/modules/managing-dependencies.md:560-568; ref/mod.md:3112-3139 (not opened, not checked)