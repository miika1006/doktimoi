I've found answers for all 24 questions. Four are not in the documents: go-20, go-21, go-22 and go-24. go-23 is only partly answered.

## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was often used to write very hard-to-read expressions, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." Structure the program so that only one goroutine at a time is responsible for a given piece of data, coordinating through goroutines and channels. The `sync` and `sync/atomic` packages are fine for simple tasks such as reference counts or small-scale mutual exclusion. Large programs are likely to use both approaches.
Sources: doc/faq.md:1287-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice; it does not remove them from the slice. The same release added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:38-52; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Each loop iteration now creates new variables, so closures no longer share one variable. Before 1.22, the variables were created once and updated each iteration, and you had to pass the value as an argument to the closure. For files that require Go 1.22 or newer (through go.mod or a build constraint), `vet` no longer reports these captures.
Sources: doc/go1.22.md:26-32; doc/go1.22.md:133-143; doc/faq.md:1481-1494

## go-05
Answer: Since Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, it becomes the `GOMAXPROCS` default. On all operating systems, the runtime also updates the value periodically when the CPU count or the cgroup limit changes. In Kubernetes the limit generally corresponds to the "CPU limit" option; the "CPU requests" option is ignored. Both behaviors turn off if `GOMAXPROCS` is set manually, through the environment variable or `runtime.GOMAXPROCS`. You can also disable them with `GODEBUG` `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on Linux, macOS and Windows for 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: The prefix is `0b` or `0B` (for example `0b1011`), available since Go 1.13. Yes, digits can be grouped with underscores, such as `0b_1010_0110` or `1_000_000`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24; a type alias can now take type parameters like a defined type. In 1.24 the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. It is respected even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:149-172

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `<name>+auto` form, for example `go1.21.3+auto`, sets the starting default. In go.mod, the `go` line sets the minimum required Go version. The `toolchain` line sets a preferred toolchain, which takes precedence over the `go` line when choosing which toolchain to run.
Sources: doc/toolchain.md:20-64

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if present. PGO was a preview in Go 1.20, where `-pgo=auto` required a single main package. You can turn it off with `-pgo=off`.
Sources: doc/go1.21.md:180-189; doc/go1.21.md:260-268; doc/go1.20.md:141-169

## go-12
Answer: By default, `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by database and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `v1.5.0-beta` or `vx.x.x-beta.2` is unstable and has no compatibility requirements. It is not assumed to be compatible with other versions; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`. A pre-release sorts before its release version.
Sources: ref/mod.md:130-133; ref/mod.md:4772-4778; doc/modules/version-numbers.md:73-76

## go-15
Answer: The lexical section of the reference lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The grammar in the same reference also includes `tool` and `ignore` directives.
Sources: ref/mod.md:397-398; ref/mod.md:471-495

## go-16
Answer: The go command tries each proxy in `GOPROXY` in order until it gets a successful response or a terminal error. A proxy that doesn't have the module answers 404 or 410. If the proxy URL is followed by a comma, the go command moves to the next URL only after a 404 or 410; other errors stop it. If it is followed by a pipe (`|`), it moves on after any error, including timeouts. The default is `https://proxy.golang.org,direct`, so it falls back to fetching directly from version control.
Sources: ref/mod.md:4466-4510

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 live heap + 1 stacks + 1 globals). Yes, the root set counts: target heap = live heap + (live heap + GC roots) × GOGC/100. GOGC has included the root set only since Go 1.18; before that it counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints `go: creating new go.mod: module example/hello`. The tutorial runs it in the hello directory.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. Optional settings are `-fuzztime` (default: run indefinitely), `-fuzzminimizetime` (default 60s; `0` turns off minimization) and `-parallel` (default `$GOMAXPROCS`). These flags were added in Go 1.18.
Sources: doc/security/fuzz/index.md:181-199; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django or Ruby on Rails; search for those terms found only unrelated passages.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and provisioning don't appear anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents don't cover machine-learning training or blockchain nodes; searches returned only unrelated passages.
Sources: none

## go-23
Answer: NOT DOCUMENTED as an explicit default. The GC guide explains that GOGC is set with the `GOGC` environment variable or `SetGCPercent`, and that `GOGC=off` turns the GC off. Its examples use GOGC 100, but it never says 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents describe the proxy only as the Google-run module mirror and the `GOPROXY` default (`https://proxy.golang.org,direct`), with no count of modules.
Sources: ref/mod.md:4500-4510; doc/modules/developing.md:72-87