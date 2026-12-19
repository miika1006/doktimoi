## go-01
Answer: No. Go has no ternary operator (`?:`). Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. On a map it deletes all elements. On a slice it zeroes all elements rather than removing them. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-939

## go-04
Answer: Not since Go 1.22. Each loop iteration now creates new variables, which avoids accidental sharing bugs. Before Go 1.22 the variable was created once and updated on every iteration, so closures shared it. The workaround then was to pass the value as an argument or write `v := v`. In Go 1.22, `vet` stopped reporting these references for files that require Go 1.22 or newer (set by go.mod or a build constraint).
Sources: doc/go1.22.md:26-33; doc/go1.22.md:129-143; doc/faq.md:1446-1518

## go-05
Answer: This is the Go 1.25 behaviour. On Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower value. In Kubernetes this limit usually matches the "CPU limit" option. The "CPU requests" option is ignored. On all operating systems, the runtime also updates GOMAXPROCS periodically if the CPU count or the cgroup limit changes. Earlier versions defaulted to `runtime.NumCPU`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`. Since Go 1.13, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-57

## go-08
Answer: Since Go 1.24. A type alias may now be parameterized like a defined type. For now it can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. It covers the Go heap and other memory the runtime manages. It works together with GOGC and is still respected when `GOGC=off`.
Sources: doc/go1.19.md:150-166

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod suggests a toolchain. Its version cannot be lower than the `go` directive, and it only matters when the module is the main module and the default toolchain is older than the suggested one. The `go` line sets the minimum required Go version.
Sources: doc/toolchain.md:20-60; ref/mod.md:629-637

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, and the go command uses a file named `default.pgo` in the main package's directory if one exists. In Go 1.20 PGO was only a preview.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: By default an `sql.DB` keeps two idle connections. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres needs `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` has no stability guarantees. Versions with a pre-release suffix count as unstable and don't have to be compatible, so `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

## go-15
Answer: The go.mod lexical rules list these allowed keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a separate `toolchain` directive, and the go.mod overview mentions `ignore`.
Sources: ref/mod.md:383-401; ref/mod.md:629-637; doc/modules/gomod-ref.md:8-21

## go-16
Answer: It depends on the separator after that proxy in `GOPROXY`. A proxy signals a missing module with a 404 or 410. After a comma, the go command moves on to the next URL only on a 404 or 410, and any other error stops the lookup. After a pipe (`|`), it moves on after any error, including timeouts.
Sources: ref/mod.md:4464-4482

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals). The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`. The tutorial runs `go mod init example/hello`, which creates go.mod to enable dependency tracking.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=FuzzTestName`. The `-fuzz` flag takes a regex that matches a single fuzz test. By default, the package's other tests run before fuzzing starts. Without `-fuzz`, `go test` runs the fuzz test as an ordinary unit test against the seed corpus. Fuzzing can run indefinitely if it finds no errors, so you decide how long it runs.
Sources: doc/security/fuzz/index.md:72-90; doc/security/fuzz/index.md:184-189; doc/tutorial/fuzz.md:293-302

## go-20
Answer: NOT DOCUMENTED. Django and Ruby on Rails do not appear anywhere in the documents.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and provisioning do not appear anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents do not mention blockchain nodes or training machine learning models in Go.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains how to set GOGC (the `GOGC` environment variable or `SetGCPercent`) and uses a GOGC value of 100 in its examples, but it never says what the default is.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say the go command uses the Go module mirror (proxy.golang.org) by default for public modules, but they give no count of modules served.
Sources: ref/mod.md:3507-3516; doc/modules/managing-dependencies.md:550-553; doc/go1.13.md:23-30