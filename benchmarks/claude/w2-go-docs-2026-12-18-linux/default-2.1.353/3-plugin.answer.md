Searches are done. 19 of the 24 questions are answered in the docs and 5 are not (go-20 to go-24).

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build very hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass data between goroutines over channels rather than sharing variables.
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. Go 1.21 also added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:36-51; doc/go1.21.md:932-938

## go-04
Answer: Not since Go 1.22. Before that, a for loop's variables were created once and updated on each iteration, so closures shared them. In Go 1.22 each iteration creates new variables, so this accidental sharing no longer happens. This applies to files that require Go 1.22 or newer through go.mod or a build constraint, and `vet` no longer reports these captures there. In older code, pass the variable as an argument to the closure.
Sources: doc/go1.22.md:26-33; doc/go1.22.md:133-143; doc/faq.md:1481-1498; doc/faq.md:1515-1518

## go-05
Answer: Since Go 1.25 on Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit. On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the CPU count or cgroup limit changes. In Kubernetes the cgroup limit usually matches the "CPU limit" option. The "CPU requests" option is ignored. Before Go 1.25 the default was simply the number of logical CPUs (`runtime.NumCPU`).
Sources: doc/go1.25.md:100-112

## go-06
Answer: Benchmarks showed about 5% better performance and binaries about 2% smaller. It shipped in Go 1.17 and was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, such as `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-44; doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24, where a type alias can have type parameters like a defined type. In 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and other memory the runtime manages, and works together with GOGC. It is respected even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:150-172

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the `go` minimum. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-53; doc/go1.21.md:167-176; ref/mod.md:629-650

## go-11
Answer: Yes, since Go 1.21, where `-pgo` defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and, if it is there, uses it for profile-guided optimization. Most programs gained 2–7%.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12

## go-14
Answer: No. A pre-release such as `vx.x.x-beta.2` has no stability guarantees. Versions with a pre-release suffix, or with major version 0, are not bound by compatibility rules, so `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

## go-15
Answer: `module`, `go`, `require`, `replace`, `exclude` and `retract`. Note that the docs also describe a `toolchain` directive (see go-10), even though this keyword list leaves it out.
Sources: ref/mod.md:397-398; ref/mod.md:629-650

## go-16
Answer: If no modules are found, the go command tries the next entry in the `GOPROXY` list, and reports an error when no entries are left. With comma separators it moves on only after a 404 or 410 response. With `|` it moves on after any error. If modules are found but none contains the package, it reports an error instead.
Sources: ref/mod.md:303-312; doc/go1.15.md:102-111

## go-17
Answer: 5 MiB of new memory: 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set (stacks and globals) counts: target heap = live heap + (live heap + GC roots) × GOGC/100. Roots have been included only since Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example.com/greetings`, which prints "go: creating new go.mod: module example.com/greetings".
Sources: doc/tutorial/create-module.html:extracted-lines:24-65

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the `-fuzz` value is a regex that matches a single fuzz test. By default, all other tests in the package run before fuzzing starts. Fuzzing can run forever if it finds no errors, so you decide how long it runs. Plain `go test` (or `go test -run=FuzzName`) runs only the seed corpus, as a unit test. Fuzz tests must be in `*_test.go` files.
Sources: doc/security/fuzz/index.md:74-89; doc/security/fuzz/index.md:43; doc/tutorial/fuzz.md:293-302

## go-20
Answer: NOT DOCUMENTED. Django and Ruby on Rails appear nowhere in the docs; the only related material is general advice, such as on memory limits in deployments.
Sources: doc/gc-guide.html:extracted-lines:203-209

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and provisioning are not mentioned anywhere in the docs.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The docs do not cover machine learning or blockchain nodes; "blockchain" appears nowhere.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains the GOGC formula, its examples with values 50, 100 and 200, and how to set it with the `GOGC` variable or `SetGCPercent` (or `GOGC=off`), but it never states a default value.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The docs describe proxy.golang.org as the default public, Google-run module mirror but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3507-3516