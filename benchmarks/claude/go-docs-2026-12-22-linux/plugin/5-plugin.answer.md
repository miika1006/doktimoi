Here are the answers to all 24 questions. Nine of them (go-12, go-13, go-14 and go-18 through go-23) are covered further down this list. Three questions (go-21, go-23 and go-24) are not answered by the documents. go-20 and go-22 are also mostly undocumented: the docs mention deployment and machine learning only in passing.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was often used to build hard-to-read expressions. A language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In practice this means passing data between goroutines over channels rather than sharing variables.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear` (along with `min` and `max`). `clear` deletes all elements from a map. On a slice it zeroes all the elements rather than removing them. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:38-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before 1.22, the variables declared by a `for` loop were created once and updated on each iteration, so closures shared them. Since Go 1.22 each iteration creates new variables, which avoids these accidental sharing bugs. With the old behaviour, the FAQ's workaround is to pass the variable to the closure as an argument.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: This applies from Go 1.25 on Linux. The runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower value. In Kubernetes this limit usually corresponds to the "CPU limit" option. The "CPU requests" option is not considered.
- On all operating systems, the runtime also updates `GOMAXPROCS` periodically when the CPU count or cgroup limit changes.
- Both behaviours are turned off if `GOMAXPROCS` is set manually, either with the environment variable or with `runtime.GOMAXPROCS`.
- They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. In that release the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is scheduled to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` directive (from Go 1.21) suggests a minimum toolchain, which may be newer than the `go` line. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:167-176; ref/mod.md:629-650

## go-11
Answer: Yes, since Go 1.21. The `-pgo` build flag defaults to `-pgo=auto`. In that mode the go command uses a file named `default.pgo` in the main package's directory. `-pgo=off` turns PGO off, and `-pgo=/path` uses a profile at a specific path. PGO was a preview in Go 1.20.
Sources: doc/go1.21.md:180-187; doc/go1.21.md:260-268; doc/pgo.md:61-65

## go-12
Answer: Two idle connections. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the Postgres `pq` driver uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-33; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release such as `vx.x.x-beta.2` carries no stability guarantees. Unstable versions are not subject to compatibility requirements, so `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

## go-15
Answer: The "Lexical elements" section lists the keywords `module`, `go`, `require`, `replace`, `exclude` and `retract`. However, the grammar on the same page also allows `tool` and `ignore` directives, and the reference separately documents a `toolchain` directive.
Sources: ref/mod.md:395-399; ref/mod.md:471-495; ref/mod.md:629-650

## go-16
Answer: It depends on the separator in `GOPROXY`:
- **Comma after the URL:** the go command moves on to the next source only after a 404 (Not Found) or 410 (Gone) response. Any other error is terminal.
- **Pipe (`|`) after the URL:** it moves on after any error, including non-HTTP errors such as timeouts.
Sources: ref/mod.md:2895-2906; ref/mod.md:4470-4479

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, only the live heap was counted. The formula is: target heap = live heap + (live heap + GC roots) × GOGC / 100.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, given the module path, for example `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, or `go test -fuzz=Fuzz` as in the tutorial. Without `-fuzz`, `go test` runs the fuzz test as a normal unit test.
- By default fuzzing runs until it finds a failure or you stop it with Ctrl-C.
- `-fuzztime` limits how long it runs, for example `-fuzztime 10s`.
- `-fuzzminimizetime` is also available.
Sources: doc/security/fuzz/index.md:74-75; doc/tutorial/fuzz.md:304-317; doc/tutorial/fuzz.md:676-679; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django, Ruby or Rails, and say nothing about deploying a Go service with them.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and provisioning appear nowhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. Blockchain appears nowhere in the documents, and the search found nothing on machine learning in Go beyond passing mentions.
Sources: doc/index.html:extracted-lines:273-277

## go-23
Answer: NOT DOCUMENTED. The GC guide explains how GOGC works and gives worked examples with GOGC set to 100, 50 and 200. It says GOGC can be set with the `GOGC` variable or `SetGCPercent`, or turned off with `GOGC=off`. It never states a default value.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say the go command uses the Go module mirror (proxy.golang.org) by default for public modules, but they give no count of the modules it serves.
Sources: ref/mod.md:3491-3522; doc/go1.13.md:23-30; ref/mod.md:4736-4739