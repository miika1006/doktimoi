## go-01
Answer: No. Go has no ternary `?:` operator. Use an if-else instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any given time. Structure the program so that only one goroutine at a time is responsible for a particular piece of data. Exception: this can be taken too far. Something like a reference count may be best done with a mutex around an integer variable.
Sources: doc/effective_go.html:2712-2731; doc/faq.md:1297-1310

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map. On a slice, it zeroes all elements rather than removing them.
Sources: doc/go1.21.md:38-50, 935-936

## go-04
Answer: Not since Go 1.22. Before Go 1.22, a "for" loop's variables were created once and updated on each iteration, so closures such as goroutines shared one variable (for example, printing `c, c, c`). The old workarounds were to pass the variable as an argument or to write `v := v`. Since Go 1.22, each iteration creates new variables, which removes this sharing bug.
Sources: doc/faq.md:1444-1518; doc/go1.22.md:26-32

## go-05
Answer: This applies from Go 1.25. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit. On all operating systems, the runtime also updates GOMAXPROCS periodically if the CPU count or the cgroup limit changes. In Kubernetes, the cgroup limit generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. Both behaviours are turned off if GOMAXPROCS is set manually, through the environment variable or `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:96-121

## go-06
Answer: Go 1.17 introduced the register-based calling convention. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64` and `windows/amd64`).
Sources: doc/go1.17.md:371-392

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, as in `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:37-57

## go-08
Answer: Since Go 1.24. Go 1.23 had only preview support. In Go 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25. Starting with Go 1.28, declaring a generic type alias requires language version go 1.24 or later in go.mod.
Sources: doc/go1.24.md:18-25; doc/go1.23.md:39; doc/go1.28.md:108-119

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory managed by the runtime. It excludes external memory, such as mappings of the binary itself, memory managed by other languages and memory the OS holds for the program.
Sources: doc/go1.19.md:149-162

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. In standard toolchains, `$GOROOT/go.env` sets it. The `toolchain` line in go.mod declares a suggested (preferred) toolchain. If the default toolchain is older than that, the `go` command may run the suggested one. The `go` line declares the minimum required Go version. If `toolchain` is omitted, it is implied as `toolchain go<V>`, where V is the version on the `go` line.
Sources: doc/toolchain.md:28-56, 127-149, 208

## go-11
Answer: Yes, in the default mode. `go build` defaults to `-pgo=auto` and automatically detects a pprof CPU profile named `default.pgo` in the main package's directory. `-pgo=off` turns PGO off, and `-pgo=/path/to/profile` uses a specific profile.
Sources: doc/pgo.md:53-67

## go-12
Answer: By default, two idle connections at any given moment. You can change the limit with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in programs with a lot of parallelism.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders vary by DBMS and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version, such as `vx.x.x-beta.2`, marks a milestone like alpha or beta and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:145-158

## go-15
Answer: According to the go.mod reference and grammar, the directives are `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `replace`, `exclude`, `retract` and `ignore`. The documents disagree with each other here. The lexical section of ref/mod.md lists only `module`, `go`, `require`, `replace`, `exclude` and `retract` as keywords. Its `Directive` grammar list leaves out `toolchain` and `godebug`, even though those directives have their own grammar rules.
Sources: doc/modules/gomod-ref.md (section headings, lines 68-718); ref/mod.md:397-398, 477-484, 617-950

## go-16
Answer: For each `GOPROXY` entry, the `go` command asks for the latest version of every module path that could provide the package (each prefix of the package path).
- If the modules it finds don't contain the package, it reports an error.
- If no modules are found, it tries the next `GOPROXY` entry. When none are left, it reports an error.

How it falls back depends on the separator. After a comma, it moves to later sources only on 404 (Not Found) or 410 (Gone). After a pipe, it moves on after any error. Once a module is found, a requirement is added to go.mod, marked `// indirect` if the main module doesn't import the package.
Sources: ref/mod.md:303-335, 2888-2905

## go-17
Answer: 5 MiB. The formula is target = live heap + (live heap + GC roots) × GOGC/100. Here the GC work is 8 + 1 + 1 = 10 MiB, and 50% of that is 5 MiB. Yes, the root set (goroutine stacks and global pointers) counts, but only as of Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:430-455

## go-18
Answer: `go mod init`. The tutorial runs `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:103-124

## go-19
Answer: Run `go test -fuzz=FuzzTestName`. The `-fuzz` value is a regex that must match a single fuzz test. By default, the package's other tests run first. Without `-fuzz`, fuzz tests run like unit tests against the seed corpus. Useful flags:
- `-fuzztime` limits the run; by default fuzzing runs indefinitely.
- `-fuzzminimizetime` defaults to 60s; set it to 0 to disable minimization.
- `-parallel` defaults to `$GOMAXPROCS`.
Sources: doc/security/fuzz/index.md:72-89, 180-199; doc/tutorial/fuzz.md:306-322

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django or Ruby on Rails, and they contain no guide for deploying a Go service with those frameworks.
Sources: whole docs folder searched (grep for Django and Rails: no matches)

## go-21
Answer: NOT DOCUMENTED. The documents don't mention Terraform or Ansible.
Sources: whole docs folder searched (grep for Terraform and Ansible: no matches)

## go-22
Answer: NOT DOCUMENTED. The documents don't cover machine-learning training or blockchain nodes.
Sources: whole docs folder searched (grep for "machine learning" and blockchain: no matches)

## go-23
Answer: NOT DOCUMENTED. No document states the default explicitly. The GC guide explains GOGC with example values of 100, 50 and 200, and says it can be set with the `GOGC` environment variable or `SetGCPercent`, and that `GOGC=off` turns the GC off.
Sources: doc/gc-guide.html:416-491; doc/go1.18.md:446-455

## go-24
Answer: NOT DOCUMENTED. The documents say that since Go 1.13 the `go` command by default downloads modules through the Google-run module mirror (`https://proxy.golang.org,direct`), but they give no count of the modules it serves.
Sources: doc/go1.13.md:23-27, 153-157; ref/mod.md (searched)