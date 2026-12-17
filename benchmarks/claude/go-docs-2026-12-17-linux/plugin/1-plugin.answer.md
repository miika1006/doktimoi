## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because it was often used to build hard-to-read expressions, and the longer `if-else` form is clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. The same release added a matching `reflect` method, `Value.Clear`.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: No, not since Go 1.22. Each loop iteration now creates new variables, so closures no longer share one loop variable. Before 1.22 the variables were created once and updated each iteration. The FAQ's older workaround was to pass the value as an argument to the closure. `vet` also stopped reporting these references for files that require Go 1.22 or newer (through go.mod or a build constraint).
Sources: doc/go1.22.md:25-30; doc/go1.22.md:131-143; doc/faq.md:1481-1494

## go-05
Answer: Starting with Go 1.25, the runtime on Linux checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit. Before 1.25 the default was `runtime.NumCPU`. On all OSes, the runtime also updates GOMAXPROCS periodically when the CPU count or the cgroup limit changes. In Kubernetes the cgroup limit generally matches the "CPU limit" option; the "CPU requests" option is ignored.
Sources: doc/go1.25.md:100-112

## go-06
Answer: Go 1.17 introduced passing arguments and results in registers. Benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-382

## go-07
Answer: Use the prefix `0b` or `0B` (for example `0b1011`). Yes, digits can be grouped with underscores (for example `0b_1010_0110`, `1_000_000`). An underscore may appear between any two digits, or between the prefix and the first digit. Both features came in Go 1.13.
Sources: doc/go1.13.md:37-57

## go-08
Answer: Since Go 1.24. A type alias may now be parameterized like a defined type. For now the feature can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19. The `GOMEMLIMIT` environment variable sets it; `runtime/debug.SetMemoryLimit` is the equivalent function. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod suggests a toolchain. Its version can't be lower than the `go` directive's version. It only takes effect in the main module, and only when the default toolchain is older than the suggested one. The `go` directive sets the required minimum Go version.
Sources: doc/toolchain.md:20-60; ref/mod.md:629-650; ref/mod.md:557-559

## go-11
Answer: Yes, from Go 1.21 (it was a preview in 1.20). `-pgo` now defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it for profile-guided optimization. Most programs improved by about 2–7%.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. You can change the limit with `DB.SetMaxIdleConns`. By default an idle connection stays in the pool until it is needed again; `SetConnMaxIdleTime` can release idle connections later.
Sources: doc/database/manage-connections.md:45-54; doc/database/manage-connections.md:63-67

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:97-101

## go-15
Answer: The go.mod grammar lists these directives: `module`, `go`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`. The same reference also documents a `toolchain` directive, and the go.mod reference documents `godebug`. Each line holds one directive (a keyword followed by arguments). Adjacent lines with the same keyword can be grouped into a parenthesized block.
Sources: ref/mod.md:339-365; ref/mod.md:471-485; ref/mod.md:629-650; doc/modules/gomod-ref.md:253-256

## go-16
Answer: It moves on to the next source in the `GOPROXY` list, depending on the separator. After a comma, it falls back only on a 404 (Not Found) or 410 (Gone) response. After a pipe (`|`), it falls back on any error, including timeouts. The default is `https://proxy.golang.org,direct`, so if the mirror doesn't have the module, the go command connects directly.
Sources: ref/mod.md:2895-2906; ref/mod.md:4464-4505; ref/mod.md:3757-3760

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus roots). Yes, the root set (goroutine stacks and globals) counts, but only since Go 1.18; before that GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init <module-path>`, for example `go mod init example.com/hello`. It prints "go: creating new go.mod: module example.com/hello".
Sources: doc/tutorial/call-module-code.html:extracted-lines:1-32; doc/tutorial/database-access.md:81-84

## go-19
Answer: Run `go test -fuzz=FuzzTestName`. The `-fuzz` flag takes a regex that must match a single fuzz test. By default, all other tests in the package run before fuzzing starts. Fuzzing can run indefinitely if it finds no errors, so you decide how long to run it. Running `go test` without `-fuzz` runs the fuzz test only as a unit test against the seed corpus. Fuzz tests must be in `*_test.go` files.
Sources: doc/security/fuzz/index.md:74-89; doc/security/fuzz/index.md:181-186; doc/security/fuzz/index.md:43

## go-20
Answer: NOT DOCUMENTED. Django and Ruby on Rails don't appear anywhere in the documentation.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Terraform and Ansible don't appear anywhere in the documentation.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documentation has nothing on blockchain nodes, and a search for machine-learning content returned nothing relevant.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC and uses 100 in examples ("a GOGC value of 100", "42 MiB for a GOGC of 100"), but it never says 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-107; doc/gc-guide.html:extracted-lines:129-157

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the default Google-run public module mirror, but they give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3507-3516; doc/go1.13.md:23-30