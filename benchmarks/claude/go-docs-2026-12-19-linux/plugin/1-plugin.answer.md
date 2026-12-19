The documents answer 19 of the 24 questions. They don't answer go-20, go-21, go-22, go-23 or go-24, which are marked NOT DOCUMENTED below.

## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass data between goroutines over channels instead of having them share variables.
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map, and on a slice it zeroes all the elements. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:36-51; doc/go1.21.md:932-938

## go-04
Answer: Not since Go 1.22. Each iteration of a `for` loop now creates new variables, so closures no longer share one variable. This applies to files that require Go 1.22 or newer, through their go.mod or a per-file build constraint. Before 1.22 the variables were created once and updated each iteration. The workaround then was to pass the variable to the closure as an argument, e.g. `go func(u string){...}(v)`.
Sources: doc/go1.22.md:26-32; doc/go1.22.md:129-143; doc/faq.md:1446-1518

## go-05
Answer: Starting with Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit usually corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all OSes the runtime also updates `GOMAXPROCS` periodically if the number of logical CPUs or the cgroup limit changes. Before 1.25, the default was the number of logical CPUs at startup (`runtime.NumCPU`).
Sources: doc/go1.25.md:100-121

## go-06
Answer: In Go 1.17, benchmarks showed performance improvements of about 5% and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, e.g. `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore can go between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:37-57

## go-08
Answer: Since Go 1.24, which fully supports generic type aliases: a type alias can be parameterized like a defined type. For now it can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it, and the `GOMEMLIMIT` environment variable sets it (or `runtime/debug.SetMemoryLimit` in code). The limit covers the Go heap and all other memory the runtime manages. It excludes external memory, such as mappings of the binary itself, memory managed in other languages and memory the OS holds for the program. The limit is respected even when `GOGC=off`. The runtime also tries to keep GC CPU use at or below 50% (excluding idle time) to reduce thrashing.
Sources: doc/go1.19.md:150-181

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` directive suggests a minimum toolchain, which can be newer than the strict minimum set by the `go` line. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. The `go` line itself sets the minimum required Go version.
Sources: doc/toolchain.md:20-60; doc/go1.21.md:167-176; ref/mod.md:629-637; doc/modules/gomod-ref.md:221-227

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, and the go command looks for a file named `default.pgo` in the main package's directory and uses it if it's there. In Go 1.20, PGO was a preview, `-pgo=auto` had to be set explicitly, and only a single main package was allowed. `-pgo=off` turns it off.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268; doc/go1.20.md:152-163

## go-12
Answer: Two idle connections by default. `DB.SetMaxIdleConns` changes that limit. By default an idle connection stays in the pool until it's needed again; `DB.SetConnMaxIdleTime` can release idle connections later.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres needs `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` is a pre-release milestone (alpha, beta and so on) and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-75; doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:97-101

## go-15
Answer: The go.mod grammar lists `module`, `go`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`. The same reference also has sections for `toolchain` and `godebug` directives (`godebug` was added in Go 1.23). Each line holds one directive (a keyword followed by arguments), and a keyword can be factored out across adjacent lines into a block.
Sources: ref/mod.md:337-360; ref/mod.md:471-485; ref/mod.md:629-677; doc/go1.23.md:93-95

## go-16
Answer: It depends on the separator in `GOPROXY`. If the proxy URL is followed by a comma, the go command tries the next proxy only after a 404 (Not Found) or 410 (Gone) response, which is how a proxy signals it doesn't have the module. If it's followed by a pipe `|`, the go command moves on after any error. The default is `https://proxy.golang.org,direct`, which does not fall back to `direct` on other errors.
Sources: doc/go1.15.md:102-111; ref/mod.md:4470-4472; doc/modules/managing-dependencies.md:566-578

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB live heap + 2 MiB of roots). The formula is target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, e.g. `go test -fuzz FuzzFoo`. `go test` also accepts `-fuzztime` and `-fuzzminimizetime` (added in Go 1.18), and `go clean -fuzzcache` clears the fuzz cache. The default settings should work for most fuzzing.
Sources: doc/security/fuzz/index.md:104-117; doc/security/fuzz/index.md:179-186; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. Neither Django nor Ruby on Rails appears anywhere in the documentation.
Sources: none (indexed search for Django, Rails and deploy returned no relevant passages)

## go-21
Answer: NOT DOCUMENTED. Neither Terraform nor Ansible appears anywhere in the documentation.
Sources: none (indexed search for Terraform and Ansible returned no matches)

## go-22
Answer: NOT DOCUMENTED. The documents don't cover training machine learning models or running blockchain nodes; "blockchain" doesn't appear in any source.
Sources: none (indexed search for machine learning and blockchain returned no relevant passages)

## go-23
Answer: NOT DOCUMENTED. The GC guide works through examples with GOGC set to 100, 50 and 200, but never says which value is the default.
Sources: doc/gc-guide.html:extracted-lines:93-107; doc/gc-guide.html:extracted-lines:129-157; doc/go1.19.md:150-166

## go-24
Answer: NOT DOCUMENTED. The documents say the go command uses the Go module mirror (proxy.golang.org) by default for public modules, but give no count of how many modules it serves.
Sources: ref/mod.md:3507-3516; doc/modules/managing-dependencies.md:550-553; doc/go1.13.md:23-30