I have everything I need. Here are the answers.

## go-01
Answer: No. Go has no ternary operator (`?:`). Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in, one of three new built-ins in that release. It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:38-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before that release, the variables declared by a `for` loop were created once and updated on each iteration, so closures shared them. In Go 1.22 each iteration creates new variables, to avoid accidental sharing bugs. For the old behaviour, the FAQ's workaround was to pass the variable to the closure as an argument, e.g. `go func(u string){...}(v)`.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: This applies from Go 1.25. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored.

On all operating systems, the runtime also updates `GOMAXPROCS` periodically when the CPU count or cgroup limit changes. Both behaviours turn off if `GOMAXPROCS` is set manually, either through the environment variable or `runtime.GOMAXPROCS`. They can also be disabled with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-382

## go-07
Answer: Use the prefix `0b` or `0B` (e.g. `0b1011`), available since Go 1.13. Yes, digits can be grouped with underscores, e.g. `1_000_000` or `0b_1010_0110`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-44; doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24. A type alias can now be parameterized like a defined type. For now the feature can be disabled with `GOEXPERIMENT=noaliastypeparams`, but that setting is to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which enables automatic toolchain switching. The `toolchain` directive in go.mod declares a suggested toolchain. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. The `go` line sets the minimum required Go version.
Sources: doc/toolchain.md:47-60; ref/mod.md:629-650

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, and the go command uses a file named `default.pgo` in the main package's directory to enable PGO. In Go 1.20 it was only a preview.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268; doc/pgo.md:55-59

## go-12
Answer: Two idle connections by default. You can change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by DBMS and driver. For example, the Postgres `pq` driver uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A version with a pre-release suffix (such as `-beta.2`) is unstable and has no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:73-76

## go-15
Answer: The go.mod grammar lists `module`, `go`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`. The reference also documents `toolchain` and `godebug` directives for go.mod.
Sources: ref/mod.md:471-495; ref/mod.md:629-650; ref/mod.md:654-677

## go-16
Answer: It depends on the separator after that proxy in `GOPROXY`. After a comma, the go command moves on to the next source only on a 404 (Not Found) or 410 (Gone) response. After a pipe (`|`), it moves on after any error, including timeouts. If a proxy returns any other error status (e.g. 403), the go command does not move on.
Sources: ref/mod.md:2895-2906; ref/mod.md:3735-3740

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus GC roots). Yes, the root set counts, but only as of Go 1.18; before that GOGC counted only the live heap. The formula is target heap = live heap + (live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The tutorial uses `go test -fuzz=Fuzz`. Running `go test` without `-fuzz` only runs the seed inputs. Fuzz tests must be in `*_test.go` files.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:293-310; doc/security/fuzz/index.md:43

## go-20
Answer: NOT DOCUMENTED. Neither Django nor Ruby on Rails appears anywhere in the documentation.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Neither Terraform nor Ansible appears anywhere in the documentation.
Sources: none

## go-22
Answer: NOT DOCUMENTED. Searches for machine learning and blockchain only found unrelated passages, such as a pointer to the Go Wiki's learning resources.
Sources: doc/index.html:extracted-lines:273-277

## go-23
Answer: NOT DOCUMENTED. The GC guide explains what GOGC does, that it can be set with the `GOGC` environment variable or `SetGCPercent`, and that `GOGC=off` disables the GC; its examples use GOGC=100, but it never says that is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say only that, by default, the go command uses the Go module mirror (proxy.golang.org) for public modules; they give no count of the modules it serves.
Sources: ref/mod.md:3507-3516; doc/go1.13.md:23-30