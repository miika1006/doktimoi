All 24 questions are answered below. Five (go-20 to go-24) aren't covered by the documents. Line references for `.html` files point to the indexed text extracted from the page, not to lines in the HTML source.

## go-01
Answer: No. Go has no ternary operator (`?:`). Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was often used to write very hard-to-read expressions; the longer `if-else` form is clearer, and a language only needs one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Use goroutines and channels for higher-level coordination, for example so that only one goroutine at a time is responsible for a given piece of data. The `sync` and `sync/atomic` packages are fine for simple tasks such as reference counts or small-scale mutual exclusion. Large programs usually use both approaches.
Sources: doc/faq.md:1287-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map, and on a slice it zeroes all the elements. Go 1.21 also added `reflect.Value.Clear`, which does the same.
Sources: doc/go1.21.md:38, 46-50, 925-938

## go-04
Answer: Not since Go 1.22. Each loop iteration now creates new variables, which avoids accidental sharing. This applies to code that requires Go 1.22 or newer, set by go.mod or a per-file build constraint, and `vet` no longer warns about such captures there. Before 1.22, the variables were created once and shared, so you had to pass the value into the closure as an argument.
Sources: doc/go1.22.md:24-32, 133-143; doc/faq.md:1481-1494

## go-05
Answer: Starting with Go 1.25 on Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this matches the "CPU limit" option; the "CPU requests" option is ignored. The runtime also updates the value periodically if the CPU count or the limit changes. Both behaviours turn off if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`), or you can disable them with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B` (for example `0b1011`). Yes, since Go 1.13 you can group the digits of any number literal with underscores (for example `0b_1010_0110`, `1_000_000`). An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, a type alias can have type parameters like a defined type. In 1.24 you can still disable this with `GOEXPERIMENT=noaliastypeparams`, but that setting is removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and other memory the runtime manages, and it still applies when `GOGC=off`.
Sources: doc/go1.19.md:149-170; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The form `<name>+auto` sets the starting default instead. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the strict minimum set by the `go` line.
Sources: doc/toolchain.md:40-64; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21: the `-pgo` build flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the `go` command uses it for PGO. `-pgo=off` turns it off. In Go 1.20, `auto` was not the default and only worked with a single main package.
Sources: doc/go1.21.md:180-189, 260-268; doc/go1.20.md:153-162

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database and driver. Many use `?`, but the pq driver for Postgres uses forms like `$1`.
Sources: doc/database/sql-injection.md:5-23; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release such as `vx.x.x-beta.2` carries no stability guarantees, and unstable versions are not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`. A v1 or higher version signals stability except for its pre-release versions.
Sources: doc/modules/version-numbers.md:73-78, 207-208; ref/mod.md:130-133

## go-15
Answer: The go.mod grammar lists `module`, `go`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`. Go 1.21 release notes also describe a `toolchain` directive. Each line holds one directive (a keyword followed by arguments), and a keyword can be factored out of adjacent lines into a block.
Sources: ref/mod.md:337-360, 471-486; doc/go1.21.md:174-175

## go-16
Answer: It depends on the separator after that proxy in `GOPROXY`. After a comma, the `go` command moves on to later sources only on a 404 (Not Found) or 410 (Gone) response. After a pipe (`|`), it moves on after any error, including timeouts. Proxies are tried in order until one succeeds or a terminal error occurs. The list may also include `direct` or `off`.
Sources: ref/mod.md:2895-2906, 4466-4472

## go-17
Answer: 5 MiB, because GOGC 50 means 50% of the 10 MiB of work. Yes, the root set counts: target heap = live heap + (live heap + GC roots) × GOGC/100. This has been true only since Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, run with the module path: `go mod init example.com/greetings`, which prints "creating new go.mod". The caller module later uses `go mod init example.com/hello`.
Sources: doc/tutorial/create-module.html:extracted-lines:24-65; doc/tutorial/call-module-code.html:extracted-lines:1-32

## go-19
Answer: Run `go test` with the `-fuzz` flag and a regex that matches a single fuzz test, for example `go test -fuzz=FuzzTestName` or `go test -fuzz=Fuzz`. By default, the package's other tests run first. Without `-fuzz`, fuzz tests only run their seed corpus, like unit tests. `-fuzztime` (for example `-fuzztime 10s`) limits how long fuzzing runs; otherwise it can run indefinitely. Fuzz tests must be in `*_test.go` files.
Sources: doc/security/fuzz/index.md:72-89, 43; doc/tutorial/fuzz.md:293-320

## go-20
Answer: NOT DOCUMENTED. Django and Ruby on Rails don't appear anywhere in the documents.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Terraform and Ansible don't appear anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. "Blockchain" doesn't appear anywhere, and no document covers training machine learning models in Go.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains that GOGC is set with the `GOGC` environment variable or `SetGCPercent`, that `GOGC=off` disables the GC, and gives examples with values of 100, 50 and 200, but it never says which value is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents define a module proxy and the GOPROXY protocol but give no count of modules served by the public proxy.
Sources: ref/mod.md:2883-2906, 4736-4739