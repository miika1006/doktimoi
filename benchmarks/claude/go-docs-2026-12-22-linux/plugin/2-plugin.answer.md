I have all the evidence I need and am writing up the answers now.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ explains that the designers had seen `?:` used too often to build impenetrably complex expressions, and that the longer `if-else` form is clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/effective_go.html:extracted-lines:1549-1561; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. In the same release, `reflect.Value.Clear` was added to do the same thing.
Sources: doc/go1.21.md:38-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before that, the variables declared by a `for` loop were created once and updated on each iteration. In Go 1.22, each iteration creates new variables, which avoids accidental sharing bugs. With the older behaviour, the FAQ's workaround is to pass the variable to the closure as an argument, which binds the current value.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: In Go 1.25, on Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this usually corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all OSes, the runtime also updates `GOMAXPROCS` periodically when the CPU count or cgroup limit changes. Both behaviours are turned off automatically if you set `GOMAXPROCS` yourself, either with the environment variable or with `runtime.GOMAXPROCS`. You can also turn them off with `GODEBUG` `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: The register-based calling convention came in Go 1.17. Benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`. Yes, digits can be grouped: since Go 1.13, underscores can separate the digits of any number literal, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, which fully supports generic (parameterized) type aliases. In Go 1.24 you could still turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, and it is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod sets a suggested minimum toolchain, which may be newer than the strict `go` minimum. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:167-176; ref/mod.md:629-637

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, and the go command uses a pprof CPU profile named `default.pgo` in the main package's directory if one is there. `-pgo=off` turns PGO off, and `-pgo=/path/to/profile` uses a specific profile. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/go1.21.md:178-187; doc/pgo.md:55-71

## go-12
Answer: By default, an `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders vary by DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-25; doc/database/prepared-statements.md:9-12

## go-14
Answer: No. A version with a pre-release suffix, such as `-beta`, is unstable and is not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:73-76

## go-15
Answer: The documented go.mod directives are `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `ignore`, `exclude`, `replace` and `retract`. The EBNF grammar in the Modules Reference lists Module, Go, Tool, Ignore, Require, Exclude, Replace and Retract. `toolchain` and `godebug` are documented as separate directives.
Sources: ref/mod.md:471-495; ref/mod.md:629-637; doc/modules/gomod-ref.md:219-256

## go-16
Answer: `GOPROXY` holds a list of proxy URLs, and the go command contacts them in order. A 404 (Not Found) or 410 (Gone) means the module is not on that proxy. If the URL is followed by a comma, the command moves on to the next source only after a 404 or 410. If it is followed by a pipe (`|`), it moves on after any error, including timeouts. The list may also include `direct` or `off`.
Sources: ref/mod.md:2879-2906; ref/mod.md:4466-4472

## go-17
Answer: 5 MiB. The work is 8 + 1 + 1 = 10 MiB, and 50% of that is 5 MiB, from the formula New heap = (Live heap + GC roots) × GOGC/100. Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, given the module path. The tutorial uses `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. Since Go 1.18 there are also the `-fuzztime` and `-fuzzminimizetime` options, and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:181-189; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. Django and Ruby on Rails do not appear anywhere in the documents.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and infrastructure provisioning do not appear anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents do not cover machine-learning training or blockchain nodes. They only point to the Go Wiki and pkg.go.dev for other Go resources.
Sources: doc/index.html:extracted-lines:273-277; doc/faq.md:993-998

## go-23
Answer: NOT DOCUMENTED. The GC guide gives examples with GOGC set to 100, 50 and 200, and explains how to set it with the `GOGC` environment variable or `SetGCPercent`, or turn it off with `GOGC=off`. It never says what the default value is.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say the go command uses the Go module mirror (proxy.golang.org) for public modules by default, but they give no count of the modules it serves.
Sources: ref/mod.md:3507-3516; doc/go1.13.md:23-30