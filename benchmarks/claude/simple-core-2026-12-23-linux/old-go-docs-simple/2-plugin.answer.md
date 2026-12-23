## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left it out because they had seen it used too often to build impenetrably complex expressions, and the `if-else` form, though longer, is clearer.
Sources: doc/faq.md:1520-1540

## go-02
Answer: Follow the Go proverb "Do not communicate by sharing memory. Instead, share memory by communicating." Use goroutines and channels, and structure the program so that only one goroutine at a time is responsible for a particular piece of data.
Sources: doc/faq.md:1297-1306

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map, and on a slice it zeroes all the elements. Go 1.21 also added the matching `reflect` method `Value.Clear`.
Sources: doc/go1.21.md:36-50, doc/go1.21.md:923-937

## go-04
Answer: No, not since Go 1.22. Before that, a "for" loop's variables were created once and updated on each iteration, so closures shared one variable (for example, printing c, c, c). Go 1.22 creates new variables on each iteration. For older code the FAQ suggests passing the variable as an argument to the closure or writing `v := v`. In files that require Go 1.22 or newer, `vet` no longer reports these references.
Sources: doc/go1.22.md:24-38, doc/go1.22.md:129-143, doc/faq.md:1472-1518

## go-05
Answer: This applies from Go 1.25. On Linux, if the cgroup's CPU bandwidth limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to that lower limit. On all operating systems, the runtime periodically updates `GOMAXPROCS` when the CPU count or the cgroup limit changes. In Kubernetes the cgroup limit generally corresponds to the "CPU limit" option; the "CPU requests" option is ignored. Both behaviours turn off if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:95-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Go 1.18 extended it to arm64, ppc64 and ppc64le, and to amd64 on all operating systems; on arm64 and ppc64 it typically gave 10% or more. Go 1.19 added riscv64, also with typical gains of 10% or more.
Sources: doc/go1.17.md:371-381, doc/go1.18.md:472-483, doc/go1.19.md:62-67

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (since Go 1.13). Yes, digits can be grouped with underscores, as in `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit. In `text/scanner`, digit separators are off by default and need the `AllowDigitSeparators` mode.
Sources: doc/go1.13.md:33-57, doc/go1.13.md:869-879

## go-08
Answer: Since Go 1.24. Go 1.23 only had preview support, behind `GOEXPERIMENT=aliastypeparams`. In Go 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`. Because of an oversight, the compiler had been checking for language version 1.23. Starting with Go 1.28, declaring a generic type alias requires language version Go 1.24 or later (`go 1.24` in go.mod).
Sources: doc/go1.24.md:18-25, doc/go1.23.md:38-41, doc/go1.28.md:109-119

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`.
Sources: doc/go1.19.md:147-158, doc/gc-guide.html:extracted-lines:139-143

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which is shorthand for `local+auto` and turns on automatic toolchain switching. In standard toolchains this default comes from `$GOROOT/go.env`; if that file is missing or doesn't set it, the go command assumes `local`. The `toolchain` directive declares a suggested minimum toolchain, which may be newer than the `go` line's strict minimum. It only takes effect in the main module, and only when the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:52-60, doc/toolchain.md:205-226, doc/go1.21.md:167-176, ref/mod.md:627-637

## go-11
Answer: Yes, since Go 1.21 the `-pgo` flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if it is there. In Go 1.20, PGO was a preview and you had to opt in with `-pgo`.
Sources: doc/go1.21.md:178-189, doc/go1.21.md:258-267, doc/go1.20.md:151-161

## go-12
Answer: By default an `sql.DB` keeps two idle connections. You can change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders depend on the database and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62, doc/database/sql-injection.md:22-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:70-80

## go-15
Answer: The go.mod lexical section lists these keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also describes a separate `toolchain` directive.
Sources: ref/mod.md:395-401, ref/mod.md:627-637

## go-16
Answer: The go command tries each proxy in `GOPROXY` in order, until one succeeds or returns a terminal error. A proxy that doesn't have the module returns 404 (Not Found) or 410 (Gone). What happens next depends on the separator after that proxy's URL:
- **Comma:** it moves to the next source only after a 404 or 410; any other error is terminal.
- **Pipe:** it moves to the next source after any error, including timeouts.
Sources: ref/mod.md:4467-4482, ref/mod.md:2895-2906

## go-17
Answer: 5 MiB. The work is 8 + 1 + 1 = 10 MiB, and GOGC 50 allows 50% of that. Yes, the root set (stacks and globals) counts: the formula is target heap = live heap + (live heap + GC roots) × GOGC/100. The root set has been included only since Go 1.18; before that only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-58

## go-19
Answer: Run `go test -fuzz=Fuzz`. Plain `go test`, or `go test -run=FuzzReverse`, runs only the seed inputs without fuzzing. Fuzzing runs until it finds a failing input unless you pass `-fuzztime`; by default it runs forever and you stop it with Ctrl-C. A failure can be re-run with `go test -run=FuzzReverse/<id>`.
Sources: doc/tutorial/fuzz.md:291-336, doc/tutorial/fuzz.md:666-679

## go-20
Answer: NOT DOCUMENTED. Django and Ruby on Rails don't appear anywhere; the docs only give layout guidance for the Go parts of server projects.
Sources: doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and infrastructure provisioning don't appear in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents contain nothing on training machine learning models or running blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC (set with the `GOGC` variable or `SetGCPercent`, and `GOGC=off` turns the GC off) and uses 100 in examples, but never states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-111

## go-24
Answer: NOT DOCUMENTED. The documents say proxy.golang.org is the default public module mirror (`GOPROXY=https://proxy.golang.org,direct`) but give no count of the modules it serves.
Sources: ref/mod.md:3507-3513, ref/mod.md:3866-3877, doc/modules/managing-dependencies.md:560-572