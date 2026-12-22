I found answers to 19 of the 24 questions. The other five (go-20, go-21, go-22, go-23, go-24) are NOT DOCUMENTED; go-23 is the notable one, since the docs never state GOGC's default.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The FAQ adds that the `if-else` form is clearer and that a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1557

## go-03
Answer: Go 1.21 added the `clear` built-in. On a map it deletes all elements; on a slice it zeroes all elements rather than removing them. The matching `reflect.Value.Clear` method was also added.
Sources: doc/go1.21.md:38-50, 932-937

## go-04
Answer: Not since Go 1.22. Before 1.22, a "for" loop's variables were created once and updated on each iteration, so closures shared them. From Go 1.22, each iteration creates new variables to avoid accidental sharing bugs. For files that need Go 1.22 or newer (set by go.mod or a per-file build constraint), `vet` no longer reports these captures.
Sources: doc/go1.22.md:20-31, 133-143; doc/faq.md:1446-1454

## go-05
Answer: This is the Go 1.25 behavior. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option. On all OSes, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. The "CPU requests" setting is not considered. Both behaviors turn off if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS`). They can also be disabled with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: The prefix is `0b` or `0B` (for example `0b1011`), available since Go 1.13. Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, which fully supports parameterized type aliases. For now the feature can be disabled with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. The limit is respected even when `GOGC=off`. The documents I read do not name the environment variable that sets it, though; neither the Go 1.19 release notes nor the GC guide excerpts mention it.
Sources: doc/go1.19.md:147-181

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `<name>+auto` form, such as `go1.21.3+auto`, sets the starting default. The `toolchain` directive in go.mod (or go.work) sets the suggested minimum toolchain, which may be newer than the `go` line's strict minimum. If the `toolchain` line is omitted, it is treated as `toolchain goV`, where V is the version on the `go` line.
Sources: doc/toolchain.md:47-60, 124-147; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21, where the `-pgo` flag defaults to `-pgo=auto`. Before 1.21 the default was `-pgo=off`. The go command looks for a file named `default.pgo` in the main package's directory. A different profile can be passed with `go build -pgo=/path/to/profile`, which applies to all main packages. `-pgo=off` disables PGO.
Sources: doc/go1.21.md:178-187, 260-268; doc/pgo.md:55-71

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25

## go-14
Answer: No. A version with a pre-release suffix, such as `v1.5.0-beta`, is considered unstable and is not bound by compatibility requirements. It may not be compatible with `v1.5.0`. Versions with major version 0 are unstable for the same reason.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:35-83

## go-15
Answer: The allowed keywords listed are `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:397-398

## go-16
Answer: If no module is found at a `GOPROXY` entry, the go command tries the next entry in the list. If no entries are left, it reports an error. A proxy signals that a module is not available with a 404 or 410 response. If modules are found but none contains the package, an error is reported.
Sources: ref/mod.md:303-311, 4467-4473

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB live heap + 2 MiB of roots). The formula is target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18; earlier versions counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init`, run with the module path, for example `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`; the tutorial example is `go test -fuzz=Fuzz`. The default settings suit most cases. Optional flags are `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:308-310; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documentation never mentions Django or Ruby on Rails.
Sources: doc/faq.md:1370-1404; doc/gc-guide.html (searched)

## go-21
Answer: NOT DOCUMENTED. The documentation never mentions Terraform or Ansible.
Sources: doc/faq.md:202-219, 1961-1969 (searched)

## go-22
Answer: NOT DOCUMENTED. The documentation says nothing about training machine learning models or running blockchain nodes.
Sources: doc/faq.md:2046-2057, 987-1007 (searched)

## go-23
Answer: NOT DOCUMENTED. The GC guide uses GOGC=100 in its examples and explains that GOGC can be set with the `GOGC` environment variable, with `debug.SetGCPercent`, or turned off with `GOGC=off`. It never states what the default is.
Sources: doc/gc-guide.html:extracted-lines:93-111, 121-123

## go-24
Answer: NOT DOCUMENTED. The documents say only that, by default, the go command downloads public modules from proxy.golang.org, a module mirror run by Google. They give no count of modules served.
Sources: ref/mod.md:3507-3516, 4503-4505; doc/modules/managing-dependencies.md:550-553