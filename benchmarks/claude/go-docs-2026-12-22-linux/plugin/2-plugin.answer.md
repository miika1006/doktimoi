Searches are done. 19 questions are answered from the docs, and 5 (go-20 to go-24) are not documented.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if expr { n = trueVal } else { n = falseVal }` statement instead. The FAQ says the designers saw `?:` used too often to make hard-to-read expressions, and that the longer `if-else` form is clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/effective_go.html:extracted-lines:1549-1561; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. Go 1.21 also added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:46-50, doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before that, a "for" loop's variables were created once and updated on each iteration. From Go 1.22, each iteration creates new variables, which avoids accidental sharing. With older semantics you had to pass the variable to the closure as an argument, e.g. `go func(u string){...}(v)`.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: This changed in Go 1.25. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit. In Kubernetes this usually corresponds to the "CPU limit" option. On all OSes, the runtime also updates GOMAXPROCS from time to time if the CPU count or the cgroup limit changes. Kubernetes' "CPU requests" option is not considered. Both behaviours turn off if GOMAXPROCS is set manually (the environment variable or `runtime.GOMAXPROCS`). They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: The prefix `0b` or `0B` (e.g. `0b1011`), added in Go 1.13. Yes, digits can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore can go between any two digits or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Go 1.24. A type alias can now take type parameters like a defined type. For now it can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 added it. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, and it still applies when `GOGC=off`.
Sources: doc/go1.19.md:150-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on toolchain switching. The `<name>+auto` form, e.g. `go1.21.3+auto`, sets the starting default. The `toolchain` directive in go.mod suggests a minimum toolchain, which can be newer than the `go` line's minimum. If the `toolchain` line is missing, it is treated as `toolchain goV`, where V is the version on the `go` line.
Sources: doc/toolchain.md:47-60, doc/toolchain.md:127-149; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it to turn on PGO for that program.
Sources: doc/go1.21.md:180-187, doc/go1.21.md:260-268; doc/pgo.md:55-56

## go-12
Answer: Two idle connections. You can change this with `DB.SetMaxIdleConns`, and raising it can avoid frequent reconnects in highly parallel programs.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like alpha or beta and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-76, doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:99-101

## go-15
Answer: The lexical-elements section lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The toolchain docs also describe a `toolchain` line in go.mod, which that list doesn't include.
Sources: ref/mod.md:381-399; doc/toolchain.md:127-149

## go-16
Answer: If no modules are found at a `GOPROXY` entry, the go command tries the next entry in the list. If no entries are left, it reports an error. If modules are found but none contain the package, it reports an error and does not move on. A 404 or 410 response means the module is not on that server, so the go command falls back to the next entry. Other error codes stop the fallback.
Sources: ref/mod.md:303-311, ref/mod.md:4466-4473, ref/mod.md:3713-3740

## go-17
Answer: 5 MiB. That is 50% of the 10 MiB of work (live heap plus roots). Yes, the root set counts, but only as of Go 1.18. Before that GOGC counted only the live heap. Formula: Target heap = Live heap + (Live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz=Fuzz`. Other options are `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-310; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The docs don't mention Django or Ruby on Rails, and they don't cover deploying with them.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The docs don't mention Terraform or Ansible.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The docs say nothing about training machine learning models or running blockchain nodes.
Sources: doc/faq.md:2048-2057 (checked, unrelated)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC (set with the `GOGC` variable or `SetGCPercent`; `GOGC=off` turns off GC). Its examples use GOGC=100, but it never says what the default is.
Sources: doc/gc-guide.html:extracted-lines:93-119, doc/gc-guide.html:extracted-lines:129-157

## go-24
Answer: NOT DOCUMENTED. The docs only say the go command downloads public modules from proxy.golang.org by default. They give no count of modules it serves.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3507-3516