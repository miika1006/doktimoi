## go-01
Answer: No. Go has no `?:` ternary operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer.
Sources: doc/faq.md:1520-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/effective_go.html:extracted-lines:1557; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the `clear` built-in. On a map it deletes all elements. On a slice it does not remove anything; it sets every element to its zero value.
Sources: doc/go1.21.md:36-50

## go-04
Answer: Not since Go 1.22. From Go 1.22 on, each iteration of a "for" loop creates new loop variables, so closures no longer share one variable. Before Go 1.22 the variables were created once and updated on each iteration, so closures shared them. The old workaround was to write `v := v` inside the loop. `vet` also stopped reporting these captures for code that requires Go 1.22 or newer.
Sources: doc/go1.22.md:25-31; doc/faq.md:1444-1518; doc/go1.22.md:133-143

## go-05
Answer: This is new in Go 1.25.
- On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit usually corresponds to the "CPU limit" option.
- On all OSes, the runtime periodically updates `GOMAXPROCS` when the CPU count or the cgroup limit changes.
- The "CPU requests" option is not considered.
- Both behaviors are turned off if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: The prefix `0b` or `0B` writes a binary integer literal (e.g. `0b1011`); this came in Go 1.13. Yes, digits can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. A type alias can now be parameterized like a defined type. For now, `GOEXPERIMENT=noaliastypeparams` disables the feature, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:18-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. The `GOMEMLIMIT` environment variable sets it; `runtime/debug.SetMemoryLimit` is the equivalent call. The limit covers the Go heap and all other memory the runtime manages. It works together with GOGC and is still respected when `GOGC=off`.
Sources: doc/go1.19.md:147-166

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on toolchain switching. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the `go` line. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; ref/mod.md:629-650; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`. In that mode, the go command uses a file named `default.pgo` in the main package's directory if one exists. You can pass a different profile with `-pgo=/path`, or turn PGO off with `-pgo=off`. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:55-71; doc/go1.21.md:180-187

## go-12
Answer: Two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A version with a pre-release suffix (e.g. `v1.5.0-beta`) counts as unstable and has no compatibility requirements; `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:35-83

## go-15
Answer: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The section on the `toolchain` directive also describes a `toolchain` keyword.
Sources: ref/mod.md:397-401; ref/mod.md:629-650

## go-16
Answer: The go command tries each proxy in `GOPROXY` in order until one succeeds or returns a terminal error. A proxy answers 404 (Not Found) or 410 (Gone) when it doesn't have the module.
- If the URL is followed by a comma, the go command moves to the next entry only after a 404 or 410; any other error is terminal.
- If the URL is followed by a pipe, it moves on after any error, including timeouts.
- With the default `https://proxy.golang.org,direct`, the go command falls back to a direct connection to version control.
Sources: ref/mod.md:4467-4508

## go-17
Answer: 5 MiB. That is 50% of the 10 MiB of work (8 MiB live heap + 2 MiB GC roots). Yes, the root set counts, but only from Go 1.18; before that, only the live heap was counted. The formula is target = live heap + (live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init` with the module path, e.g. `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:50-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The tutorial runs `go test` with `-fuzz=Fuzz`.
Sources: doc/security/fuzz/index.md:179-186; doc/tutorial/fuzz.md:304-319

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails, and they have no guide on deploying a service with either.
Sources: doc/faq.md:1370-1404; doc/jsonv2-migration.md:248-255

## go-21
Answer: NOT DOCUMENTED. The documents never mention Terraform or Ansible, or provisioning infrastructure.
Sources: doc/faq.md:202-219; doc/faq.md:1961-1969

## go-22
Answer: NOT DOCUMENTED. The documents never mention blockchain, and I found nothing on training machine learning models.
Sources: doc/faq.md:2046-2057; doc/go1.25.md:449-457

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC with example values of 50, 100 and 200. It says GOGC can be set through the `GOGC` environment variable or `SetGCPercent`, and `GOGC=off` turns the GC off. None of the passages I read states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/go1.19.md:157-163

## go-24
Answer: NOT DOCUMENTED. The documents say the default `GOPROXY` is `https://proxy.golang.org,direct` (a module mirror run by Google), but they give no count of modules it serves.
Sources: ref/mod.md:4500-4508; doc/modules/managing-dependencies.md:560-568; ref/mod.md:3507-3516