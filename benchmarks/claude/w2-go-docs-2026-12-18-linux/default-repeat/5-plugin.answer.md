21 of the 24 questions are answered from the docs. Three (go-20 to go-22) are off-topic and not covered. go-23 and go-24 are also not covered, even though they are on-topic.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if`/`else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." For example, structure the program so that only one goroutine at a time is responsible for a piece of data, and use goroutines and channels to coordinate. `sync` and `sync/atomic` are good for simple tasks such as reference counts or small-scale mutual exclusion. Large concurrent programs are likely to use both approaches.
Sources: doc/faq.md:1287-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice; the slice's elements are set to zero, not removed. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:38-55; doc/go1.21.md:925-946

## go-04
Answer: Not since Go 1.22. Before 1.22, loop variables were created once and updated on each iteration, so closures shared them; the fix was to pass the value as an argument to the closure. In Go 1.22 each iteration creates new variables. This applies to files that require Go 1.22 or newer through go.mod or a build constraint. `vet` no longer reports these captures in such files.
Sources: doc/go1.22.md:26-32; doc/go1.22.md:133-143; doc/faq.md:1481-1494

## go-05
Answer: From Go 1.25, on Linux, if the cgroup's CPU bandwidth limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to that limit. In Kubernetes this limit usually corresponds to the "CPU limit" option. The "CPU requests" option is ignored. The runtime also updates `GOMAXPROCS` periodically if the CPU count or the limit changes. Both behaviours are turned off if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: About 5% better performance and about 2% smaller binaries in Go 1.17. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-382

## go-07
Answer: Use `0b` or `0B` (for example `0b1011`), available since Go 1.13. Yes, digits can be grouped with underscores, such as `0b_1010_0110` or `1_000_000`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. A type alias can be parameterized like a defined type. In 1.24 you can still turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting was scheduled to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`. Very small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:149-170

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on toolchain switching. The form `<name>+auto` sets the starting default instead. The `toolchain` directive suggests a minimum toolchain, which may be newer than the strict minimum set by the `go` line.
Sources: doc/toolchain.md:40-64; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if present. `-pgo=off` turns PGO off.
Sources: doc/go1.21.md:180-189; doc/go1.21.md:260-268; doc/go1.20.md:141-169

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` is an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-79; doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:99-101

## go-15
Answer: The lexical section lists `module`, `go`, `require`, `replace`, `exclude` and `retract` as the allowed keywords. The grammar in the same reference also includes `tool` and `ignore` directives (ToolDirective, IgnoreDirective), so the two sections don't fully agree.
Sources: ref/mod.md:397-398; ref/mod.md:471-495

## go-16
Answer: The go command tries the next entry in the `GOPROXY` list, and reports an error if no entries are left. If a proxy finds modules but none of them contains the package, it reports an error instead of moving on. Separators also matter: after a comma it moves to the next proxy only on an HTTP 404 or 410; after a pipe (`|`) it moves on after any error.
Sources: ref/mod.md:303-311; doc/go1.15.md:102-111

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). The formula is Target = Live heap + (Live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18; before that only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=FuzzTestName`; the `-fuzz` value is a regex that matches a single fuzz test. Plain `go test` (or `go test -run=FuzzReverse`) only runs the seed corpus as a unit test. By default all other tests in the package run before fuzzing starts. Fuzzing can run indefinitely if it finds no errors, so you decide how long it runs. It should be run on a platform with coverage instrumentation (currently AMD64 and ARM64).
Sources: doc/security/fuzz/index.md:74-95; doc/tutorial/fuzz.md:293-302

## go-20
Answer: NOT DOCUMENTED. The docs don't mention Django or Ruby on Rails.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The docs don't mention Terraform or Ansible.
Sources: none

## go-22
Answer: NOT DOCUMENTED. Nothing found about machine-learning training or blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains that GOGC is set through the `GOGC` variable or `SetGCPercent`, that `GOGC=off` turns the GC off, and uses GOGC=100 in examples, but never says what the default is.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The docs say the go command uses the Go module mirror proxy.golang.org by default for public modules, but give no count of modules.
Sources: ref/mod.md:3491-3522; doc/go1.13.md:23-30