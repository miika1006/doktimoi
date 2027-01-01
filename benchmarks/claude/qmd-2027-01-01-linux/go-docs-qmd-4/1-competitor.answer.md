## go-01
Answer: No. Go has no `?:` ternary operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions, and the `if-else` form, though longer, is clearer.
Sources: doc/faq.md:1520-1539

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." Use goroutines and channels, and structure the program so that only one goroutine at a time is responsible for a given piece of data.
Sources: doc/faq.md:1296-1309; doc/effective_go.html:2726-2727

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice.
Sources: doc/go1.21.md:46-50

## go-04
Answer: Not since Go 1.22. Before Go 1.22, every loop iteration used the same variable, so closures (for example, in goroutines) shared it and could print `c, c, c`. The workarounds were to pass the value as an argument or to write `v := v`. Go 1.22 creates a new variable for each iteration, which removes the problem.
Sources: doc/faq.md:1444-1518

## go-05
Answer: Starting in Go 1.25, on Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. On all OSes, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. In Kubernetes, the cgroup limit usually corresponds to the "CPU limit" option. The "CPU requests" option is not considered. Both behaviors turn off when `GOMAXPROCS` is set manually, either through the environment variable or `runtime.GOMAXPROCS`. You can also turn them off with `GODEBUG` `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:96-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: The prefix is `0b` or `0B` (e.g. `0b1011`), added in Go 1.13. Yes, digits can be grouped with underscores (e.g. `0b_1010_0110`, `1_000_000`). An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, which "fully supports" generic type aliases. Go 1.23 only had preview support behind `GOEXPERIMENT=aliastypeparams`. The draft Go 1.28 notes add that, starting with 1.28, declaring a generic alias requires language version go 1.24 or later.
Sources: doc/go1.24.md:20-23; doc/go1.23.md:38-41; doc/go1.28.md:110-119

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit works together with `GOGC` and is respected even when `GOGC=off`.
Sources: doc/go1.19.md:149-164; doc/gc-guide.html:643-645

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` directive declares a suggested toolchain, and its version cannot be lower than the `go` directive's version. It only takes effect in the main module, when the default toolchain is older than the suggested one. The `go` line sets the minimum required Go version.
Sources: doc/toolchain.md:32-38, 52-56; ref/mod.md:627-634

## go-11
Answer: Yes, since Go 1.21: `go build` defaults to `-pgo=auto`. In that mode it looks for a pprof CPU profile named `default.pgo` in the main package's directory and enables PGO if the file is there. `-pgo=off` turns PGO off, and `-pgo=/path` uses a specific profile file. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:55-71; doc/go1.21.md:183-187

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by DBMS and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` is an alpha or beta milestone and "carries no stability guarantees."
Sources: doc/modules/version-numbers.md:75-78

## go-15
Answer: The reference lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a separate `toolchain` directive.
Sources: ref/mod.md:397-398, 627-643

## go-16
Answer: If the proxy responds with 404 (Not Found) or 410 (Gone), the `go` command falls back to the next entry in the `GOPROXY` list, and finally to `direct`. With any other error status (e.g. 403), it does not fall back when entries are separated by commas. If an entry is followed by a pipe `|`, it tries the next one after any error.
Sources: ref/mod.md:3726-3740; doc/go1.15.md:106-109

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work. The formula is target = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set (stacks and globals) counts, but only as of Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:433-454

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:105-126

## go-19
Answer: Run `go test -fuzz=Fuzz`. You can add `-fuzztime` (e.g. `-fuzztime 10s`) to limit how long fuzzing runs. A plain `go test` (or `go test -run=FuzzReverse`) runs only the seed corpus, including any failing inputs written to `testdata/fuzz`.
Sources: doc/tutorial/fuzz.md:301-359

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails. The only deployment mention is a web service deployed in containers with a fixed amount of memory, in the GC guide.
Sources: doc/gc-guide.html:845 (searched "Django Rails", "deploy")

## go-21
Answer: NOT DOCUMENTED. Searches for Terraform, Ansible and infrastructure provisioning returned nothing.
Sources: none

## go-22
Answer: NOT DOCUMENTED. Searches for machine learning and blockchain returned nothing.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC with worked examples at 50, 100 and 200, and says it can be set with the `GOGC` variable or `SetGCPercent`, or turned off with `GOGC=off`. It never states the default value.
Sources: doc/gc-guide.html:416-493

## go-24
Answer: NOT DOCUMENTED. The documents say proxy.golang.org is the default public, Google-run module mirror for public modules, but give no count of modules served.
Sources: ref/mod.md:3509-3512; doc/modules/managing-dependencies.md:551-553