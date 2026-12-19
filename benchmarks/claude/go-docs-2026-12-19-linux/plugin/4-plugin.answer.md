## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The longer if-else form is clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. The same release also added `reflect.Value.Clear`, which clears a map or zeros a slice.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: No, as of Go 1.22. Before that, the variables declared by a "for" loop were created once and updated by each iteration. In Go 1.22 each iteration creates new variables, to avoid accidental sharing bugs. For files that require Go 1.22 or newer (through go.mod or a per-file build constraint), `vet` no longer reports these closure references. Under the old rules, the fix was to pass the variable to the closure as an argument.
Sources: doc/go1.22.md:26-33; doc/go1.22.md:129-143; doc/faq.md:1481-1494

## go-05
Answer: Starting with Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all OSes, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. Earlier versions defaulted to `runtime.NumCPU`.
Sources: doc/go1.25.md:100-112

## go-06
Answer: Go 1.17 made benchmarks about 5% faster and binaries typically about 2% smaller. It was enabled on Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Binary literals use the prefix `0b` or `0B`, for example `0b1011` (since Go 1.13). Digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-57

## go-08
Answer: Since Go 1.24. A type alias may now be parameterized like a defined type. For now the feature can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-166

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` directive sets a suggested minimum toolchain, which may be newer than the `go` line, for example `toolchain go1.21.0`. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. The suggested version can't be lower than the `go` version.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:167-176; ref/mod.md:629-650

## go-11
Answer: Yes, since Go 1.21. The `-pgo` build flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it for profile-guided optimization. PGO was a preview in Go 1.20.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-79; doc/modules/version-numbers.md:146-149

## go-15
Answer: The keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`. The reference also documents a separate `toolchain` directive.
Sources: ref/mod.md:397-401; ref/mod.md:629-650

## go-16
Answer: `GOPROXY` is a list. If a proxy URL is followed by a comma, the go command moves on to the next source only after a 404 (Not Found) or 410 (Gone) response. If it is followed by a pipe (`|`), it moves on after any error, including timeouts. The list can also include `direct` or `off`. A proxy returns 404 or 410 to say it doesn't have the module.
Sources: ref/mod.md:2895-2906; ref/mod.md:4470-4473

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals). Yes, the root set counts: target heap = live heap + (live heap + GC roots) × GOGC/100. This applies as of Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, given your module path. The tutorial uses `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=FuzzTestName`. The tutorial uses `go test -fuzz=Fuzz`. Plain `go test` runs fuzz tests only as unit tests, against the seed corpus. Related flags include `-fuzztime` and `-fuzzminimizetime`.
Sources: doc/security/fuzz/index.md:74-75; doc/tutorial/fuzz.md:304-310; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. Neither Django nor Ruby on Rails appears anywhere in the documents.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Neither Terraform nor Ansible appears anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. A search found no material on training machine learning models or running blockchain nodes in Go.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC and gives examples with GOGC=100, 50 and 200, and notes `GOGC=off`, but it never states the default value.
Sources: doc/gc-guide.html:extracted-lines:89-119

## go-24
Answer: NOT DOCUMENTED. The documents say the go command downloads public modules from the Go module mirror (proxy.golang.org) by default, but they don't say how many modules it serves.
Sources: ref/mod.md:3491-3522; doc/modules/managing-dependencies.md:550-553; doc/go1.13.md:23-30