## go-01
Answer: No. Go has no ternary `?:` operator. Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because it was often used to build expressions that were hard to read, and the longer if-else form is clearer.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." Use goroutines and channels so that only one goroutine at a time is responsible for a given piece of data.
Sources: doc/faq.md:1300-1310; doc/effective_go.html:2726

## go-03
Answer: Go 1.21 added the `clear` built-in. On a map it deletes all elements. On a slice it zeroes all elements.
Sources: doc/go1.21.md:46-50

## go-04
Answer: No, not since Go 1.22. Each loop iteration now creates new variables, so closures no longer share one loop variable. Before Go 1.22, the variables were created once and updated on each iteration.
Sources: doc/go1.22.md:28-32; doc/faq.md:1515-1518

## go-05
Answer: This applies from Go 1.25. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit. In Kubernetes this limit usually corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all OSes, the runtime also updates GOMAXPROCS periodically when the CPU count or the cgroup limit changes. Both behaviours turn off if GOMAXPROCS is set manually, through the environment variable or `runtime.GOMAXPROCS`. They can also be turned off with `GODEBUG=containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: About 5% faster, with binaries about 2% smaller. In Go 1.17 it was enabled on Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: Use the prefix `0b` or `0B`, as in `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, as in `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-39, 54-57

## go-08
Answer: Since Go 1.24. Go 1.23 had preview support only. In Go 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, and that setting was to be removed in Go 1.25. Starting with Go 1.28, declaring a generic type alias requires language version go 1.24 or later in go.mod.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:39; doc/go1.28.md:112-118

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:151-162

## go-10
Answer: In standard Go toolchains, `$GOROOT/go.env` sets `GOTOOLCHAIN=auto` by default; repackaged toolchains may change this. If go.env is missing or sets no default, `GOTOOLCHAIN=local` is assumed. The go.mod `toolchain` directive suggests a toolchain, for example `toolchain go1.21.0` means "use Go 1.21.0 or newer". It takes effect only in the main module, and only when the default toolchain is older than the suggested one. The `go` directive, by contrast, sets the minimum required Go version.
Sources: doc/toolchain.md:13-38, 205-214; doc/modules/gomod-ref.md:219-246

## go-11
Answer: Yes. `go build` defaults to `-pgo=auto`, which finds a pprof CPU profile named `default.pgo` in the main package's directory and turns PGO on. `-pgo=off` turns PGO off. `-pgo=/path/to/profile` uses a different profile file.
Sources: doc/pgo.md:53-65; doc/go1.21.md:183

## go-12
Answer: Two. By default, `sql.DB` keeps two idle connections at any time. `DB.SetMaxIdleConns` changes this limit.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:74-78, 145-158

## go-15
Answer: The lexical section of the Go Modules Reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference, and the go.mod reference, also document `toolchain`, `godebug`, `tool` and `ignore` directives.
Sources: ref/mod.md:397-398, 627, 652, 725, 754; doc/modules/gomod-ref.md:219-246

## go-16
Answer: It depends on the separator in `GOPROXY`. After a URL followed by a comma, the go command moves to the next proxy or source only if the response is 404 (Not Found) or 410 (Gone); any other error stops it. After a URL followed by a pipe, it moves on after any error, including timeouts. With the default setting, it tries proxy.golang.org first and then connects directly on a 404 or 410.
Sources: ref/mod.md:2888-2905, 4471-4504

## go-17
Answer: 5 MiB. The new allocation is (live heap + GC roots) × GOGC/100 = (8 + 1 + 1) × 0.5 = 5 MiB, giving a target heap of 13 MiB. Yes, the root set (goroutine stacks and globals) counts, but only as of Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:430-454

## go-18
Answer: `go mod init example/hello`, which prints `go: creating new go.mod: module example/hello`.
Sources: doc/tutorial/getting-started.html:103-126

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the value is a regex that matches a single fuzz test. By default, all other tests in the package run first. Fuzzing then continues until it finds a failing input or you cancel it (e.g. Ctrl^C). Without `-fuzz`, `go test` only runs the seed corpus as a unit test. Fuzzing should run on a platform with coverage instrumentation (currently AMD64 and ARM64).
Sources: doc/security/fuzz/index.md:72-105; doc/tutorial/fuzz.md:309

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform or Ansible.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents do not cover machine learning or blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide uses GOGC=100 in its examples (for example "42 MiB for a GOGC of 100") but never says 100 is the default.
Sources: doc/gc-guide.html:416-447, 708; doc/go1.19.md:151-162

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as a module mirror run by Google and explain the proxy protocol, but give no count of the modules it serves.
Sources: ref/mod.md:2883-2905, 4504