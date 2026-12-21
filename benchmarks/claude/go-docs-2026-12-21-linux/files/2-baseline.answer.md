I answered 20 of the 24 questions from the docs. Four are marked NOT DOCUMENTED: go-20 to go-22 (Django/Rails, Terraform/Ansible, ML/blockchain) and go-24 (how many modules the proxy serves). go-23 (default GOGC) is the closest call: the docs use 100 only as a worked example and never call it the default, so I did not count it as answered. The docs include release notes for Go 1.27 and 1.28, and go-08 uses the 1.28 note.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." Use goroutines and channels, and structure the program so that only one goroutine at a time is responsible for a particular piece of data. Mutexes and similar low-level primitives are still suitable for small things like reference counts or small-scale mutual exclusion.
Sources: doc/faq.md:1295-1309; doc/effective_go.html:2726; doc/tutorial/getting-started.html:285

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map, and on a slice it zeroes all the elements.
Sources: doc/go1.21.md:46-50

## go-04
Answer: Not since Go 1.22. Before that, a "for" loop's variables were created once and updated on each iteration, so closures shared one variable (the FAQ example prints `c, c, c`). The old workarounds were to pass the value as an argument or to write `v := v`. From Go 1.22, each iteration creates new variables, which removes these accidental-sharing bugs.
Sources: doc/go1.22.md:28-32; doc/faq.md:1472-1518

## go-05
Answer: From Go 1.25, on Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit usually corresponds to the "CPU limit" option. On all operating systems, the runtime also periodically updates `GOMAXPROCS` if the CPU count or the cgroup limit changes.
- The "CPU requests" setting is ignored.
- Both behaviours turn off if `GOMAXPROCS` is set manually, either with the environment variable or with `runtime.GOMAXPROCS`.
- They can also be turned off explicitly with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.

Before Go 1.25, the default was the number of logical CPUs at startup (`runtime.NumCPU`).
Sources: doc/go1.25.md:96-121

## go-06
Answer: Benchmarks showed about 5% better performance and about 2% smaller binaries. In Go 1.17 it was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: The prefix is `0b` or `0B` (for example `0b1011`), added in Go 1.13. Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 had only preview support, enabled with `GOEXPERIMENT=aliastypeparams`. In Go 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25. From Go 1.28, declaring a generic type alias requires language version go 1.24 or later; a module that says `go 1.23` is rejected.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:39-40; doc/go1.28.md:110-119

## go-09
Answer: Go 1.19 introduced it. The variable is `GOMEMLIMIT`; the equivalent API is `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other runtime-managed memory, and it is respected even when `GOGC=off`.
Sources: doc/go1.19.md:149-162

## go-10
Answer: In standard Go toolchains, `$GOROOT/go.env` sets the default to `GOTOOLCHAIN=auto`, which is shorthand for `local+auto`. Repackaged toolchains may change this, and if go.env is missing or sets no value, `GOTOOLCHAIN=local` is assumed. The `toolchain` directive (line) in go.mod suggests a toolchain. If it is omitted, the module has an implicit `toolchain goV`, where V is the version on the `go` line.
Sources: doc/toolchain.md:204-222; doc/toolchain.md:134-143

## go-11
Answer: Yes. The `-pgo` flag defaults to `-pgo=auto`, so `go build` finds a pprof CPU profile named `default.pgo` in the main package's directory and turns PGO on. `-pgo=off` disables it. You can also pass a profile path directly, for example `-pgo=/tmp/foo.pprof`; that path applies to all main packages.
Sources: doc/pgo.md:53-67

## go-12
Answer: Two idle connections by default. `DB.SetMaxIdleConns` changes the limit.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the pq driver for Postgres needs `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:74-77, 145-158

## go-15
Answer: The documents list different sets.
- The lexical section of the reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract`.
- The reference also has sections for the `toolchain`, `godebug`, `tool` and `ignore` directives.
- The go.mod reference guide documents all ten: module, go, toolchain, godebug, require, tool, replace, exclude, retract and ignore.
Sources: ref/mod.md:397-398, 476-484, 627, 652, 725, 754; doc/modules/gomod-ref.md:68-718 (section headings)

## go-16
Answer: For each `GOPROXY` entry, the go command asks for the latest version of every module path that could provide the package (each prefix of the package path).
- If no modules are found, it tries the next entry in the `GOPROXY` list. If no entries are left, it reports an error.
- If modules are found but none contains the package, it reports an error.
- If a URL is followed by a comma, it falls back only after a 404 or 410 response. If it is followed by a pipe (`|`), it falls back after any error, including timeouts.
Sources: ref/mod.md:303-328; ref/mod.md:2888-2903

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 live heap + 1 stacks + 1 globals). The formula is: target = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18; before that GOGC counted only the live heap.
Sources: doc/gc-guide.html:430-455

## go-18
Answer: `go mod init`, run in the tutorial as `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:103-124

## go-19
Answer: Run `go test -fuzz=FuzzTestName` (or `go test -fuzz FuzzFoo`). The `-fuzz` value is a regex that must match a single fuzz test. By default, the package's other tests run first, and fuzzing then continues until it finds a failing input or you cancel it.
- `-fuzztime` limits the run (default: indefinitely).
- `-fuzzminimizetime` sets minimization time (default 60s; 0 disables minimization).
- `-parallel` sets the number of fuzzing processes (default `$GOMAXPROCS`).

Without `-fuzz`, `go test` only runs the seed corpus as a unit test. Fuzzing should run on a platform with coverage instrumentation (currently AMD64 and ARM64).
Sources: doc/security/fuzz/index.md:72-105, 180-199; doc/tutorial/fuzz.md:306

## go-20
Answer: NOT DOCUMENTED. Nothing in the documents mentions Django or Ruby on Rails, or deploying a Go service with them.
Sources: searched the whole docs folder for "Django" and "Rails" (no matches)

## go-21
Answer: NOT DOCUMENTED. Nothing in the documents mentions Terraform, Ansible or provisioning infrastructure.
Sources: searched the whole docs folder for "Terraform" and "Ansible" (no matches)

## go-22
Answer: NOT DOCUMENTED. Nothing in the documents covers machine-learning training or blockchain nodes.
Sources: searched the whole docs folder for "machine learning" and "blockchain" (no matches)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, sets it through the `GOGC` variable or `SetGCPercent`, notes that `GOGC=off` disables the GC, and uses a value of 100 in a worked example, but never says what the default is.
Sources: doc/gc-guide.html:416-493; searched the other docs for GOGC (doc/go1.9.md, doc/go1.18.md, doc/go1.19.md, doc/go1.21.md)

## go-24
Answer: NOT DOCUMENTED. The documents name proxy.golang.org as the public module mirror but give no count of the modules it serves.
Sources: ref/mod.md:3511; searched the whole docs folder for "million" and "number of modules"