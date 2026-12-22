## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if`/`else` form is longer but clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." Pass data between goroutines over channels rather than sharing variables.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1557

## go-03
Answer: Go 1.21. It added the built-in `clear`, which deletes all elements from a map. On a slice it does not remove elements; it sets all of them to their zero value.
Sources: doc/go1.21.md:38, 46-50

## go-04
Answer: Not since Go 1.22. Before Go 1.22, one loop variable was shared across all iterations, so closures (for example, ones run as goroutines) could see later values. The workarounds were to pass the value as an argument or write `v := v` inside the loop. Since Go 1.22, each iteration gets a new variable. For code that requires Go 1.22 or newer, `vet` no longer reports this kind of capture.
Sources: doc/faq.md:1446-1454, 1490-1518; doc/go1.22.md:133-143

## go-05
Answer: This is the Go 1.25 behaviour. On Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the limit. In Kubernetes this limit usually corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all operating systems, the runtime also updates GOMAXPROCS periodically if the CPU count or the cgroup limit changes. Both behaviours turn off if you set GOMAXPROCS yourself, either with the environment variable or with `runtime.GOMAXPROCS`. You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Compatibility adapters can add a very small overhead in two cases: calling an assembly function indirectly through a `func` value, and calling Go functions from assembly.
Sources: doc/go1.17.md:371-403

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`. Since Go 1.13, you can group digits with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-44, 51-57

## go-08
Answer: Since Go 1.24, a type alias can have type parameters like a defined type. In 1.24 you could still turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit applies even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected. Limits of hundreds of MB or more are stable and production-ready.
Sources: doc/go1.19.md:149-171; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which enables automatic toolchain switching. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the strict minimum set by the `go` line. If go.mod has no `toolchain` line, it is treated as `toolchain` set to the `go` version. You can also use the form `<name>+auto`, for example `go1.21.3+auto`.
Sources: doc/toolchain.md:47-60, 145-149; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21. The `-pgo` build flag defaults to `-pgo=auto`, so PGO is on whenever a profile is present. The go command looks for a file named `default.pgo` in the main package's directory and uses it to build that program. PGO was first added as a preview in Go 1.20.
Sources: doc/go1.21.md:180-187, 260-268

## go-12
Answer: Two by default. You can change the limit with `DB.SetMaxIdleConns`. To release extra idle connections later, also use `DB.SetConnMaxIdleTime`.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and comes with no stability guarantees. Versions with a pre-release suffix are considered unstable and have no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

## go-15
Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:397-398

## go-16
Answer: It tries each proxy in the `GOPROXY` list in order until one responds successfully or returns a terminal error. What happens after a failure depends on the separator after the proxy URL. After a comma, the go command moves to the next entry only on a 404 or 410 response; any other error stops it. With the default `https://proxy.golang.org,direct`, it falls back to a direct connection when the mirror lacks the module.
Sources: ref/mod.md:4467-4478, 4503-4505

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB heap plus 2 MiB of roots). Yes, the root set (goroutine stacks and global pointers) counts, as of Go 1.18. Before that, GOGC counted only the live heap. The formula is target heap = live heap + (live heap + GC roots) × GOGC / 100.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init` with the module path as its argument, for example `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz=Fuzz`. You can add a time limit, for example `go test -fuzz=Fuzz -fuzztime 30s`. Other flags for `go test` are described in the fuzzing documentation.
Sources: doc/tutorial/fuzz.md:304-310, 699, 719-720

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails; the closest match was general advice not to use a memory limit in an environment you don't control.
Sources: doc/faq.md:1370-1404; doc/gc-guide.html:extracted-lines:203

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform, Ansible or infrastructure provisioning.
Sources: doc/faq.md:202-219, 1961-1969

## go-22
Answer: NOT DOCUMENTED. The documents do not cover training machine learning models or running blockchain nodes.
Sources: doc/faq.md:2046-2057; doc/go1.25.md:449-457

## go-23
Answer: NOT DOCUMENTED. The GC guide explains that GOGC is set with the `GOGC` environment variable or `SetGCPercent`, and that `GOGC=off` disables the GC. It uses GOGC=100 in its examples but never says 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119, 157

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the Google-run public module mirror and the default `GOPROXY` entry, but give no count of the modules it serves.
Sources: ref/mod.md:3868-3877; doc/modules/managing-dependencies.md:550-553; ref/mod.md:3507-3516