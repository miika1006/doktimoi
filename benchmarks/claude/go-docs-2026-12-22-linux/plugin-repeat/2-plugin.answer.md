## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build impenetrably complex expressions, and that the `if-else` form, though longer, is clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1557

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. `reflect.Value.Clear` is the matching method.
Sources: doc/go1.21.md:38-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before 1.22, closures in a loop could share the loop variable, which caused confusion with goroutines. From Go 1.22, loop variables are created anew for each iteration. This applies to files that require Go 1.22 or newer through go.mod or a build constraint. For such files `vet` no longer reports loop-variable capture.
Sources: doc/faq.md:1446-1454; doc/go1.22.md:133-143

## go-05
Answer: As of Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. On all OSes the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. In Kubernetes the cgroup limit generally corresponds to the "CPU limit" option, and the runtime does not consider the "CPU requests" option. Both behaviours turn off if `GOMAXPROCS` is set manually through the environment variable or `runtime.GOMAXPROCS`. They can also be turned off with `GODEBUG` `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (since Go 1.13). Yes, digits can be grouped with underscores, such as `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, which means a type alias can be parameterized like a defined type. In 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, and it is respected even when `GOGC=off`.
Sources: doc/go1.19.md:149-170; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `go` line sets the minimum required Go version. The `toolchain` line in go.mod or go.work sets a preferred toolchain, which takes precedence over the `go` line when the go command chooses a toolchain.
Sources: doc/toolchain.md:20-60

## go-11
Answer: Yes, since Go 1.21: the `-pgo` flag defaults to `-pgo=auto`. The go command then looks for a file named `default.pgo` in the main package's directory and uses it if it is there. You can also pass a path with `-pgo=/path` or turn PGO off with `-pgo=off`. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:55-71; doc/go1.21.md:180-187

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by DBMS and driver. For example, the pq driver for Postgres needs `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A version with a pre-release suffix, such as `v1.5.0-beta`, counts as unstable and has no compatibility requirements, so it may not be compatible with `v1.5.0`. Only the release version guarantees backward compatibility.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:70-75

## go-15
Answer: The lexical section lists `module`, `go`, `require`, `replace`, `exclude` and `retract` as the allowed keywords. The EBNF grammar's directive list also includes `tool` and `ignore` directives.
Sources: ref/mod.md:381-416; ref/mod.md:471-485

## go-16
Answer: It moves on to the next entry in `GOPROXY`, trying each proxy in order until one succeeds or there is a terminal error. A proxy says a module is unavailable with a 404 (Not Found) or 410 (Gone) response. With a comma separator, the go command falls back only after a 404 or 410. With a pipe separator, it falls back after any error, including timeouts. Any other error status after a comma, such as 403, does not trigger a fallback.
Sources: ref/mod.md:2895-2906; ref/mod.md:4467-4473; ref/mod.md:3713-3740

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init` with the module name, for example `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz=Fuzz`. The default settings work for most cases.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-306

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails; the only deployment-related text found is a caution against using the memory limit in environments you don't control.
Sources: doc/faq.md; doc/gc-guide.html:extracted-lines:203; doc/jsonv2-migration.md:248-255

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and infrastructure provisioning do not appear in the documents.
Sources: doc/faq.md:1961-1969; doc/devel/weekly.html

## go-22
Answer: NOT DOCUMENTED. The documents cover neither machine-learning model training nor running blockchain nodes.
Sources: doc/faq.md:2046-2057; doc/go1.25.md:449-457

## go-23
Answer: NOT DOCUMENTED. The GC guide gives the target-heap formula and examples using GOGC 100, 50 and 200. It says GOGC is set through the `GOGC` environment variable or `SetGCPercent`, and that `GOGC=off` turns the GC off. It never says which value is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/go1.9.md:291-296

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the default public, Google-run module mirror, but they give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3507-3516; ref/mod.md:4736-4739