## go-01
Answer: No. Go has no ternary `?:` operator. Use an if/else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says `?:` was left out because it was often used to build "impenetrably complex expressions". The if-else form is longer but clearer, and the language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In practice, pass data between goroutines through channels.
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. On a map it deletes all elements. On a slice it does not remove anything: it sets every element to its zero value. Go 1.21 also added `min` and `max`.
Sources: doc/go1.21.md:38-50

## go-04
Answer: Not since Go 1.22. Before 1.22, the variables a `for` loop declared were created once and updated each iteration, so closures shared them. The FAQ calls that a mistake in retrospect. In Go 1.22 each iteration creates new variables, which prevents accidental sharing. `vet` no longer reports captures of loop variables in files that require Go 1.22 or newer (set by go.mod or a per-file build constraint). The older workaround was to pass the value as an argument to the closure.
Sources: doc/go1.22.md:26-32; doc/go1.22.md:129-143; doc/faq.md:1481-1494; doc/faq.md:1515-1518

## go-05
Answer: Since Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all OSes the runtime also periodically updates `GOMAXPROCS` when the CPU count or the cgroup limit changes. Both behaviours turn off automatically if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-118

## go-06
Answer: Benchmarks showed about 5% better performance and about 2% smaller binaries (Go 1.17). It was enabled on Linux, macOS and Windows on 64-bit x86: `linux/amd64`, `darwin/amd64` and `windows/amd64`. Adapter functions can add a very small overhead when Go code calls assembly through a func value, or when assembly calls Go functions.
Sources: doc/go1.17.md:373-403

## go-07
Answer: The prefix `0b` or `0B` writes a binary integer literal, for example `0b1011` (Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-57

## go-08
Answer: Since Go 1.24, which lets a type alias be parameterized like a defined type. In 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, but not external memory. It applies even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected. Limits of hundreds of MB or more are stable and production-ready.
Sources: doc/go1.19.md:147-172; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod (or go.work) declares a suggested, preferred toolchain. It cannot be lower than the `go` version and takes precedence over the `go` line when choosing a toolchain. It only has an effect in the main module, and only when the default toolchain is older than the suggested one. The `go` line sets the minimum required Go version.
Sources: doc/toolchain.md:20-60; ref/mod.md:629-634

## go-11
Answer: Yes, from Go 1.21. The `-pgo` build flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it for PGO. In Go 1.20, PGO was only a preview.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: By default an `sql.DB` keeps two idle connections. You can change this limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders depend on the DBMS and driver. For example, the pq driver for Postgres needs `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version, such as alpha or beta (e.g. `vx.x.x-beta.2`), carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-79; doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:99-101

## go-15
Answer: The lexical-elements section of the reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract` as the allowed keywords. The same reference also documents a `toolchain` directive. The leading keyword can be factored out of adjacent lines to form a block.
Sources: ref/mod.md:381-400; ref/mod.md:343-356; ref/mod.md:629-634

## go-16
Answer: It depends on the separator after that proxy in `GOPROXY`. After a comma, the go command moves to later sources only when the proxy returns 404 (Not Found) or 410 (Gone). After a pipe (`|`), it moves on after any error, including timeouts. With the default `GOPROXY=https://proxy.golang.org,direct`, a 404 or 410 leads to a direct download from the repository. Other error codes (for example 403) do not trigger a fallback when the comma is used.
Sources: ref/mod.md:2895-2906; ref/mod.md:3713-3740; doc/modules/managing-dependencies.md:560-568

## go-17
Answer: 5 MiB. GOGC 50 gives 50% of the 10 MiB of GC work (8 MiB heap + 1 MiB stacks + 1 MiB globals). The formula is: target = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18. Before that, GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, giving it the module path. In the tutorial: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz FuzzFoo`. By default it runs until it finds a failing input or you cancel it (Ctrl^C). Useful options:
- `-fuzztime`: total time or number of iterations; default is to run indefinitely.
- `-fuzzminimizetime`: time per minimization attempt; default 60 s; `0` turns minimization off.
- `-parallel`: number of fuzzing processes; default `$GOMAXPROCS`.

Setting `-cpu` has no effect while fuzzing.
Sources: doc/security/fuzz/index.md:97-110; doc/security/fuzz/index.md:181-199

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django, Ruby on Rails or deploying a Go service with them.
Sources: none (search for Django/Rails/deploy found no matching source)

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform or Ansible.
Sources: none (search for Terraform/Ansible found no matching source)

## go-22
Answer: NOT DOCUMENTED. The documents do not cover training machine learning models or running blockchain nodes in Go.
Sources: none (search for machine learning/blockchain found no relevant source)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains what GOGC does and uses GOGC=100 in its examples, but never says that 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-157

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the default Google-run module proxy (`GOPROXY="https://proxy.golang.org,direct"`), but do not say how many modules it serves.
Sources: doc/modules/managing-dependencies.md:560-568; doc/go1.13.md:23-30; ref/mod.md:3713-3740