## go-01
Answer: No. Go has no ternary operator (`?:`). Write an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/effective_go.html:extracted-lines:1549-1561; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice; it does not remove slice elements. Go 1.21 also added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: Not from Go 1.22 on. In Go 1.22, loop variables are created anew for each iteration, so a closure no longer risks using a variable after the loop has updated it. This applies to files that require Go 1.22 or newer through go.mod or a per-file build constraint. For such files, `vet` no longer reports these references. Under the older rules, the FAQ's fix is to pass the variable as an argument to the closure, which creates a new variable each iteration.
Sources: doc/go1.22.md:129-143; doc/faq.md:1476-1494

## go-05
Answer: On Linux, the runtime looks at the CPU bandwidth limit of the cgroup that contains the process. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit. In Kubernetes this limit usually corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all operating systems, the runtime also updates GOMAXPROCS periodically when the CPU count or the cgroup limit changes. Both behaviors turn off if GOMAXPROCS is set manually, either with the environment variable or with `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`. This behavior was introduced in Go 1.25.
Sources: doc/go1.25.md:94-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`. Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit. Both were added in Go 1.13.
Sources: doc/go1.13.md:37-44; doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24. The feature could be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25. Starting with Go 1.28, declaring a generic type alias requires language version Go 1.24 or later. Before that, an oversight meant the compiler checked for Go 1.23.
Sources: doc/go1.24.md:18-25; doc/go1.28.md:112-119

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, and it is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-164; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. A form like `<name>+auto` sets the starting toolchain. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the `go` line's strict minimum. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:50-60; doc/go1.21.md:167-176; ref/mod.md:629-650

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, and the go command uses a file named `default.pgo` in the main package's directory if one exists. PGO was a preview in Go 1.20.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two. `DB.SetMaxIdleConns` changes that limit. By default an idle connection stays in the pool until it is needed again; `SetConnMaxIdleTime` can release idle connections later.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A version with a pre-release suffix, or with major version 0, counts as unstable and is not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:73-75

## go-15
Answer: The "Lexical elements" section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference's grammar also includes `tool` and `ignore` directives, and it documents `toolchain` and `godebug` directives. `ignore` was added in Go 1.25 and `godebug` in Go 1.23.
Sources: ref/mod.md:381-400; ref/mod.md:471-485; ref/mod.md:629-677; doc/go1.25.md:43-47; doc/go1.23.md:93-95

## go-16
Answer: GOPROXY is a list of proxies, and the go command contacts each in order until it gets a successful response or a terminal error. A proxy answers 404 (Not Found) or 410 (Gone) when it doesn't have the module. If the proxy URL is followed by a comma, the go command moves to the next URL only after a 404 or 410; any other error is terminal. If it is followed by a pipe (`|`), the go command moves to the next source after any error, including timeouts.
Sources: ref/mod.md:4464-4482

## go-17
Answer: 5 MiB. The work is 8 + 1 + 1 = 10 MiB, and 50% of that is 5 MiB, using target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set (stacks and globals) counts, but only as of Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`. In general, run `go mod init` with your module path; it prints `go: creating new go.mod: module example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=FuzzTestName`. The `-fuzz` flag takes a regex that matches a single fuzz test. By default, the package's other tests run before fuzzing starts. Without `-fuzz`, `go test` runs only the seed corpus, like a unit test. You decide how long fuzzing runs, and it may run indefinitely if it finds no errors. Fuzz tests must be in `*_test.go` files. Fuzzing should run on a platform with coverage instrumentation (currently AMD64 and ARM64).
Sources: doc/security/fuzz/index.md:43; doc/security/fuzz/index.md:74-93; doc/security/fuzz/index.md:184-189; doc/tutorial/fuzz.md:293-302

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails; searches for deployment only found unrelated passages, such as JSON v2 migration and memory-limit advice.
Sources: doc/jsonv2-migration.md:248-255; doc/gc-guide.html:extracted-lines:203-209

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and infrastructure provisioning do not appear anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents do not cover training machine learning models or running blockchain nodes; "blockchain" appears in no source.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC with worked examples at values 50, 100 and 200, and covers `GOGC=off`, but never says which value is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents define a module proxy as a web server implementing the GOPROXY protocol, but give no count of modules served by the public proxy.
Sources: ref/mod.md:4697-4743; ref/mod.md:4464-4482