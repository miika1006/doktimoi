Here are the 24 answers. Four of them (go-20, go-21, go-22, go-24) aren't covered by the docs, and go-23 is only partly covered.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used to build very hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." For higher-level coordination, use goroutines and channels, for example so that only one goroutine at a time is responsible for a given piece of data. The `sync` and `sync/atomic` packages are fine for simple tasks such as reference counts or small-scale mutual exclusion. Large programs are likely to use both approaches.
Sources: doc/faq.md:1287-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and sets all elements of a slice to zero. `reflect.Value.Clear` was added to match.
Sources: doc/go1.21.md:36-55; doc/go1.21.md:925-946

## go-04
Answer: Not since Go 1.22. Each iteration of a "for" loop now creates new variables, which avoids accidental sharing. Before 1.22 the variables were created once and updated by each iteration, so you had to bind the value yourself, for example by passing it as an argument to the closure. `vet` no longer reports this capture in files that require Go 1.22 or newer.
Sources: doc/go1.22.md:24-32; doc/go1.22.md:133-143; doc/faq.md:1481-1494

## go-05
Answer: From Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit. In Kubernetes this usually corresponds to the "CPU limit" option. The "CPU requests" option is ignored. The runtime also updates `GOMAXPROCS` periodically if the limit or CPU count changes. Both behaviours are turned off if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`), or with `GODEBUG` `containermaxprocs=0` and `updatemaxprocs=0`. Before 1.25 the default was the number of logical CPUs.
Sources: doc/go1.25.md:100-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: The prefix `0b` or `0B` (for example `0b1011`), added in Go 1.13. Yes, digits can be grouped with underscores (for example `0b_1010_0110`, `1_000_000`). An underscore can go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. A type alias can take type parameters like a defined type. In 1.24 you can still turn it off with `GOEXPERIMENT=noaliastypeparams`, but that setting is removed in Go 1.25.
Sources: doc/go1.24.md:18-25

## go-09
Answer: Go 1.19. The environment variable is `GOMEMLIMIT`; the equivalent function is `runtime/debug.SetMemoryLimit`. The limit works together with `GOGC` and is respected even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:147-171

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` directive suggests a minimum toolchain, which may be newer than the strict `go` minimum. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. Its version can't be lower than the `go` directive's version.
Sources: doc/toolchain.md:52-56; doc/go1.21.md:167-176; ref/mod.md:629-637

## go-11
Answer: Yes, from Go 1.21: `-pgo` defaults to `-pgo=auto`. The `go` command looks for a file named `default.pgo` in the main package's directory and uses it if present. In Go 1.20 PGO was a preview and you had to pass `-pgo=auto` yourself. `-pgo=off` turns it off.
Sources: doc/go1.21.md:178-189; doc/go1.21.md:260-268; doc/go1.20.md:141-169

## go-12
Answer: Two idle connections by default. `DB.SetMaxIdleConns` changes the limit.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-27; doc/database/prepared-statements.md:5-12

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like an alpha or beta and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-79; doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:97-101

## go-15
Answer: The lexical section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The grammar also includes `tool` and `ignore` directives, and the reference documents `toolchain` and `godebug` directives as well.
Sources: ref/mod.md:397-401; ref/mod.md:471-495; ref/mod.md:629-637; ref/mod.md:654-677

## go-16
Answer: If no modules are found, the `go` command tries the next entry in the `GOPROXY` list, and reports an error when no entries are left. If modules are found but none contains the package, it reports an error. After a comma, fallback happens only on a 404 or 410 response. After a pipe (`|`), fallback happens on any error, including timeouts.
Sources: ref/mod.md:303-327; ref/mod.md:2895-2906

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus roots). Yes, the root set counts: Target heap = Live heap + (Live heap + GC roots) × GOGC/100. GOGC has included the root set only since Go 1.18; before that it counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, run with the module path: `go mod init example.com/greetings`. It creates go.mod to track dependencies. The "call module code" step uses `go mod init example.com/hello`.
Sources: doc/tutorial/create-module.html:extracted-lines:24-65; doc/tutorial/call-module-code.html:extracted-lines:1-32

## go-19
Answer: Run `go test -fuzz={FuzzTestName}` (for example `go test -fuzz FuzzFoo`). By default it runs until it finds a failing input or you cancel it (Ctrl^C). Other options are `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the cache.
Sources: doc/security/fuzz/index.md:179-186; doc/security/fuzz/index.md:97-111; doc/go1.18.md:366-381

## go-20
Answer: NOT DOCUMENTED. Django and Rails don't appear anywhere in the documents; the only deployment advice is general, such as the GC guide's notes on memory limits.
Sources: doc/faq.md; doc/gc-guide.html:extracted-lines:203-209

## go-21
Answer: NOT DOCUMENTED. Terraform and Ansible don't appear in the documents; the FAQ only says Docker and Kubernetes are cloud infrastructure projects written in Go.
Sources: doc/faq.md:202-219

## go-22
Answer: NOT DOCUMENTED. Blockchain doesn't appear in the documents and nothing covers machine-learning training; the FAQ only points to the wiki and case studies for how Go is used.
Sources: doc/faq.md:202-219; doc/index.html:extracted-lines:273-277

## go-23
Answer: NOT DOCUMENTED. The GC guide uses GOGC=100 in its examples and says GOGC can be set with the `GOGC` environment variable or `SetGCPercent` (`GOGC=off` disables the GC), but it never says 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say the default `GOPROXY` is `https://proxy.golang.org,direct` (a public proxy run by Google), but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:560-568; ref/mod.md:3713-3740; doc/go1.13.md:23-30