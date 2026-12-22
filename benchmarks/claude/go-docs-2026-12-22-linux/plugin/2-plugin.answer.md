## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." The FAQ points to the Share Memory By Communicating code walk and its article for a detailed discussion.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1557

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:38, 46-50, 932-937

## go-04
Answer: No, not from Go 1.22 on. In Go 1.22, loop variables are created anew for each iteration, so a closure no longer uses a variable after the loop has updated it. Before Go 1.22 the loop variable was shared, which could cause confusion with closures run as goroutines. `vet` no longer reports this pattern in files that require Go 1.22 or newer, set by go.mod or a per-file build constraint.
Sources: doc/go1.22.md:133-143; doc/faq.md:1446-1454

## go-05
Answer: This applies from Go 1.25. On Linux, the runtime looks at the CPU bandwidth limit of the cgroup that contains the process. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all OSes the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. Both behaviors turn off if `GOMAXPROCS` is set manually, through the environment variable or `runtime.GOMAXPROCS`. They can also be disabled with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, as in `0b1011`; this arrived in Go 1.13. Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:34-44, 51-57

## go-08
Answer: Since Go 1.24, where a type alias may be parameterized like a defined type. In 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`, but the `aliastypeparams` setting was to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:150-171

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod (or go.work) suggests a minimum toolchain, which may be newer than the strict `go` minimum. If the `toolchain` line is missing, the module is treated as if it had `toolchain go<V>`, where V comes from the `go` line.
Sources: doc/toolchain.md:47-60, 134-146; doc/go1.21.md:167-176

## go-11
Answer: Yes, from Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it to enable PGO for that program.
Sources: doc/go1.21.md:181-187, 260-268

## go-12
Answer: Two. By default an `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders depend on the DBMS and driver. For example, the pq driver for Postgres takes `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25

## go-14
Answer: No. A version with a pre-release suffix (for example `v1.5.0-beta`) is unstable and is not subject to compatibility requirements, so it may not be compatible with `v1.5.0`. Only a stable major release guarantees backward compatibility.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:70-75

## go-15
Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:397-398

## go-16
Answer: The go command contacts each proxy in the `GOPROXY` list in order. A proxy signals that it does not have the module with a 404 (Not Found) or 410 (Gone) response. If the proxy URL is followed by a comma, the go command moves on to the next URL after a 404 or 410; any other error is terminal. If it is followed by a pipe (`|`), the go command moves on after any error.
Sources: ref/mod.md:4467-4480

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, GOGC counted only the live heap. The formula is Target heap = Live heap + (Live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init` with the module name, for example `go mod init example/hello`. The output is "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:50-59

## go-19
Answer: Run `go test` with the `-fuzz` flag, as in `go test -fuzz={FuzzTestName}`. The tutorial sets it to `Fuzz`. The default go command settings work for most fuzzing use cases.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-306

## go-20
Answer: NOT DOCUMENTED. The documents do not mention deploying with Django or Ruby on Rails. The closest material is about deployment environments for the GC memory limit.
Sources: doc/faq.md:1370-1404; doc/gc-guide.html:extracted-lines:203

## go-21
Answer: NOT DOCUMENTED. Searches found nothing on Terraform, Ansible or provisioning infrastructure.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents say nothing about training machine learning models or running blockchain nodes.
Sources: doc/faq.md:2046-2057

## go-23
Answer: NOT DOCUMENTED. The GC guide explains how GOGC works and gives examples with values 50, 100 and 200. It also says GOGC can be set through the `GOGC` environment variable or `SetGCPercent`, and can be set to `off`. None of the passages I found states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-111

## go-24
Answer: NOT DOCUMENTED. The documents only define a module proxy as a web server that implements the GOPROXY protocol and serves version info, go.mod files and module zips. No passage I found gives a count of modules served.
Sources: ref/mod.md:4736-4739; doc/modules/developing.md:72-90