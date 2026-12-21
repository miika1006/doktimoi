## go-01
Answer: No. Go has no ternary `?:` operator. Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says Go's designers had seen `?:` used too often to build impenetrably complex expressions. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Use goroutines and channels, and structure the program so that only one goroutine at a time is responsible for a given piece of data. For low-level work such as reference counts or small-scale mutual exclusion, the FAQ says the lower-level primitives (e.g. mutexes) are still appropriate.
Sources: doc/faq.md:1295-1312; doc/effective_go.html:2725-2726

## go-03
Answer: Go 1.21 added the built-in `clear`. On a map it deletes all elements. On a slice it zeroes all the elements. The same release also added `min` and `max`.
Sources: doc/go1.21.md:38-50

## go-04
Answer: No, not since Go 1.22. Before 1.22, the variables declared by a "for" loop were created once and updated on each iteration, so closures shared them. From Go 1.22, each iteration creates new variables, which avoids accidental sharing bugs. Because of this, vet no longer reports such captures under the new semantics. Go 1.21 had previewed per-iteration loop variables.
Sources: doc/go1.22.md:26-32, 131-141; doc/faq.md:1444-1447; doc/go1.21.md:116

## go-05
Answer: This applies from Go 1.25 onward.
- **On Linux:** the runtime reads the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower value. In Kubernetes this corresponds to the "CPU limit" setting.
- **On all OSes:** the runtime periodically updates GOMAXPROCS if the CPU count or the cgroup limit changes.
- **Ignored setting:** the Kubernetes "CPU requests" option is not considered.
- **Disabling it:** both behaviours turn off if you set GOMAXPROCS yourself (environment variable or `runtime.GOMAXPROCS`). You can also disable them with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:96-121

## go-06
Answer: Benchmarks showed about 5% better performance and about 2% smaller binaries. In Go 1.17 it was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Go 1.18 extended it to arm64, ppc64/ppc64le and amd64 on all operating systems. On arm64 and ppc64 it typically gave 10% or more.
Sources: doc/go1.17.md:374-381; doc/go1.18.md:474-483

## go-07
Answer: Use the prefix `0b` or `0B`, e.g. `0b1011` (since Go 1.13). Yes, digits can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, which fully supports generic (parameterized) type aliases. Go 1.23 had only preview support. In Go 1.24 the feature could be disabled with `GOEXPERIMENT=noaliastypeparams`, a setting slated for removal in Go 1.25. From Go 1.28, declaring a generic type alias requires language version go 1.24 or later in go.mod, which fixes an oversight that had accepted go 1.23.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:39; doc/go1.28.md:110-119

## go-09
Answer: Go 1.19 introduced it. The `GOMEMLIMIT` environment variable sets it; `runtime/debug.SetMemoryLimit` does the same in code. The limit covers the Go heap and all other runtime-managed memory. It works alongside GOGC and is respected even when `GOGC=off`.
Sources: doc/go1.19.md:151-164

## go-10
Answer: The default is `GOTOOLCHAIN=auto` (shorthand for `local+auto`), which enables toolchain switching. Standard toolchains set it in `$GOROOT/go.env`, and you can change it with `go env -w`. The `toolchain` directive declares a suggested toolchain. It only takes effect in the main module, and only when the default toolchain is older than the one suggested. If the line is omitted, it is implicitly `toolchain go<V>`, where V comes from the `go` line. The `go` line, by contrast, sets the minimum required Go version.
Sources: doc/toolchain.md:30-38, 52-57, 134-146, 208-222; doc/modules/gomod-ref.md:219-223

## go-11
Answer: Yes. `go build` defaults to `-pgo=auto`. It automatically looks for a pprof CPU profile named `default.pgo` in the main package's directory and enables PGO if it finds one. `-pgo=off` disables PGO, and `-pgo=/path/to/profile` uses a specific profile file.
Sources: doc/pgo.md:53-65

## go-12
Answer: Two by default. `DB.SetMaxIdleConns` changes the limit. If you raise it, `DB.SetConnMaxIdleTime` can release the extra idle connections later.
Sources: doc/database/manage-connections.md:43-67

## go-13
Answer: No. Placeholders vary by database system and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:74-77, 145-158

## go-15
Answer: The go.mod reference documents these directives: `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `replace`, `exclude`, `retract`, `ignore`. The documents disagree here. The Modules Reference's lexical section lists only `module`, `go`, `require`, `replace`, `exclude` and `retract` as allowed keywords. Its grammar adds `tool` and `ignore`, but has separate sections for `toolchain` and others.
Sources: doc/modules/gomod-ref.md:68-718 (directive headings); ref/mod.md:339-356, 397-398, 475-485, 642

## go-16
Answer: If no module is found at that proxy, the go command tries the next entry in the `GOPROXY` list, and reports an error once no entries are left. It only falls back to later entries when the proxy responds 404 (Not Found) or 410 (Gone). Any other error status stops the lookup without fallback. If modules are found but none contain the package, an error is reported instead of moving on.
Sources: ref/mod.md:294-311, 3726-3740

## go-17
Answer: 5 MiB of new memory: (8 + 1 + 1 MiB) × 50/100. The total heap target is then 8 + 5 = 13 MiB. Yes, the root set (stacks and globals) counts, but only as of Go 1.18; before that, GOGC counted only the live heap. The formula is: Target heap = Live heap + (Live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:433-455; doc/go1.18.md:448-455

## go-18
Answer: `go mod init` followed by the module path, e.g. `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:104-126

## go-19
Answer: Run `go test -fuzz=FuzzTestName`. The `-fuzz` value is a regex that must match a single fuzz test.
- Without `-fuzz`, fuzz tests run only as unit tests against the seed corpus.
- By default, the package's other tests run before fuzzing starts.
- Fuzzing continues until it finds a failing input or you cancel it (e.g. Ctrl^C).
- Useful flags: `-fuzztime` (default: indefinitely), `-fuzzminimizetime` (default 60s; `0` disables minimization), `-parallel` (default `$GOMAXPROCS`).
- Example: `go test -fuzz=Fuzz -fuzztime 30s`.
Sources: doc/security/fuzz/index.md:72-100, 179-199; doc/tutorial/fuzz.md:309, 695-699

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails, or deploying a Go service with them.
Sources: searched all docs for "Django|Rails" (no matches)

## go-21
Answer: NOT DOCUMENTED. The documents never mention Terraform or Ansible, or provisioning infrastructure.
Sources: searched all docs for "Terraform|Ansible" (no matches)

## go-22
Answer: NOT DOCUMENTED. The documents do not cover machine-learning training or running blockchain nodes.
Sources: searched all docs for "machine learning|blockchain" (no matches)

## go-23
Answer: NOT DOCUMENTED. The GC guide never states GOGC's default value. It explains the formula, uses GOGC=100 as a worked example, and says GOGC is set via the `GOGC` environment variable or `runtime/debug.SetGCPercent`, with `off` disabling the GC.
Sources: doc/gc-guide.html:416-492; doc/go1.19.md:159-162

## go-24
Answer: NOT DOCUMENTED. The documents describe the GOPROXY protocol and proxy.golang.org fallback behaviour, but give no count of the modules the public proxy serves.
Sources: ref/mod.md:294-330, 3712-3740 (and a corpus-wide search for module counts, no matches)