I found answers in the docs for 20 of the 24 questions. Four are not documented: go-20, go-21, go-22 and go-24. For go-23 the docs only show GOGC example values, so I marked it not documented as well.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. On a map it deletes all elements; on a slice it zeroes all elements. The same release also added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: No, not since Go 1.22. Before 1.22 a "for" loop's variables were created once and updated on each iteration, so closures shared them. The workaround was to pass the variable to the closure as an argument. In Go 1.22 each iteration creates new variables, which removes these accidental sharing bugs. Because of this, `vet` no longer reports such references in files that require Go 1.22 or newer (set by go.mod or a per-file build constraint).
Sources: doc/go1.22.md:26-33; doc/go1.22.md:129-143; doc/faq.md:1481-1498, 1515-1518

## go-05
Answer: This is new in Go 1.25. On Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all OSes the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. Before 1.25 the default was `runtime.NumCPU`.
Sources: doc/go1.25.md:100-112, 120-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and about 2% smaller binaries on average. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B` (for example `0b1011`); this was added in Go 1.13. Yes, digits can be grouped with underscores, such as `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-44, 51-57

## go-08
Answer: Since Go 1.24. A type alias can now be parameterized like a defined type. For now it can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other runtime-managed memory. It is respected even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:147-170

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod suggests a toolchain, described as "a suggested minimum toolchain," which may be newer than the strict `go` minimum. It takes effect only when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:155-176; ref/mod.md:629-650; doc/modules/gomod-ref.md:221-227

## go-11
Answer: Yes, since Go 1.21: the `-pgo` flag defaults to `-pgo=auto`. The go command uses a file named `default.pgo` in the main package's directory. PGO was a preview in Go 1.20.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two by default. You can change the limit with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in programs with a lot of parallelism.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. The examples use `?`, but the pq driver for Postgres uses `$1` instead.
Sources: doc/database/sql-injection.md:10-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version (for example `vx.x.x-beta.2`) carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-76, 148-149; doc/modules/release-workflow.md:99-101

## go-15
Answer: `module`, `go`, `require`, `replace`, `exclude` and `retract`, according to the lexical-elements section of the reference. Note that the same reference also documents a separate `toolchain` directive.
Sources: ref/mod.md:397-401; ref/mod.md:629-650

## go-16
Answer: A 404 (Not Found) or 410 (Gone) response means the proxy does not have the module. The go command then moves on to the next entry in `GOPROXY`. With a comma separator it only falls back after a 404 or 410; any other error stops it. With a pipe (`|`) separator it falls back after any error. The default `GOPROXY` is `https://proxy.golang.org,direct`.
Sources: doc/go1.15.md:102-111; ref/mod.md:4470-4472; ref/mod.md:3713-3740; doc/modules/managing-dependencies.md:577-582

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, run inside the `hello` directory. It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=FuzzTestName` (or `go test -fuzz FuzzFoo`); the flag takes a regex that must match a single fuzz test. Plain `go test` runs fuzz tests only as unit tests against the seed corpus. By default all other tests in the package run before fuzzing starts. Fuzzing continues until it finds a failing input or you cancel it (for example with Ctrl-C). It should run on a platform with coverage instrumentation (currently AMD64 and ARM64).
Sources: doc/security/fuzz/index.md:73-107

## go-20
Answer: NOT DOCUMENTED. The docs never mention Django or Rails; the closest material is a tutorial on building a RESTful web service with Go and the Gin framework.
Sources: doc/tutorial/web-service-gin.md:6-35

## go-21
Answer: NOT DOCUMENTED. The docs never mention Terraform or Ansible; the FAQ only notes that cloud projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:202-219

## go-22
Answer: NOT DOCUMENTED. The docs contain nothing about training machine learning models or running blockchain nodes in Go.
Sources: doc/faq.md:202-219

## go-23
Answer: NOT DOCUMENTED. The GC guide gives example GOGC values (50, 100, 200), says GOGC can be set with the `GOGC` environment variable or `SetGCPercent`, and says `GOGC=off` disables the GC; I found no passage that states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The docs say Go tools download from proxy.golang.org (a public, Google-run module mirror) by default, but give no count of modules served.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3868-3877