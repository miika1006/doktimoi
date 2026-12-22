## go-01
Answer: No. Go has no ternary `?:` operator. Write an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating."
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map, or zeroes all elements of a slice. The same release added the matching `reflect` method `Value.Clear`.
Sources: doc/go1.21.md:38-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before that, the variables declared by a `for` loop were created once and updated on each iteration, so closures shared them. One workaround was to pass the variable as an argument to the closure. In Go 1.22 each iteration creates new variables, to avoid accidental sharing bugs. The transition tooling from the proposal still works as it did in Go 1.21.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: From Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit generally corresponds to the "CPU limit" option. The runtime ignores the "CPU requests" option.
- On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the logical CPU count or the cgroup limit changes.
- Both behaviours are turned off if you set `GOMAXPROCS` yourself, through the environment variable or `runtime.GOMAXPROCS`.
- You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: About 5% faster on benchmarks, with binaries typically about 2% smaller. This came in Go 1.17 and was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-382

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`. This arrived in Go 1.13. Digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-44; doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24, where a type alias may be parameterized like a defined type. In Go 1.24 you could still turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. You set it with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which enables toolchain switching. The `toolchain` directive in go.mod sets a suggested minimum toolchain, which may be newer than the strict minimum given by the `go` line.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:155-176

## go-11
Answer: Yes, from Go 1.21 (it was a preview in Go 1.20). PGO is on by default for binaries that have a `default.pgo` profile in the main package directory. Most programs in a representative set saw a 2–7% improvement.
Sources: doc/go1.21.md:260-268

## go-12
Answer: By default an `sql.DB` keeps two idle connections at any given moment. You can change the limit with `DB.SetMaxIdleConns`. By default an idle connection stays in the pool until it is needed again. `DB.SetConnMaxIdleTime` can release idle connections later.
Sources: doc/database/manage-connections.md:45-54; doc/database/manage-connections.md:63-67

## go-13
Answer: No. Placeholders vary with the database system and driver. Some use `?`, but the pq driver for Postgres uses a form like `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` signals an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:99-101

## go-15
Answer: The lexical rules list these keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:383-399

## go-16
Answer: `GOPROXY` holds a list of proxy URLs, and the go command tries them in order. What happens next depends on the separator after a URL:
- **Comma:** the go command moves to the next source only after a 404 (Not Found) or 410 (Gone) response. A proxy returns one of these to say it doesn't have the module.
- **Pipe:** the go command moves on after any error, including timeouts.

The list may also include the keywords `direct` or `off`.
Sources: ref/mod.md:2895-2906; ref/mod.md:4470-4476

## go-17
Answer: 5 MiB. That is 50% of the 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals), from target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only from Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init` creates it. The tutorial runs `$ go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=Fuzz`, as the tutorial does. `go test` also takes `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/tutorial/fuzz.md:308-310; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. Searches for Django, Ruby and Rails found nothing in the documents.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Searches for Terraform and Ansible found nothing in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. Blockchain appears nowhere in the documents, and the search found no machine-learning guidance.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains how to set GOGC (the `GOGC` environment variable or `SetGCPercent`, and `GOGC=off` to turn the GC off) and uses 100 in its examples, but it never says what the default value is.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/gc-guide.html:extracted-lines:129-157

## go-24
Answer: NOT DOCUMENTED. The documents define a module proxy and show how to prompt proxy.golang.org with `go list`, but they give no count of the modules it serves.
Sources: ref/mod.md:4736-4739; doc/modules/publishing.md:25-83