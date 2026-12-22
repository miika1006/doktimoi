I've answered all 24 questions from the docs. Five aren't covered: go-20, go-21, go-22, go-23 and go-24.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was often used to write expressions that were hard to read. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added `clear` as one of three new built-ins. On a map it deletes all elements; on a slice it zeroes all elements rather than removing them. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:38-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before that, a "for" loop's variables were created once and updated on each iteration, so closures shared them. The old workaround was to pass the variable to the closure as an argument. From Go 1.22, each iteration creates new variables, which avoids accidental sharing.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: This applies from Go 1.25. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit. In Kubernetes, the cgroup limit usually corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all operating systems, the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. Both behaviours turn off if you set `GOMAXPROCS` yourself, through the environment variable or `runtime.GOMAXPROCS`. You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: Use `0b` or `0B`, for example `0b1011`. Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit. Both features arrived in Go 1.13.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, where a type alias may be parameterized like a defined type. For now it can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit works together with GOGC and still applies when `GOGC=off`.
Sources: doc/go1.19.md:150-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The form `<name>+auto` sets the starting default toolchain. The `toolchain` directive in go.mod sets a suggested minimum toolchain, which may be newer than the `go` line. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:167-176; ref/mod.md:629-634

## go-11
Answer: Yes, from Go 1.21: the `-pgo` build flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory, and if it finds one, it builds with profile-guided optimization.
Sources: doc/go1.21.md:180-187; doc/go1.21.md:260-268; doc/pgo.md:55-57

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`. If you raise it, you can also use `DB.SetConnMaxIdleTime` to release extra idle connections when things are quiet.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Placeholders depend on the database and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` is an alpha or beta milestone and comes with no stability guarantees.
Sources: doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:99-101

## go-15
Answer: Each line of go.mod is one directive: a keyword followed by arguments. The grammar lists these keywords: `module`, `go`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`. The reference also documents a separate `toolchain` directive.
Sources: ref/mod.md:339-353; ref/mod.md:471-485; ref/mod.md:629-634

## go-16
Answer: `GOPROXY` holds a list of proxies, and the go command tries them in order until one succeeds or returns a terminal error. If a proxy URL is followed by a comma, the go command moves to the next source only after a 404 (Not Found) or 410 (Gone) response. If it is followed by a pipe (`|`), it moves on after any error, including timeouts. The default is `https://proxy.golang.org,direct`, which does not fall back to `direct` on other errors.
Sources: ref/mod.md:2883-2906; ref/mod.md:4405-4473; doc/go1.15.md:102-111

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus GC roots). Yes, the root set counts, but only from Go 1.18; earlier versions counted only the live heap. The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, given the module path. In the tutorial: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test` with the `-fuzz` flag, for example `go test -fuzz=Fuzz`. Add `-fuzztime` to limit the run, for example `go test -fuzz=Fuzz -fuzztime 30s` fuzzes for 30 seconds and then exits if nothing fails. Other flags are covered in the fuzzing documentation.
Sources: doc/tutorial/fuzz.md:304-306; doc/tutorial/fuzz.md:695-696; doc/tutorial/fuzz.md:719-720

## go-20
Answer: NOT DOCUMENTED. The words Django, Ruby and Rails don't appear anywhere in the docs.
Sources: doc/faq.md:1370-1404 (search returned no relevant match)

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and provisioning are not mentioned in the docs.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The docs don't mention blockchain, and nothing relevant came up for machine learning.
Sources: doc/faq.md:2046-2057 (search returned no relevant match)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains that GOGC is set with the `GOGC` environment variable or `SetGCPercent`, and that `GOGC=off` turns off the collector. Its examples use GOGC=100, but it never says what the default value is.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/go1.19.md:155-162

## go-24
Answer: NOT DOCUMENTED. The docs say the go command uses the Go module mirror (proxy.golang.org) for public modules by default, but they give no count of the modules it serves.
Sources: ref/mod.md:3507-3516; doc/go1.13.md:23-30; ref/mod.md:4736-4739