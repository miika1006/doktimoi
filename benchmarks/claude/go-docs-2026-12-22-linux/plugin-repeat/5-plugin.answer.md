I have all the evidence I need. Two answers are partly or fully not documented: the default value of GOGC (go-23) and the number of modules the proxy serves (go-24).

## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/effective_go.html:extracted-lines:1549-1561; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the built-in `clear` (along with `min` and `max`). It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:38-51; doc/go1.21.md:932-937

## go-04
Answer: Not as of Go 1.22. Before that, the variables declared by a `for` loop were created once and updated on each iteration, so closures shared them. The usual workaround was to pass the variable to the closure as an argument. Since Go 1.22, each iteration creates new variables, which avoids accidental sharing bugs.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: This applies from Go 1.25. On Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this usually corresponds to the "CPU limit" option. The runtime does not consider the "CPU requests" setting. On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. Both behaviours turn off if `GOMAXPROCS` is set manually, through the environment variable or `runtime.GOMAXPROCS`. You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (since Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:32-57

## go-08
Answer: Since Go 1.24. In 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`; that setting was to be removed in Go 1.25. Starting with Go 1.28, declaring a generic type alias requires language version go 1.24 or later in go.mod.
Sources: doc/go1.24.md:20-25; doc/go1.28.md:112-119

## go-09
Answer: Go 1.19 introduced it. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:149-171; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on toolchain switching. The form `<name>+auto`, for example `go1.21.3+auto`, sets the starting default. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the `go` line. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; ref/mod.md:629-650; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21. `go build` uses `-pgo=auto` by default, which looks for a file named `default.pgo` in the main package's directory and uses it if present. `-pgo=off` turns PGO off, and `-pgo=<path>` uses a specific profile. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:55-71; doc/go1.21.md:260-268; doc/go1.20.md:151-162

## go-12
Answer: Two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by database system and driver. For example, the Postgres `pq` driver uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-26; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` is unstable and not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:73-76

## go-15
Answer: The grammar lists `module`, `go`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`. The reference also documents the `toolchain` and `godebug` directives (`godebug` was added in Go 1.23).
Sources: ref/mod.md:469-495; ref/mod.md:629-659; doc/go1.23.md:93-95

## go-16
Answer: `GOPROXY` holds a list of proxies, and the go command tries each in order until it gets a successful response or a terminal error. A 404 (Not Found) or 410 (Gone) response means the module isn't available on that proxy. What happens next depends on the separator. After a comma, the go command moves to the next source only on a 404 or 410. After a pipe (`|`), it moves on after any error, including timeouts. The list may also include `direct` or `off`.
Sources: ref/mod.md:2879-2906; ref/mod.md:4466-4473

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB live heap + 2 MiB of roots). Yes, the root set counts: target heap = live heap + (live heap + GC roots) × GOGC/100. Roots are only included as of Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, given the module path. The tutorial uses `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. Related options are `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:181-186; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django or Ruby on Rails; the closest search results were unrelated deployment notes, such as advice not to use the memory limit in environments you don't control.
Sources: doc/gc-guide.html:extracted-lines:203-209; doc/jsonv2-migration.md:248-255

## go-21
Answer: NOT DOCUMENTED. Neither Terraform nor Ansible appears in any document.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents say nothing about machine-learning training or blockchain nodes; they only point to the Go Wiki for further learning resources.
Sources: doc/index.html:extracted-lines:273-277; doc/faq.md:2048-2057

## go-23
Answer: NOT DOCUMENTED. The GC guide never states a default value. Its examples use GOGC values of 100, 50 and 200, and it says `GOGC=off` (or `SetGCPercent(-1)`) turns the GC off unless the memory limit applies.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say the go command downloads public modules from the Go module mirror proxy.golang.org by default, but they give no count of modules served.
Sources: ref/mod.md:3491-3522; doc/modules/managing-dependencies.md:550-553; doc/go1.13.md:23-30