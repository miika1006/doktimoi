I answered 19 of the 24 questions from the documents; 5 are not covered there (go-20 to go-24).

## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers saw `?:` used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any given time; by design, data races then cannot occur. The approach can be taken too far: reference counts, for example, may be best done with a mutex around an integer variable.
Sources: doc/effective_go.html:2711-2729; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. Go 1.21 also added `reflect.Value.Clear` to match it.
Sources: doc/go1.21.md:46-50, 934-936

## go-04
Answer: No, not since Go 1.22. Before 1.22, the variables declared by a "for" loop were created once and updated by each iteration. Since Go 1.22, each iteration creates new variables, to avoid accidental sharing bugs. Because of this, vet no longer reports loop-variable capture under the new semantics. In Go 1.21 this behaviour was only a preview; the transition tooling still works.
Sources: doc/go1.22.md:26-32, 131-141; doc/go1.21.md:116

## go-05
Answer: Starting with Go 1.25, the runtime on Linux checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower value. On all OSes, the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. In Kubernetes the cgroup limit generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. Both behaviours are turned off if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:96-118

## go-06
Answer: Go 1.17 introduced the register-based calling convention. Benchmarks showed performance improvements of about 5% and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-392

## go-07
Answer: The prefix is `0b` or `0B`, for example `0b1011` (since Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 had only preview support, enabled with `GOEXPERIMENT=aliastypeparams`, and only within a single package. In 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`. Starting with Go 1.28, declaring a generic type alias requires language version go 1.24 or later in `go.mod`.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41; doc/go1.28.md:110-119

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It does not cover external memory such as mappings of the binary itself or memory managed in other languages. It works together with `GOGC`/`SetGCPercent`.
Sources: doc/go1.19.md:150-161

## go-10
Answer: The default is `GOTOOLCHAIN=auto` (short for `local+auto`), which turns on toolchain switching. In standard toolchains it is set in `$GOROOT/go.env`, and you can change it with `go env -w`. The `toolchain` directive in go.mod (or go.work) declares a suggested toolchain, which is used if the default toolchain is older. If the line is omitted, it is treated as `toolchain go<V>`, where V is the version on the `go` line.
Sources: doc/toolchain.md:52-60, 134-146, 208-222

## go-11
Answer: Yes. `go build` defaults to `-pgo=auto`: it automatically finds a pprof CPU profile named `default.pgo` in the main package's directory and turns PGO on. `-pgo=off` turns it off. `-pgo=/path/to/profile` uses a specific profile, but that path applies to every main package in the build.
Sources: doc/pgo.md:53-69

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`; raising it helps avoid frequent reconnects in programs with a lot of parallelism.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders vary by DBMS and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25; doc/database/prepared-statements.md:9-12

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees. You make one by adding a hyphen and the pre-release identifier after any major.minor.patch.
Sources: doc/modules/version-numbers.md:74-77, 145-158

## go-15
Answer: The lexical section of the reference lists the keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference's grammar also includes `tool` and `ignore` directives. The go.mod reference documents `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `replace`, `exclude`, `retract` and `ignore`.
Sources: ref/mod.md:397-398, 474-485; doc/modules/gomod-ref.md:68-718 (section headings)

## go-16
Answer: For each entry in `GOPROXY`, the go command asks for the latest version of every prefix of the package path. If no modules are found (all requests fail with 404 or 410), it moves on to the next entry in the `GOPROXY` list, which may be `direct` (version control). If no entries are left, it reports an error. If modules are found but none contains the package, it reports an error. Any other error status, such as 403, does not fall back to the next entry.
Sources: ref/mod.md:294-328, 3726-3740

## go-17
Answer: 5 MiB. The work is 8 + 1 + 1 = 10 MiB, and 50% of that is 5 MiB. The formula is target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18; before that only the live heap counted.
Sources: doc/gc-guide.html:430-455

## go-18
Answer: `go mod init` with the module path, for example `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:103-127

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, for example `go test -fuzz=Fuzz`. Plain `go test` runs the fuzz test only as a unit test on its seed corpus. Useful flags:
- `-fuzztime` sets the total time or number of iterations; by default it runs indefinitely.
- `-fuzzminimizetime` sets the time per minimization attempt; the default is 60 seconds, and 0 turns minimization off.
Sources: doc/security/fuzz/index.md:73-75, 179-197; doc/tutorial/fuzz.md:307-324

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails, or deploying Go services with them.
Sources: grep for Django/Rails across the documents (no matches)

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform or Ansible; the FAQ only names Docker and Kubernetes as cloud projects written in Go.
Sources: doc/faq.md:200-206

## go-22
Answer: NOT DOCUMENTED. The documents say nothing about training machine learning models or running blockchain nodes in Go.
Sources: grep for machine learning/blockchain across the documents (no matches)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains that GOGC is set with the `GOGC` environment variable or `SetGCPercent`, and that `GOGC=off` disables the GC. Its examples use GOGC=100, but it never says that 100 is the default.
Sources: doc/gc-guide.html:416-491

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as a public module proxy run by Google, but give no count of the modules it serves.
Sources: ref/mod.md:3878-3887