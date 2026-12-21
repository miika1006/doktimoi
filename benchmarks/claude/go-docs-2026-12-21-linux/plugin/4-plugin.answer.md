## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release also added `min` and `max`.
Sources: doc/go1.21.md:38-52

## go-04
Answer: Not since Go 1.22. Before Go 1.22, the variables declared by a "for" loop were created once and updated on each iteration, so closures shared them. The workaround was to pass the variable as an argument or write `v := v`. In Go 1.22 each iteration creates new variables, which removes these accidental sharing bugs. For files that require Go 1.22 or newer (through go.mod or a per-file build constraint), `vet` no longer reports such references.
Sources: doc/go1.22.md:26-34; doc/go1.22.md:133-143; doc/faq.md:1446-1518

## go-05
Answer: Starting with Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the cgroup that contains the process. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. Before 1.25, the default was the number of logical CPUs at startup (`runtime.NumCPU`).
Sources: doc/go1.25.md:100-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B` (for example `0b1011`; added in Go 1.13). Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:37-57

## go-08
Answer: Since Go 1.24, where a type alias may be parameterized like a defined type. For now the feature can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It works together with `GOGC` and is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod sets a suggested minimum toolchain, which may be newer than the strict `go` minimum. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:174-176; ref/mod.md:629-650

## go-11
Answer: Yes, as of Go 1.21. `-pgo` now defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and, if it is there, uses it for profile-guided optimization. PGO was a preview in Go 1.20.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: By default, `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders depend on the DBMS and driver. For example, the Postgres `pq` driver uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-28; doc/database/prepared-statements.md:5-12

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix count as unstable and are not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

## go-15
Answer: The lexical keywords listed are `module`, `go`, `require`, `replace`, `exclude` and `retract`. The reference also documents a `toolchain` directive.
Sources: ref/mod.md:397-401; ref/mod.md:629-650

## go-16
Answer: `GOPROXY` holds a list of proxies, and the separator after each URL decides what happens on an error. After a comma, the go command moves on to the next source only on a 404 (Not Found) or 410 (Gone) response. After a pipe (`|`), it moves on after any error, including timeouts. It works down the list until it gets a successful response or a terminal error.
Sources: ref/mod.md:2895-2906; ref/mod.md:4470-4473

## go-17
Answer: 5 MiB. The work is 8 + 1 + 1 = 10 MiB, and GOGC 50 gives 50% of that. Yes, the root set (stacks and globals) counts, but only as of Go 1.18; before that, GOGC counted only the live heap. Formula: target heap = live heap + (live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, given the module path. In the tutorial: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The `-fuzz` flag takes a regex that matches a single fuzz test. All other tests in the package run first. Fuzzing continues until it finds a failing input or you cancel it (for example with Ctrl^C). Without `-fuzz`, fuzz tests run like unit tests against the seed corpus. Useful flags:
- `-fuzztime`: defaults to running indefinitely.
- `-fuzzminimizetime`: defaults to 60 seconds; set it to 0 to turn minimization off.
- `-parallel`: defaults to `$GOMAXPROCS`.

Run it on a platform with coverage instrumentation (currently AMD64 and ARM64).
Sources: doc/security/fuzz/index.md:74-93; doc/security/fuzz/index.md:181-199

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Rails. The closest material is a tutorial on writing a RESTful web service in Go with the Gin framework.
Sources: doc/tutorial/web-service-gin.md:6-35

## go-21
Answer: NOT DOCUMENTED. Terraform and Ansible appear nowhere in the documents. The FAQ only says Go is widely used in cloud computing and names Docker and Kubernetes as examples.
Sources: doc/faq.md:202-219

## go-22
Answer: NOT DOCUMENTED. The documents do not cover machine learning or blockchain. The FAQ mentions Go being used for SRE and large-scale data processing at Google.
Sources: doc/faq.md:189-198

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, how to set it (the `GOGC` environment variable or `SetGCPercent`) and `GOGC=off`, and its examples use GOGC 100, but it never says what the default value is.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/gc-guide.html:extracted-lines:129-157

## go-24
Answer: NOT DOCUMENTED. The documents only say that by default the go command uses the Go module mirror proxy.golang.org (run by Google) for public modules. They give no count of modules.
Sources: ref/mod.md:3507-3516; doc/modules/managing-dependencies.md:550-553; doc/go1.13.md:23-30