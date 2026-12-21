I found answers for 20 of the 24 questions. For go-20, go-21, go-22 and go-24 the docs have nothing on the topic. For go-23 the docs use GOGC=100 in examples but never call it the default.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an if-else instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In practice, use goroutines and channels so that only one goroutine at a time is responsible for a particular piece of data. Low-level primitives such as mutexes are still fine for small things like reference counts or small-scale mutual exclusion, and large programs often use both approaches.
Sources: doc/faq.md:1295-1312; doc/effective_go.html:2725-2726

## go-03
Answer: Go 1.21 added the built-in function `clear`. On a map it deletes all elements; on a slice it zeroes all elements and does not delete them. Go 1.21 also added the matching `reflect.Value.Clear`.
Sources: doc/go1.21.md:46-49, 933-937

## go-04
Answer: Not since Go 1.22. Before Go 1.22, a "for" loop's variables were created once and updated on each iteration, so all closures shared one variable (for example, goroutines printing `c, c, c`). The old workarounds were to pass the value as an argument or write `v := v`. Since Go 1.22 each iteration creates new variables, which removes this problem. The transition tooling from Go 1.21 still works the same way.
Sources: doc/go1.22.md:24-32; doc/faq.md:1444-1518

## go-05
Answer: Since Go 1.25 on Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit. In Kubernetes this limit usually corresponds to the "CPU limit" option; the "CPU requests" option is not considered. On all operating systems the runtime also updates GOMAXPROCS periodically if the CPU count or the cgroup limit changes. Both behaviors turn off if you set GOMAXPROCS yourself (environment variable or `runtime.GOMAXPROCS`). You can also disable them with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:96-121

## go-06
Answer: Go 1.17 introduced the register-based calling convention. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B` (for example `0b1011`), available since Go 1.13. Yes, digits can be grouped with underscores, as in `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 had only preview support behind `GOEXPERIMENT=aliastypeparams`, and only within a single package. In Go 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25. Starting with Go 1.28, declaring a generic type alias requires language version `go 1.24` or later; packages targeting `go 1.23` are rejected.
Sources: doc/go1.23.md:38-41; doc/go1.24.md:20-25; doc/go1.28.md:110-119

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. It works together with GOGC and is respected even when `GOGC=off`.
Sources: doc/go1.19.md:149-168

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which enables automatic toolchain switching. In standard toolchains this default comes from `$GOROOT/go.env`. The `toolchain` directive in go.mod (for example `toolchain go1.21.0`) suggests a toolchain. It takes effect only in the main module, and only when the default toolchain is older than the suggested one. If the line is omitted, `toolchain goV` is implied, where V is the version from the `go` line. The `go` line itself sets the minimum required Go version.
Sources: doc/toolchain.md:30-38, 52-56, 134-146, 208; doc/modules/gomod-ref.md:219-246

## go-11
Answer: Yes. `go build` defaults to `-pgo=auto`, which finds a `default.pgo` file automatically and turns on PGO. It looks for a pprof CPU profile named `default.pgo` in the main package's directory. `-pgo=off` disables PGO, and `-pgo=/path/to/profile` uses a specific profile for all main packages.
Sources: doc/pgo.md:53-67

## go-12
Answer: Two. By default `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Parameter placeholders depend on the database and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees. Even v1 and later versions are stable "with exceptions for its pre-release versions".
Sources: doc/modules/version-numbers.md:74-78, 145-158, 206-208

## go-15
Answer: The Modules Reference lexical section lists these keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The go.mod reference and later sections also document these directives: `toolchain`, `godebug`, `tool` (since Go 1.24) and `ignore`.
Sources: ref/mod.md:397-398, 497-760; doc/modules/gomod-ref.md:68-718 (section headings)

## go-16
Answer: For each entry in `GOPROXY`, the go command asks for the latest version of every module path that could provide the package. If that proxy finds no modules, it tries the next entry in the list, and if no entries are left it reports an error. If modules are found but none contain the package, it also reports an error. Comma-separated entries fall back only after a 404 or 410 response; pipe-separated (`|`) entries fall back after any error. The default `https://proxy.golang.org,direct` falls back to the version control system directly after a 404 or 410.
Sources: ref/mod.md:294-324, 2898-2904, 3755-3759

## go-17
Answer: 5 MiB. That is 50% of the 10 MiB of work (live heap plus GC roots), from Target heap = Live heap + (Live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18; before that only the live heap was counted.
Sources: doc/gc-guide.html:430-451

## go-18
Answer: `go mod init`, given the module path, for example `go mod init example/hello`. This creates the go.mod file that enables dependency tracking.
Sources: doc/tutorial/getting-started.html:103-127

## go-19
Answer: Run `go test -fuzz=Fuzz` in the package directory. Fuzzing runs until it finds a failing input unless you pass `-fuzztime` (for example `go test -fuzz=Fuzz -fuzztime 30s`). Otherwise it runs forever by default, and you stop it with Ctrl-C.
Sources: doc/tutorial/fuzz.md:307-324, 676-699

## go-20
Answer: NOT DOCUMENTED. Neither Django nor Ruby on Rails appears anywhere in the documents.
Sources: none (searched the whole corpus)

## go-21
Answer: NOT DOCUMENTED. Neither Terraform nor Ansible appears anywhere in the documents.
Sources: none (searched the whole corpus)

## go-22
Answer: NOT DOCUMENTED. The documents do not cover machine learning or blockchain nodes.
Sources: none (searched the whole corpus)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC and uses GOGC=100 in its examples, but never says what the default value is; it says GOGC can be set with the `GOGC` environment variable or `SetGCPercent`, or turned off with `GOGC=off`.
Sources: doc/gc-guide.html:416-491; doc/go1.18.md:446-455

## go-24
Answer: NOT DOCUMENTED. The documents describe the default `GOPROXY` (`https://proxy.golang.org,direct`) and the proxy protocol, but give no count of modules served.
Sources: ref/mod.md:3755-3759