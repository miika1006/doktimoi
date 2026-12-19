## go-01
Answer: No. Go has no ternary `?:` operator. Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions; the if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. The same release added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: No, not since Go 1.22. Before 1.22, a for loop created its variables once and updated them on each iteration, so closures shared them. The workaround was to pass the variable to the closure as an argument. In Go 1.22 each iteration creates new variables, which removes the accidental sharing. Since then, vet no longer reports such references in files that require Go 1.22 or newer.
Sources: doc/go1.22.md:26-33; doc/go1.22.md:133-143; doc/faq.md:1481-1518

## go-05
Answer: From Go 1.25, on Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this usually corresponds to the "CPU limit" option. The runtime also updates `GOMAXPROCS` periodically if the CPU count or cgroup limit changes. The "CPU requests" option is ignored. Before 1.25, the default was the number of logical CPUs at startup.
Sources: doc/go1.25.md:100-112

## go-06
Answer: Go 1.17 introduced the register-based calling convention. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-57

## go-08
Answer: Since Go 1.24: a type alias can now be parameterized like a defined type. In 1.24 the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. It covers the Go heap and all other memory the runtime manages, and it applies even when `GOGC=off`.
Sources: doc/go1.19.md:150-166

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The `toolchain` directive sets a suggested minimum toolchain, which may be newer than the strict minimum set by the `go` line. If the `toolchain` line is omitted, it is treated as `toolchain goV`, where V is the version on the `go` line.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:124-146; doc/go1.21.md:167-176

## go-11
Answer: Yes, from Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it for profile-guided optimization. In Go 1.20, PGO was only a preview.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two by default. You can change the limit with `DB.SetMaxIdleConns`. Idle connections stay in the pool until needed unless you also set `DB.SetConnMaxIdleTime`.
Sources: doc/database/manage-connections.md:45-54; doc/database/manage-connections.md:63-67

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the `pq` Postgres driver uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix are unstable and not subject to compatibility requirements, so `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

## go-15
Answer: The reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:397-398

## go-16
Answer: It depends on the separator in `GOPROXY`. After a comma, the go command tries the next entry only if the proxy returns 404 (Not Found) or 410 (Gone). After a pipe, it tries the next entry on any error. With the default `https://proxy.golang.org,direct`, a 404 or 410 makes it connect directly to the module's version control system. Other error statuses do not fall through to later entries.
Sources: doc/go1.15.md:102-111; doc/modules/managing-dependencies.md:574-590; ref/mod.md:3728-3740

## go-17
Answer: 5 MiB. The amount of GC work is 10 MiB (8 heap + 1 stacks + 1 globals), and GOGC 50 allows 50% of that as new memory. Yes, the root set counts, using the formula target = live heap + (live heap + GC roots) × GOGC/100. Roots have been included only since Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, for example `go mod init example.com/hello`, which prints "go: creating new go.mod: module example.com/hello".
Sources: doc/tutorial/call-module-code.html:extracted-lines:1-32; doc/tutorial/fuzz.md:76-79

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the `-fuzz` value is a regex that matches a single fuzz test. By default, the package's other tests run first. Without `-fuzz`, plain `go test` (or `go test -run=FuzzName`) only runs the seed corpus as a unit test. Fuzzing can run indefinitely, so you decide how long it runs. It should run on a platform with coverage instrumentation (currently AMD64 and ARM64).
Sources: doc/security/fuzz/index.md:74-93; doc/security/fuzz/index.md:184-189; doc/tutorial/fuzz.md:293-302

## go-20
Answer: NOT DOCUMENTED. The corpus does not mention Django or Ruby on Rails; the search found only unrelated deployment notes, such as when to use a memory limit.
Sources: doc/gc-guide.html:extracted-lines:203-209; doc/go1.18.md:36-43

## go-21
Answer: NOT DOCUMENTED. A search for Terraform, Ansible or provisioning found nothing in the corpus.
Sources: none

## go-22
Answer: NOT DOCUMENTED. Blockchain appears in no document, and nothing found covers training machine learning models in Go.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains that GOGC is set through the `GOGC` environment variable or `SetGCPercent`, and uses GOGC=100 in examples, but never says what the default is.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the default public, Google-run module proxy and mirror, but give no count of the modules it serves.
Sources: ref/mod.md:3868-3890; doc/modules/managing-dependencies.md:550-568