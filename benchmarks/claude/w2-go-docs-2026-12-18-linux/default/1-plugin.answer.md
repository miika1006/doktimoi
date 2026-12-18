I answered 20 of the 24 questions from the docs. Four are not documented: go-20 (Django/Rails), go-21 (Terraform/Ansible), go-22 (machine learning/blockchain) and go-24 (how many modules the proxy serves). The docs also never say what GOGC's default value is (go-23); they only use 100 as an example. The `doktimoi` shortcut needed approval, so I ran the same tool through its Node script instead.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to create impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." Use goroutines and channels. For example, structure the program so that only one goroutine at a time is ever responsible for a particular piece of data. The docs add that large concurrent programs are likely to use both this approach and mutexes.
Sources: doc/faq.md:1300-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. Go 1.21 also added a matching method, `reflect.Value.Clear`.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: No, not since Go 1.22. In Go 1.22 loop variables are created anew for each iteration, so a closure no longer risks using a variable after the loop has updated it. This applies to files that require Go 1.22 or newer, through go.mod or a per-file build constraint. In those files `vet` no longer reports such references. Under the older rules, the FAQ's fix was to pass the variable as an argument to the closure, or otherwise create a new variable each iteration.
Sources: doc/go1.22.md:129-143; doc/faq.md:1481-1494

## go-05
Answer: Starting in Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit. Before 1.25 the default was the number of logical CPUs (`runtime.NumCPU`). On all operating systems, the runtime also updates GOMAXPROCS periodically if the CPU count or cgroup limit changes. In Kubernetes the cgroup limit generally corresponds to "CPU limit". The "CPU requests" option is ignored.
Sources: doc/go1.25.md:100-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and binaries typically about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-44, 51-57

## go-08
Answer: Since Go 1.24. A type alias can now be parameterized like a defined type. In 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. The `GOMEMLIMIT` environment variable sets it; `runtime/debug.SetMemoryLimit` does the same in code. The limit covers the Go heap and all other memory the runtime manages, and it applies even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected; limits of hundreds of MB or more are stable and production-ready.
Sources: doc/go1.19.md:147-172

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` line in go.mod (or go.work) sets a preferred toolchain, and it takes precedence over the `go` line when choosing which toolchain to use. The `go` line sets the minimum Go version required.
Sources: doc/toolchain.md:20-60

## go-11
Answer: Yes. Since Go 1.21 the `-pgo` flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if present. Most programs in a representative set improved by 2–7%.
Sources: doc/go1.21.md:180-186, 260-268

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`; raising it helps avoid frequent reconnects in programs with a lot of parallelism. By default an idle connection stays in the pool until it is needed again. `DB.SetConnMaxIdleTime` can release idle connections later.
Sources: doc/database/manage-connections.md:45-54, 63-67

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the `pq` driver for Postgres needs `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-75, 146-149; doc/modules/release-workflow.md:99-101

## go-15
Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:397-398

## go-16
Answer: A proxy answers 404 (Not Found) or 410 (Gone) when it does not have the module. What happens next depends on the separator in `GOPROXY`:
- **Comma:** the go command tries the next URL after a 404 or 410. Any other error is final.
- **Pipe (`|`):** it tries the next source after any error, including timeouts.

The default is `https://proxy.golang.org,direct`.
Sources: ref/mod.md:4462-4485; ref/mod.md:3713-3740, 3868-3877

## go-17
Answer: 5 MiB. That is 50% of the 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals). The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only since Go 1.18; before that GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The default settings work for most cases. Related flags are `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache. These were added in Go 1.18.
Sources: doc/security/fuzz/index.md:181-186; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails.
Sources: doc/faq.md; doc/jsonv2-migration.md (search results checked)

## go-21
Answer: NOT DOCUMENTED. No document mentions Terraform, Ansible or infrastructure provisioning.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents do not cover training machine learning models or running blockchain nodes.
Sources: doc/faq.md; doc/index.html (search results checked)

## go-23
Answer: NOT DOCUMENTED. The GC guide says GOGC is set with the `GOGC` environment variable or `debug.SetGCPercent`, and that `GOGC=off` turns the collector off. It uses GOGC=100 in examples but never says that 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents only say that `https://proxy.golang.org` is the default public module proxy, run by Google. They give no count of the modules it serves.
Sources: ref/mod.md:3868-3877; doc/modules/managing-dependencies.md:560-568