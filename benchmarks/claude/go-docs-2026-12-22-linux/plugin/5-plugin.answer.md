Searches are done; here are the 24 answers. Four questions (go-20 to go-24, except go-23 which is partly covered) aren't answered by the documents. Those are marked NOT DOCUMENTED.

## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead, for example `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass data between goroutines over channels instead of sharing memory directly.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice; it doesn't remove slice elements. The same release added the matching reflect method `Value.Clear`.
Sources: doc/go1.21.md:46-50; doc/go1.21.md:932-937

## go-04
Answer: No, not since Go 1.22. Before that, the variables declared by a `for` loop were created once and updated on each iteration, so closures shared them. In Go 1.22 each iteration creates new variables, which avoids accidental sharing bugs. With the older behavior, the workaround was to pass the variable to the closure as an argument.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: This applies from Go 1.25. On Linux, the runtime looks at the CPU bandwidth limit of the cgroup that contains the process. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all operating systems, the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. Both behaviors turn off if you set `GOMAXPROCS` yourself, either with the environment variable or with `runtime.GOMAXPROCS`. You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled on Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-382

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`. Since Go 1.13, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-44; doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24, which fully supports generic type aliases: an alias can be parameterized like a defined type. In 1.24 the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which enables toolchain switching. The `toolchain` directive in go.mod sets a suggested minimum toolchain, which may be newer than the strict minimum in the `go` line. A form such as `GOTOOLCHAIN=go1.21.3+auto` sets the starting default but still allows switching to a newer toolchain.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. The go command uses a file named `default.pgo` in the main package's directory if one exists. PGO was a preview in Go 1.20.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268; doc/pgo.md:55-56

## go-12
Answer: Two idle connections by default. `DB.SetMaxIdleConns` changes this limit.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-75, 148-149; doc/modules/release-workflow.md:99-102

## go-15
Answer: The lexical-elements section lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The grammar in the same reference also includes `tool` and `ignore` directives. The release notes describe the `toolchain` directive (Go 1.21) and the `tool` directive (Go 1.24).
Sources: ref/mod.md:381-416; ref/mod.md:471-485; doc/go1.21.md:174-176; doc/go1.24.md:33-41

## go-16
Answer: `GOPROXY` holds a list of proxies, and the go command tries them in order until one gives a successful response or a terminal error. A proxy answers 404 (Not Found) or 410 (Gone) when it doesn't have the module. After a URL followed by a comma, the go command moves to the next source only on a 404 or 410. After a URL followed by a pipe (`|`), it moves on after any error, including timeouts. Any other error after a comma is printed, and the go command does not fall back.
Sources: ref/mod.md:2895-2906; ref/mod.md:4468-4473; ref/mod.md:3931-3935

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals). The root set does count, but only since Go 1.18; before that only the live heap counted. The formula is target heap = live heap + (live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints `go: creating new go.mod: module example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=Fuzz`. Without `-fuzz`, `go test` (or `go test -run=FuzzReverse`) only runs the seed inputs. Fuzz tests must be in `*_test.go` files.
Sources: doc/tutorial/fuzz.md:293-310; doc/security/fuzz/index.md:43

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django or Ruby on Rails.
Sources: doc/faq.md:1370-1404 (search found no matches)

## go-21
Answer: NOT DOCUMENTED. The documents don't mention Terraform, Ansible or infrastructure provisioning.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents don't cover training machine learning models or running blockchain nodes.
Sources: doc/faq.md:2046-2057 (search found no relevant matches)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains that GOGC is set with the `GOGC` environment variable or `SetGCPercent`, and that `GOGC=off` disables the GC. It uses GOGC=100 in an example but never says that 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say the go command uses the Go module mirror (proxy.golang.org) by default for public modules, but they give no count of modules served.
Sources: ref/mod.md:3491-3522; doc/go1.13.md:23-30; ref/mod.md:4736-4739