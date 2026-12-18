I've finished searching the docs and am writing up the answers now.

## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass data between goroutines over channels rather than having them access shared variables.
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: Not since Go 1.22. Before 1.22, a "for" loop's variables were created once and updated on each iteration, so closures shared them. From Go 1.22 on, each iteration creates new variables, which prevents accidental sharing. This applies to code that requires Go 1.22 or newer, through its go.mod file or a per-file build constraint. For such files, `vet` no longer reports these captures. For older code, the FAQ's fix is to pass the variable to the closure as an argument, for example `go func(u string){...}(v)`.
Sources: doc/go1.22.md:25-33; doc/go1.22.md:129-143; doc/faq.md:1481-1494

## go-05
Answer: Starting with Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower value. On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. In Kubernetes, the cgroup limit generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. Before 1.25, the default was `runtime.NumCPU`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: About 5% better performance on benchmarks, plus about 2% smaller binaries. This was Go 1.17, and the convention was enabled for 64-bit x86 on Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`. Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit. Both features arrived in Go 1.13.
Sources: doc/go1.13.md:37-57

## go-08
Answer: Since Go 1.24. A type alias can now be parameterized like a defined type. In 1.24 the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It does not cover external memory such as the binary's mappings or memory managed by other languages. It is respected even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:147-172; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod sets a suggested minimum toolchain, which may be newer than the strict minimum in the `go` line. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. The `go` line itself sets the minimum required Go version.
Sources: doc/toolchain.md:20-60; doc/go1.21.md:167-176; ref/mod.md:629-650

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it for profile-guided optimization. Most programs improved by 2–7%.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`. Raising the limit can avoid frequent reconnects in highly parallel programs.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like an alpha or beta and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:70-79

## go-15
Answer: The go.mod grammar lists these directives: `module`, `go`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`. The reference also documents a `toolchain` directive and a `godebug` directive (the latter added in Go 1.23), each with its own grammar.
Sources: ref/mod.md:471-486; ref/mod.md:629-677; doc/go1.23.md:93-95

## go-16
Answer: It depends on the separator in `GOPROXY`. After a comma, the go command moves to the next proxy only on a 404 (Not Found) or 410 (Gone) response; any other error is terminal. After a pipe, it moves to the next source after any error, including timeouts. With the default setting, it first contacts Google's Go module mirror and then falls back to a direct connection if the mirror doesn't have the module.
Sources: ref/mod.md:4470-4481; ref/mod.md:4503-4505

## go-17
Answer: 5 MiB. That is 50% of the 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals), using target = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints `go: creating new go.mod: module example/hello`. The argument is the module path.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz FuzzFoo`. The default settings work for most cases. Other options include `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:181-189; doc/security/fuzz/index.md:104-117; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. No document mentions Django or Ruby on Rails; the docs only touch on deployment in unrelated contexts, such as advice on memory limits and on deploying generic code.
Sources: none (searched the whole index; no matches)

## go-21
Answer: NOT DOCUMENTED. No document mentions Terraform, Ansible or provisioning.
Sources: none (searched the whole index; no matches)

## go-22
Answer: NOT DOCUMENTED. No document mentions blockchain or covers training machine learning models; "machine" appears only in unrelated contexts, such as integer sizes on 64-bit machines.
Sources: none (searched the whole index; no relevant matches)

## go-23
Answer: NOT DOCUMENTED. The GC guide uses GOGC=100 in its examples and explains `GOGC=off` and `SetGCPercent(-1)`, but never says what the default value is.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The docs define a module proxy and describe the GOPROXY protocol and the Google-run module mirror, but give no count of modules served.
Sources: ref/mod.md:4697-4743; ref/mod.md:4503-4505