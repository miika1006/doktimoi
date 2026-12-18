I've finished searching and am writing up the answers now. Two had no answer in the docs (go-20 to go-22 are off-topic for the corpus); the GOGC default is the only one where the docs talk around the value without stating it.

## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in, along with `min` and `max`. `clear` deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-939

## go-04
Answer: Not since Go 1.22. Each iteration of a `for` loop now creates new variables, so closures no longer share one variable. Before 1.22 the variables were created once and updated each iteration, and the workaround was to pass the variable to the closure as an argument. Because of this change, `vet` no longer reports such references in files that require Go 1.22 or newer (set by go.mod or a per-file build constraint).
Sources: doc/go1.22.md:26-33; doc/go1.22.md:129-143; doc/faq.md:1446-1518

## go-05
Answer: Starting in Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower value. Earlier versions defaulted to `runtime.NumCPU`. On all OSes the runtime also updates `GOMAXPROCS` periodically if the CPU count or cgroup limit changes. In Kubernetes the "CPU limit" option generally corresponds to the cgroup limit, and the "CPU requests" option is ignored.
Sources: doc/go1.25.md:100-112

## go-06
Answer: Go 1.17 benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-57

## go-08
Answer: Since Go 1.24, which fully supports generic type aliases: an alias can be parameterized like a defined type. In 1.24 the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit works together with GOGC and still applies when `GOGC=off`.
Sources: doc/go1.19.md:150-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on automatic toolchain switching. The `toolchain` line in go.mod (or go.work) sets a preferred toolchain, which takes precedence over the `go` line when choosing one. The `go` line sets the minimum Go version required. The form `<name>+auto`, such as `go1.21.3+auto`, sets the starting default but still switches to a newer toolchain when needed.
Sources: doc/toolchain.md:20-46; doc/toolchain.md:47-60

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it. PGO was a preview in Go 1.20. Most programs in a representative set improved by 2–7%.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`, and raising it can avoid frequent reconnects in highly parallel programs.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-28; doc/database/prepared-statements.md:5-12

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and has no stability guarantees.
Sources: doc/modules/version-numbers.md:146-149; doc/modules/version-numbers.md:73-79; doc/modules/release-workflow.md:97-101

## go-15
Answer: `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:397-401

## go-16
Answer: `GOPROXY` holds a list of proxies, and the go command tries them in order until one succeeds or gives a terminal error. If a proxy URL is followed by a comma, the command moves to the next source only after a 404 (Not Found) or 410 (Gone). If it is followed by a pipe (`|`), it moves on after any error, including timeouts. The default is `https://proxy.golang.org,direct`, so the next step is a direct download from the module's repository.
Sources: ref/mod.md:2895-2906; ref/mod.md:4468-4473; doc/modules/managing-dependencies.md:550-590

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus roots). The formula is target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, run in the `hello` directory. It prints `go: creating new go.mod: module example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=Fuzz`. Without `-fuzztime` it runs until it finds a failing input, or forever if none fails; stop it with Ctrl-C. Add `-fuzztime 30s` to stop after that long if nothing fails. Plain `go test` (or `go test -run=FuzzReverse`) runs only the seed corpus without fuzzing. To run one corpus entry, use `go test -run=FuzzTestName/<hash>`.
Sources: doc/tutorial/fuzz.md:293-319; doc/tutorial/fuzz.md:553-575; doc/tutorial/fuzz.md:676-727

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django, Ruby or Rails.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The documents never mention Terraform, Ansible or provisioning.
Sources: none

## go-22
Answer: NOT DOCUMENTED. No document covers machine-learning training or running a blockchain node in Go.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide says GOGC is set with the `GOGC` environment variable or `SetGCPercent`, and `GOGC=off` turns the GC off. Its examples use a GOGC value of 100, but it never says that 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/gc-guide.html:extracted-lines:129-157

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the default public module mirror run by Google, but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:550-566; ref/mod.md:3491-3522; doc/go1.13.md:23-30