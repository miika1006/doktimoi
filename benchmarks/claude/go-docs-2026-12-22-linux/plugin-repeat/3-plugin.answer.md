## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build hard-to-read expressions, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/effective_go.html:extracted-lines:1549-1561; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the `clear` built-in, along with `min` and `max`. It deletes all elements from a map and zeroes all elements of a slice. The same release added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before that, the variables declared by a `for` loop were created once and updated on each iteration, so closures shared them. From Go 1.22 each iteration creates new variables, which avoids accidental sharing. With the old behaviour, the fix was to pass the variable to the closure as an argument.
Sources: doc/go1.22.md:24-32; doc/faq.md:1481-1494

## go-05
Answer: This is from Go 1.25. On Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. On all operating systems the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. In Kubernetes the cgroup limit usually corresponds to the "CPU limit" option. The "CPU requests" option is not considered. Both behaviours turn off if `GOMAXPROCS` is set manually, through the environment variable or `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: The change came in Go 1.17. Benchmarks showed performance improvements of about 5% and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`; this arrived in Go 1.13. Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:32-57

## go-08
Answer: Since Go 1.24. It could be disabled with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25. Because of an oversight, the compiler checked for language version 1.23. From Go 1.28, declaring a generic type alias requires `go 1.24` or later in `go.mod`.
Sources: doc/go1.24.md:18-25; doc/go1.28.md:108-119

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on automatic toolchain switching. The alternative form `<name>+auto` sets the starting default toolchain. The `toolchain` directive declares a suggested minimum toolchain, which may be newer than the `go` line, for example `toolchain go1.21.0`. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:40-60; ref/mod.md:629-650; doc/go1.21.md:167-176; doc/modules/gomod-ref.md:221-227

## go-11
Answer: Yes, from Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, and the go command uses a file named `default.pgo` in the main package's directory if one is present. `-pgo=off` turns PGO off, and `-pgo=/path/to/profile` uses a specific profile instead. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/go1.21.md:178-187; doc/go1.21.md:260-268; doc/pgo.md:55-71

## go-12
Answer: By default `sql.DB` keeps two idle connections. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders vary by database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-33; doc/database/querying.md:59-62

## go-14
Answer: No. A version with a pre-release suffix (for example `-beta`) counts as unstable and has no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:73-76

## go-15
Answer: The Lexical elements section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. However, the grammar in the same reference also defines `tool` and `ignore` directives, and the reference documents a `toolchain` directive as well.
Sources: ref/mod.md:397-398; ref/mod.md:471-495; ref/mod.md:629-650

## go-16
Answer: `GOPROXY` is a list of proxies that the go command tries in order. If an entry is followed by a comma, it moves to the next source only after a 404 (Not Found) or 410 (Gone) response. If an entry is followed by a pipe (`|`), it moves on after any error, including timeouts. With a comma, any other error is printed and the go command does not fall back.
Sources: ref/mod.md:2895-2906; ref/mod.md:4466-4473; ref/mod.md:3931-3935

## go-17
Answer: The guide's formula is new heap = (live heap + GC roots) × GOGC/100. Here that is 10 MiB × 50% = 5 MiB. Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, given the module path (for example `go mod init example/data-access`). It creates the go.mod file and turns on dependency tracking. I did not find a document titled "Getting started"; the documents I found that use this command are the call-module-code and database-access tutorials.
Sources: doc/tutorial/call-module-code.html:extracted-lines:1-32; doc/tutorial/database-access.md:79-84

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. Other options include `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:181-186; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. Django and Ruby on Rails are not mentioned anywhere in the documents.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Terraform and Ansible are not mentioned anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents do not mention blockchain, and they do not cover training machine learning models in Go.
Sources: doc/faq.md:2048-2057

## go-23
Answer: NOT DOCUMENTED. The GC guide gives the GOGC formula and examples with GOGC values of 50, 100 and 200, but it never says which value is the default.
Sources: doc/gc-guide.html:extracted-lines:72-107

## go-24
Answer: NOT DOCUMENTED. The documents say the go command uses the Go module mirror (proxy.golang.org) by default for public modules, but they give no number of modules it serves.
Sources: ref/mod.md:3507-3516; doc/go1.13.md:23-30