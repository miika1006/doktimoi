I found answers to 20 of the 24 questions. Four are not covered by the docs: go-20, go-21, go-22 and go-24. go-23 is also not answered directly: the docs only show 100 as an example GOGC value, not as the default. For go-15, `ref/mod.md` contradicts itself on which keywords are allowed; both lists are given below.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." For higher-level coordination, use goroutines and channels. For example, you can structure the program so that only one goroutine at a time is responsible for a particular piece of data.
Sources: doc/faq.md:1297-1309; doc/effective_go.html:2726-2727

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice.
Sources: doc/go1.21.md:46-50; doc/go1.21.md:935-938

## go-04
Answer: Not since Go 1.22. Before that, every iteration used the same loop variable, so closures shared it and could all print the last value (e.g. `c, c, c`). The workarounds were to pass the value as an argument or write `v := v`. That behaviour was considered a mistake, and Go 1.22 creates a new variable for each iteration. `go vet` helps detect the old problem.
Sources: doc/faq.md:1472-1518

## go-05
Answer: Since Go 1.25, on Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored.
- On all OSes, the runtime also periodically updates `GOMAXPROCS` when the CPU count or the cgroup limit changes.
- Both behaviours are turned off if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS`).
- They can also be turned off explicitly with `GODEBUG` `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:96-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B` (e.g. `0b1011`), available since Go 1.13. Digits can be grouped with underscores, e.g. `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Go 1.24. Go 1.23 had only preview support: it needed `GOEXPERIMENT=aliastypeparams` and did not work across package boundaries. The Go 1.28 draft notes say that, by an oversight, the compiler and `go/types` checked for language version 1.23 instead of 1.24.
Sources: doc/go1.24.md:21-24; doc/go1.23.md:39-42; doc/go1.28.md:112-115

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`.
- The limit covers the Go heap and all other memory the runtime manages.
- It excludes external memory, such as mappings of the binary itself or memory managed in other languages.
- It works together with `GOGC` and is respected even when `GOGC=off`.
Sources: doc/go1.19.md:149-164; doc/gc-guide.html:643-645

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which enables automatic toolchain switching. The form `<name>+auto` sets the starting default (e.g. `go1.21.3+auto`), and the default can be changed with `go env -w`. The `toolchain` directive declares a suggested toolchain, which takes precedence over the `go` line when choosing a toolchain. Its version cannot be lower than the `go` directive's version. The `go` line itself sets the minimum required Go version.
Sources: doc/toolchain.md:13-38, 52-62, 134-135; ref/mod.md:629-631

## go-11
Answer: Effectively yes, since Go 1.21. If a `default.pgo` file is in the main package's directory, `go build` detects it automatically and enables PGO. Otherwise a profile path can be given with the `-pgo` flag, which was added in Go 1.20.
Sources: doc/pgo.md:53-56; doc/go1.21.md:185-187; doc/go1.20.md:154-157

## go-12
Answer: Two. By default, `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`; raising it can avoid frequent reconnects in programs with a lot of parallelism.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the `pq` Postgres driver uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-25

## go-14
Answer: No. A pre-release version (e.g. `vx.x.x-beta.2`) marks a milestone such as an alpha or beta and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-79

## go-15
Answer: The lexical section of `ref/mod.md` lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The EBNF grammar in the same file also includes `tool` and `ignore` directives. Elsewhere the documents also describe a `toolchain` directive.
Sources: ref/mod.md:397-398; ref/mod.md:475-485; ref/mod.md:629; doc/modules/gomod-ref.md:726

## go-16
Answer: For each entry in `GOPROXY`, the go command asks for every module path that might provide the package. If that proxy finds no modules, the go command tries the next entry, and reports an error when no entries are left.
- If modules are found but none contain the package, it reports an error.
- The default list is `https://proxy.golang.org,direct`.
- Fallback to the next entry happens only after a 404 or 410 response. Any other error status, or an unreachable proxy, stops the search (when entries are comma-separated).
- With a pipe (`|`) separator, it tries the next proxy after any error.
Sources: ref/mod.md:294-311; ref/mod.md:3735-3759; doc/go1.13.md:151-159; doc/go1.15.md:107-110

## go-17
Answer: 5 MiB. The formula is Target heap = Live heap + (Live heap + GC roots) × GOGC/100, so 50% of the 10 MiB of work is 5 MiB. Yes, the root set counts, but only as of Go 1.18; before that, GOGC counted only the live heap.
Sources: doc/gc-guide.html:433-455

## go-18
Answer: `go mod init example/hello`, which prints `go: creating new go.mod: module example/hello`.
Sources: doc/tutorial/getting-started.html:105-126

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. Optional settings include:
- `-fuzztime`: total time or number of iterations; by default it runs indefinitely.
- `-fuzzminimizetime`: time per minimization attempt, default 60 seconds; `0` turns minimization off.
- `-parallel`: number of fuzzing processes, default `$GOMAXPROCS`.
Sources: doc/security/fuzz/index.md:179-199

## go-20
Answer: NOT DOCUMENTED. Searches for Django, Rails and deployment found nothing on this in the documents.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Searches for Terraform and Ansible returned no matches in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents do not cover machine learning or blockchain; "machine" appears only in unrelated contexts such as compiling to machine code.
Sources: doc/index.html:14; doc/faq.md:290

## go-23
Answer: NOT DOCUMENTED. The GC guide uses GOGC=100 only as a worked example. It says GOGC can be set with the `GOGC` environment variable or `SetGCPercent`, and turned off with `GOGC=off`, but it does not state a default.
Sources: doc/gc-guide.html:416-447, 480-492

## go-24
Answer: NOT DOCUMENTED. The documents describe `proxy.golang.org` as the default `GOPROXY` entry but give no count of the modules it serves.
Sources: ref/mod.md:3755-3759; doc/go1.13.md:151-155