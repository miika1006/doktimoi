## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in, along with `min` and `max`. It deletes all elements from a map, and it zeroes all elements of a slice rather than removing them. The same release added a matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: No, not since Go 1.22. Before 1.22, variables declared by a `for` loop were created once and updated on each iteration, so closures shared them. From Go 1.22 each iteration creates new variables, which avoids accidental sharing. Because of this, `vet` no longer reports such references in files that require Go 1.22 or newer, whether through go.mod or a per-file build constraint. On older versions, pass the variable to the closure as an argument, e.g. `go func(u string){...}(v)`.
Sources: doc/go1.22.md:26-35; doc/go1.22.md:129-143; doc/faq.md:1446-1518

## go-05
Answer: This applies from Go 1.25. On Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower value. In Kubernetes this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all operating systems, the runtime also updates GOMAXPROCS periodically if the CPU count or cgroup limit changes. Before 1.25 the default was the number of logical CPUs (`runtime.NumCPU`).
Sources: doc/go1.25.md:100-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed performance improvements of about 5% and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86: `linux/amd64`, `darwin/amd64` and `windows/amd64`.
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, e.g. `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:37-57

## go-08
Answer: Since Go 1.24, where a type alias may be parameterized like a defined type. For now the feature can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. The environment variable is `GOMEMLIMIT`; `runtime/debug.SetMemoryLimit` does the same in code. The limit works together with GOGC and is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on automatic toolchain switching. The `toolchain` directive sets a suggested minimum toolchain, which may be newer than the strict minimum in the `go` line.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:170-176

## go-11
Answer: Yes, since Go 1.21: the `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it for profile-guided optimization.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. `DB.SetMaxIdleConns` changes this limit.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-25; doc/database/prepared-statements.md:5-12

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix are unstable and not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

## go-15
Answer: `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:397-401

## go-16
Answer: It depends on the separator in `GOPROXY`:
- **Comma after the proxy:** the go command tries the next proxy only after a 404 or 410 response.
- **Pipe (`|`) after the proxy:** it tries the next one after any error.
- **Any other error status with a comma:** for example 403, it does not fall back to later entries.

The default is `https://proxy.golang.org,direct`.
Sources: doc/go1.15.md:102-111; ref/mod.md:3713-3740; doc/modules/managing-dependencies.md:577-582

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus roots). The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18; before that GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, giving it the module path, e.g. `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the `-fuzz` value is a regex that matches a single fuzz test. By default the package's other tests run before fuzzing starts. Fuzzing can run indefinitely if it finds no errors, so you decide how long to run it. Plain `go test` runs a fuzz test like a unit test, using only the seed corpus. Fuzzing should be run on a platform with coverage instrumentation (currently AMD64 and ARM64).
Sources: doc/security/fuzz/index.md:72-93

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails.
Sources: searched the whole index (no matches for django or rails)

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform or Ansible.
Sources: searched the whole index (no matches for terraform or ansible)

## go-22
Answer: NOT DOCUMENTED. The documents have no material on machine-learning training or blockchain nodes ("blockchain" does not appear at all).
Sources: searched the whole index; doc/index.html:extracted-lines:273-277

## go-23
Answer: NOT DOCUMENTED. The GC guide explains how GOGC is set (the `GOGC` environment variable or `SetGCPercent`), the `GOGC=off` option, and examples at 50, 100 and 200, but it never states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-127

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the default Google-run public module proxy but do not say how many modules it serves.
Sources: doc/modules/managing-dependencies.md:560-568; ref/mod.md:3713-3740, 3868-3873