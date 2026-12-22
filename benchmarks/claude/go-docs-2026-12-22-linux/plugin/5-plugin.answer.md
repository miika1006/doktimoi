## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/effective_go.html:extracted-lines:1557; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map, and on a slice it zeroes all the elements. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:38-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before 1.22, a "for" loop's variables were created once and updated on each iteration, so every closure shared the same variable (for example, printing `c, c, c` instead of `a, b, c`); `go vet` helps detect this. Starting with Go 1.22, each iteration creates new variables, which removes this accidental sharing.
Sources: doc/faq.md:1446-1479; doc/faq.md:1515-1518; doc/go1.22.md:26-33

## go-05
Answer: As of Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the cgroup that contains the process. If that limit is lower than the number of logical CPUs available, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit generally corresponds to the "CPU limit" option. The runtime ignores the "CPU requests" option. On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the number of available logical CPUs or the cgroup limit changes.
Sources: doc/go1.25.md:104-112

## go-06
Answer: In Go 1.17, benchmarks showed performance improvements of about 5% and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B` (for example `0b1011`); this was added in Go 1.13. Yes, digits can be grouped with underscores (for example `0b_1010_0110` or `1_000_000`). An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-44; doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24, where a type alias may be parameterized like a defined type. For now it can be turned off with `GOEXPERIMENT=noaliastypeparams`, but the `aliastypeparams` setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. The runtime also tries to keep total GC CPU use at or below 50% to limit thrashing.
Sources: doc/go1.19.md:147-181; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which enables toolchain switching. The form `<name>+auto` (for example `go1.21.3+auto`) sets the starting default toolchain. The `toolchain` line in go.mod declares a suggested toolchain. The go command may switch to it if the default toolchain is older. If the line is omitted, an implicit `toolchain goV` is assumed, where V is the version from the `go` line. The `go` line declares the minimum required Go version.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:127-146

## go-11
Answer: Yes, as of Go 1.21; Go 1.20 had it only as a preview that needed the `-pgo` flag. It is on by default for binaries that have a `default.pgo` profile in the main package directory, and `go build` detects that file automatically. Most programs improve by about 2–7%.
Sources: doc/go1.21.md:260-268; doc/pgo.md:55-57; doc/go1.20.md:280-300

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders depend on the DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:22-24; doc/database/prepared-statements.md:9-12

## go-14
Answer: No. A version with a pre-release suffix such as `-beta` is considered unstable and has no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`. The same applies to major version 0.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:28-33, 73-75

## go-15
Answer: `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:397-398

## go-16
Answer: It depends on the separator in `GOPROXY`. After a comma, the go command moves to the next proxy only when it gets a 404 (Not Found) or 410 (Gone) response; any other error stops the lookup. After a pipe (`|`), it moves on after any error, including timeouts. The default `GOPROXY` is `https://proxy.golang.org,direct`.
Sources: ref/mod.md:4464-4481; doc/go1.15.md:102-111; ref/mod.md:3727-3733

## go-17
Answer: 5 MiB. That is 50% of 10 MiB of work (8 MiB live heap plus 1 MiB of stacks plus 1 MiB of globals). The formula is target = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18. Before that, only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:50-60

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The tutorial uses `-fuzz=Fuzz`. The default settings work for most fuzzing use cases.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-306

## go-20
Answer: NOT DOCUMENTED. Django and Ruby on Rails do not appear in the documents; the only deployment-related text is unrelated (jsonsplit migration, and GC memory-limit advice).
Sources: doc/jsonv2-migration.md:248-255; doc/gc-guide.html:extracted-lines:203

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and infrastructure provisioning do not appear in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents do not cover machine-learning training or blockchain nodes; the closest matches were unrelated go/ast and workspace text.
Sources: doc/go1.25.md:449-457; doc/tutorial/workspaces.md:269-279

## go-23
Answer: NOT DOCUMENTED. The GC guide uses GOGC=100 in its examples and says `GOGC=off` turns the GC off, but the excerpts I read never say that 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-111, 157

## go-24
Answer: NOT DOCUMENTED. The documents say the go command by default downloads public modules from proxy.golang.org, a public module mirror run by Google, but they give no count of modules.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3507-3516