I answered 21 of the 24 questions from the docs. go-20, go-21, go-22 and go-24 are not covered, and go-23 is only implied (the guide uses 100 as its baseline example but never calls it the default). Two places where documents differ: go-08 (a draft Go 1.28 note changes the version check) and go-15 (two lists of go.mod keywords that don't match).

## go-01
Answer: No. Go has no `?:` ternary operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left it out because it was often used to write very hard-to-read expressions; the longer `if`/`else` form is clearer, and a language needs only one conditional construct.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at a time, which rules out data races by design. The guide says this can be taken too far: a reference count may be best done with a mutex around an integer.
Sources: doc/effective_go.html:2709-2733; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map, and on a slice it sets every element to zero.
Sources: doc/go1.21.md:46-50

## go-04
Answer: Not since Go 1.22. Each iteration of a `for` loop now creates new variables, so closures no longer share one variable. Before 1.22 they did share it (e.g. printing `c, c, c`), and the fix was to pass the value as an argument to the closure or redeclare it with `v := v`. `go vet` could help catch the problem.
Sources: doc/go1.22.md:26-32; doc/faq.md:1444-1518

## go-05
Answer: Since Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit; in Kubernetes this generally matches the "CPU limit" option. On all OSes the runtime also updates `GOMAXPROCS` periodically if the CPU count or cgroup limit changes. The Kubernetes "CPU requests" option is ignored. Both behaviours turn off if `GOMAXPROCS` is set through the environment variable or `runtime.GOMAXPROCS`. They can also be disabled with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:96-121

## go-06
Answer: About 5% faster in benchmarks, with binaries about 2% smaller. Go 1.17 enabled it for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: The prefix is `0b` or `0B` (e.g. `0b1011`), added in Go 1.13. Yes, digits can be grouped with underscores, e.g. `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-39, 54-57

## go-08
Answer: Since Go 1.24. Go 1.23 had only preview support. In 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`, a setting scheduled for removal in Go 1.25. A separate document, the unreleased draft notes for Go 1.28, says the compiler checked for language version 1.23 by mistake. From Go 1.28, declaring a generic type alias will require language version `go 1.24` or later.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:39; doc/go1.28.md:10-13, 110-119

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable or `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and other memory the runtime manages, and is respected even when `GOGC=off`.
Sources: doc/go1.19.md:149-162

## go-10
Answer: The default is `GOTOOLCHAIN=auto` (set in `$GOROOT/go.env`), which turns on automatic toolchain switching. The `toolchain` directive declares a suggested toolchain, which takes precedence over the `go` line when the `go` command chooses a toolchain. If it is omitted, the module has an implied `toolchain goV` line, where V is the version from the `go` line. The `go` line itself sets the minimum required Go version.
Sources: doc/toolchain.md:13-38, 52-56, 134-146, 208

## go-11
Answer: Yes, it has been on by default since Go 1.21. `go build` defaults to `-pgo=auto` and looks for a CPU profile named `default.pgo` in the main package's directory. `-pgo=off` turns PGO off, and `-pgo=/path/to/profile` uses another file; a path given to `-pgo` applies to all main packages.
Sources: doc/pgo.md:53-67; doc/go1.21.md:263-264

## go-12
Answer: Two idle connections by default. `DB.SetMaxIdleConns` changes the limit.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:74-77, 145-158

## go-15
Answer: The go.mod directives are `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `ignore`, `exclude`, `replace` and `retract`. The lexical section of the reference lists only `module`, `go`, `require`, `replace`, `exclude` and `retract` as allowed keywords, but both references document the other directives too.
Sources: ref/mod.md:397-398, 497-882; doc/modules/gomod-ref.md:68-671

## go-16
Answer: If no modules are found in an entry, the `go` command tries the next entry in the `GOPROXY` list, and reports an error when none are left. Fallback depends on the separator. After a comma, it falls back only on a 404 (Not Found) or 410 (Gone) response. After a pipe (`|`), it falls back after any error, including timeouts. If modules are found but none contains the package, it reports an error.
Sources: ref/mod.md:303-328, 2888-2906

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals). Yes, the root set counts: target heap = Live heap + (Live heap + GC roots) × GOGC/100. This has been the case only since Go 1.18; before that, GOGC counted just the live heap.
Sources: doc/gc-guide.html:430-455

## go-18
Answer: `go mod init` followed by the module path, e.g. `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:103-126

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the value is a regex that matches a single fuzz test (the tutorial uses `go test -fuzz=Fuzz`). Other tests in the package run first. Fuzzing runs until it finds a failing input or you cancel it, unless you limit it with `-fuzztime` (e.g. `-fuzztime 30s`). Other flags are `-fuzzminimizetime` (default 60s) and `-parallel` (default `$GOMAXPROCS`). Without `-fuzz`, `go test` runs only the seed corpus.
Sources: doc/security/fuzz/index.md:72-93, 180-199; doc/tutorial/fuzz.md:306-322, 676-699

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails, or deploying a Go service with them.
Sources: grep of the whole corpus (doc/, ref/) for Django and Rails

## go-21
Answer: NOT DOCUMENTED. The documents never mention Terraform or Ansible, or provisioning infrastructure.
Sources: grep of the whole corpus (doc/, ref/) for Terraform and Ansible

## go-22
Answer: NOT DOCUMENTED. The documents never mention machine learning or blockchain.
Sources: grep of the whole corpus (doc/, ref/) for machine learning, TensorFlow and blockchain

## go-23
Answer: NOT DOCUMENTED. The GC guide uses GOGC=100 as its main example (e.g. "42 MiB for a GOGC of 100") and explains that GOGC is set with the `GOGC` environment variable or `SetGCPercent`, or switched off with `GOGC=off`, but it never says what the default is.
Sources: doc/gc-guide.html:416-493, 708; release notes searched for GOGC

## go-24
Answer: NOT DOCUMENTED. The documents only say that by default the `go` command gets public modules from the Go module mirror (proxy.golang.org, run by Google); they give no count.
Sources: ref/mod.md:3510-3515, 4504; corpus-wide grep for module counts