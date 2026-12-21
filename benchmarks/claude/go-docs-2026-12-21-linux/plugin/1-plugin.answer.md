## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:46-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before 1.22, a for loop's variables were created once and updated on each iteration, so closures shared one variable. The fix was to pass it as an argument or write `v := v`. From Go 1.22, each iteration creates new variables, which avoids accidental sharing. For files that require Go 1.22 or newer, `vet` no longer reports these references.
Sources: doc/faq.md:1446-1518; doc/go1.22.md:26-47; doc/go1.22.md:129-143

## go-05
Answer: From Go 1.25 on Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower value. Before 1.25 the default was `runtime.NumCPU`. In Kubernetes the cgroup limit generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all operating systems, the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes.
Sources: doc/go1.25.md:100-112

## go-06
Answer: Go 1.17 made programs about 5% faster on benchmarks and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-57

## go-08
Answer: Since Go 1.24. In that release you can still turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:150-172

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on toolchain switching. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the `go` line's minimum. If the `toolchain` line is missing, it is treated as `toolchain goV`, where V is the version from the `go` line.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:124-149; doc/go1.21.md:167-176

## go-11
Answer: Yes. Since Go 1.21, `-pgo` defaults to `-pgo=auto`. The go command uses a file named `default.pgo` in the main package's directory if one is present.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: By default an `sql.DB` keeps two idle connections. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-75; doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:99-101

## go-15
Answer: `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:397-398

## go-16
Answer: The go command tries the proxies in `GOPROXY` in order. If a proxy is followed by a comma, it moves to the next one only after a 404 or 410 response. If a proxy is followed by a pipe `|`, it moves on after any error. Other error statuses after a comma stop the fallback. The default `GOPROXY` is `https://proxy.golang.org,direct`.
Sources: doc/go1.15.md:102-111; ref/mod.md:4462-4475; ref/mod.md:3713-3740

## go-17
Answer: 5 MiB. The formula is new memory = (live heap + GC roots) × GOGC/100 = (8 + 1 + 1) × 0.5. Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello` (in general, `go mod init` followed by the module path). It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. Optional flags include `-fuzztime` (default: run indefinitely), `-fuzzminimizetime` (default 60s; set it to 0 to turn minimisation off) and `-parallel` (default `$GOMAXPROCS`). The fuzz test must be named `FuzzXxx`, take a `*testing.F`, and be in a `*_test.go` file.
Sources: doc/security/fuzz/index.md:180-199; doc/security/fuzz/index.md:38-44

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails, or deploying Go services with them.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform or Ansible. They only note that cloud projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:202-219

## go-22
Answer: NOT DOCUMENTED. The documents say nothing about machine learning training or blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, its examples use the values 50, 100 and 200, and it says GOGC can be set through the `GOGC` variable or `SetGCPercent`, with `GOGC=off` disabling the GC. It never states the default value outright.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the default public, Google-run module mirror, but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3491-3522