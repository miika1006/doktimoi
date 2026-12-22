The documents answer 19 of the 24 questions. go-20 to go-24 are marked NOT DOCUMENTED; for go-23 the GC guide uses GOGC=100 in examples but never says it is the default.

## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if expr { n = trueVal } else { n = falseVal }` statement instead. The FAQ says `?:` was left out because the designers saw it used too often to build hard-to-read expressions, and the `if-else` form, though longer, is clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. That release also added `min` and `max`.
Sources: doc/go1.21.md:38-51

## go-04
Answer: No, not since Go 1.22. Each iteration of a "for" loop now creates new variables, which avoids accidental sharing bugs. Before 1.22 the variables were created once and updated on each iteration. For files that require Go 1.22 or newer (through go.mod or a per-file build constraint), `vet` no longer reports references to loop variables from closures that might outlive the iteration. For older code, the FAQ's fix is to pass the variable as an argument to the closure, e.g. `go func(u string){...}(v)`.
Sources: doc/go1.22.md:25-31; doc/go1.22.md:129-143; doc/faq.md:1481-1494

## go-05
Answer: This starts in Go 1.25. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit. On all OSes, the runtime also updates GOMAXPROCS periodically if the CPU count or the cgroup limit changes. In Kubernetes the cgroup limit generally matches the "CPU limit" option. The "CPU requests" option is ignored. To read updated limits, the runtime keeps cached file descriptors for the cgroup files for the life of the process.
Sources: doc/go1.25.md:100-121

## go-06
Answer: Benchmarks in Go 1.17 showed about 5% better performance and binaries about 2% smaller. It was enabled on Linux, macOS and Windows on 64-bit x86 (linux/amd64, darwin/amd64, windows/amd64). Adapter functions keep existing assembly working. They can add a very small overhead when Go calls an assembly function indirectly through a func value, or when assembly calls Go functions.
Sources: doc/go1.17.md:371-403

## go-07
Answer: The prefix is `0b` or `0B`, e.g. `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, e.g. `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:37-57

## go-08
Answer: Since Go 1.24, where a type alias can be parameterized like a defined type. For now it can be turned off with `GOEXPERIMENT=noaliastypeparams`, but the `aliastypeparams` setting will be removed for Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other runtime-managed memory, and it applies even when `GOGC=off`. To limit GC thrashing, the runtime also caps GC CPU use at 50%, excluding idle time.
Sources: doc/go1.19.md:147-181

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on automatic toolchain switching. The `<name>+auto` form, e.g. `go1.21.3+auto`, sets the toolchain to start from. The `toolchain` line in go.mod (or go.work) suggests a preferred toolchain and takes precedence over the `go` line. The `go` line sets the minimum required Go version.
Sources: doc/toolchain.md:20-60

## go-11
Answer: Yes. Since Go 1.21, `-pgo` defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it to build that program with PGO. Most programs in a representative set improved by 2–7%.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`. By default an idle connection stays in the pool until it is needed again, and `DB.SetConnMaxIdleTime` can release idle connections later.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`. Don't build the query with `fmt.Sprintf`, because that creates an SQL-injection risk.
Sources: doc/database/sql-injection.md:10-33

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees. A version with a pre-release suffix counts as unstable and is not subject to compatibility requirements, e.g. `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

## go-15
Answer: According to the lexical-elements section, the allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`. (The toolchain document also mentions a `toolchain` line in go.mod.)
Sources: ref/mod.md:397-398; doc/toolchain.md:35-39

## go-16
Answer: The go command contacts each proxy in the GOPROXY list in order, until it gets a successful response or a terminal error. If a URL is followed by a comma, it moves to the next source only after a 404 (Not Found) or 410 (Gone). If a URL is followed by a pipe (`|`), it moves on after any error, including timeouts. Any other error status, such as 403, stops the fallback. The list may end with `direct` or `off`.
Sources: ref/mod.md:2895-2906; ref/mod.md:4462-4476; ref/mod.md:3729-3740

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). Formula: target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, given the module path. The tutorial runs `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz FuzzFoo`, with the name of the fuzz target. Related options are `-fuzztime` and `-fuzzminimizetime` (see `go help testflag`), and `go clean -fuzzcache` clears the fuzz cache. Fuzzing starts by gathering baseline coverage.
Sources: doc/security/fuzz/index.md:104-117; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails, and nothing covers deploying a Go service with them.
Sources: none (searched index, no matching documents)

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform or Ansible; the FAQ only notes that cloud infrastructure projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:202-219

## go-22
Answer: NOT DOCUMENTED. The documents do not cover machine learning or blockchain nodes.
Sources: none (searched index, no matching documents)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC (set with the `GOGC` environment variable or `SetGCPercent`, and `GOGC=off` turns the GC off) and uses GOGC=100 in its examples, but never states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say only that, by default, the go command downloads public modules from proxy.golang.org, Google's module mirror; they give no count of modules served.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3491-3522; doc/go1.13.md:23-30