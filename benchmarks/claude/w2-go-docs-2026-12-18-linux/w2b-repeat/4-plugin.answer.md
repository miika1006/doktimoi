## go-01
Answer: No. Go has no ternary operator, so `cond ? a : b` isn't valid. Write an if-else instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says `?:` was left out because it was too often used to build impenetrably complex expressions, and that the longer if-else form is clearer. A language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Use goroutines and channels so that only one goroutine at a time is responsible for a given piece of data. For simple jobs, such as incrementing reference counts or small-scale mutual exclusion, the low-level primitives in `sync` and `sync/atomic` are fine. Large programs are likely to use both approaches.
Sources: doc/faq.md:1287-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. On a map it deletes all elements. On a slice it zeroes all elements instead of removing them. Go 1.21 also added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:38-55; doc/go1.21.md:925-946

## go-04
Answer: Not since Go 1.22. Each loop iteration now creates new variables, which avoids accidental sharing bugs. Before 1.22, the variable was created once and updated on each iteration, so closures shared it. The fix then was to pass the variable to the closure as an argument. `vet` no longer warns about this for files that require Go 1.22 or newer, whether through go.mod or a build constraint.
Sources: doc/go1.22.md:24-34; doc/go1.22.md:133-143; doc/faq.md:1481-1494

## go-05
Answer: Starting with Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower value. In Kubernetes this limit usually corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all operating systems, the runtime also updates GOMAXPROCS periodically if the CPU count or cgroup limit changes. Both behaviours turn off if you set GOMAXPROCS yourself, through the environment variable or `runtime.GOMAXPROCS`. You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 only (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, as in `0b1011` (Go 1.13 and later). Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore can go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, which fully supports generic type aliases: an alias can be parameterized like a defined type. For now you can turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other runtime-managed memory. It works together with GOGC and still applies when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:149-170

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The `toolchain` line in go.mod (or go.work) sets a preferred toolchain, which takes precedence over the `go` line when the go command picks a toolchain. The `go` line sets the minimum Go version required to use the module.
Sources: doc/toolchain.md:6-64

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it. `-pgo=off` turns PGO off. In Go 1.20 PGO was a preview, and auto mode required a single main package.
Sources: doc/go1.21.md:180-189; doc/go1.21.md:260-268; doc/go1.20.md:141-169

## go-12
Answer: Two. By default an `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in programs with a lot of parallelism.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres requires a placeholder like `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like an alpha or beta and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:70-78

## go-15
Answer: The lexical section lists `module`, `go`, `require`, `replace`, `exclude` and `retract` as the allowed keywords. The EBNF grammar in the same document also includes `tool` and `ignore` directives.
Sources: ref/mod.md:397-398; ref/mod.md:471-495

## go-16
Answer: If no module is found at a proxy, the go command tries the next entry in the `GOPROXY` list, and reports an error when no entries are left. If modules are found but none contains the package, it reports an error. How entries are separated matters. With a comma, it moves on only after an HTTP 404 or 410 response. With a pipe (`|`), it moves on after any error. The default `https://proxy.golang.org,direct` doesn't fall back to `direct` on other errors.
Sources: ref/mod.md:290-328; doc/go1.15.md:102-111; doc/modules/managing-dependencies.md:577-578

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB heap plus 1 MiB stacks plus 1 MiB globals). The formula is: target = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18. Before that only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example.com/greetings`, which prints `go: creating new go.mod: module example.com/greetings`. In the next part of the tutorial, `go mod init example.com/hello` does the same for the hello module.
Sources: doc/tutorial/create-module.html:extracted-lines:24-65; doc/tutorial/call-module-code.html:extracted-lines:1-32

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz FuzzFoo`. The default settings work for most cases. `go test` also accepts `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache (Go 1.18 and later).
Sources: doc/security/fuzz/index.md:181-186; doc/security/fuzz/index.md:104-117; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. Neither Django nor Rails appears anywhere in the documentation.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and provisioning don't appear anywhere in the documentation.
Sources: none

## go-22
Answer: NOT DOCUMENTED. Searches found nothing on training machine learning models, and "blockchain" doesn't appear anywhere.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, how to set it (the `GOGC` environment variable or `SetGCPercent`) and `GOGC=off`, and uses 100 in examples, but never says what the default is.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say proxy.golang.org is the default public, Google-run module mirror, but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3713-3740