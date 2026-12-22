## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/effective_go.html:extracted-lines:1557; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:38-50, doc/go1.21.md:932-937

## go-04
Answer: No, not from Go 1.22 onward. Since Go 1.22, each loop iteration gets a new loop variable, so closures no longer share it. Before 1.22 they did share it, and the usual fix was `v := v` inside the loop. The new behaviour applies to files that require Go 1.22 or newer (through go.mod or a per-file build constraint), and `vet` no longer reports these captures there.
Sources: doc/faq.md:1446-1454, doc/faq.md:1500-1518; doc/go1.22.md:133-143

## go-05
Answer: On Linux (Go 1.25), the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit. On all OSes, the runtime also updates GOMAXPROCS periodically when the CPU count or the cgroup limit changes. In Kubernetes, the cgroup limit generally corresponds to the "CPU limit" option, and the "CPU requests" option is ignored. Both behaviours turn off if GOMAXPROCS is set manually (environment variable or `runtime.GOMAXPROCS`). They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B` (e.g. `0b1011`). This was added in Go 1.13. Yes, digits can be grouped with underscores (e.g. `0b_1010_0110`, `1_000_000`). An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, which lets a type alias be parameterized like a defined type. For now it can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on toolchain switching. The form `<name>+auto` (e.g. `go1.21.3+auto`) sets the starting default and still allows switching to a newer one. The `toolchain` line in go.mod suggests the toolchain, alongside the `go` line. Setting `GOTOOLCHAIN` explicitly can override both lines.
Sources: doc/toolchain.md:47-60

## go-11
Answer: Yes, since Go 1.21. PGO is on by default for binaries that have a `default.pgo` profile in the main package's directory. PGO was a preview in Go 1.20. Most programs improve by about 2–7%.
Sources: doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release such as `vx.x.x-beta.2` carries no stability guarantees, and unstable versions are not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-79; doc/modules/release-workflow.md:99-104; ref/mod.md:130-133

## go-15
Answer: The allowed keywords listed are `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:397-398, ref/mod.md:339-353

## go-16
Answer: It depends on the separator after that proxy in `GOPROXY`. After a comma, the go command moves to the next source only if the proxy returns 404 (Not Found) or 410 (Gone). After a pipe (`|`), it moves on after any error, including timeouts. Any other error status after a comma stops the fallback. The default is `https://proxy.golang.org,direct`, so after the public proxy the command downloads straight from the module's repository.
Sources: ref/mod.md:2895-2906, ref/mod.md:3713-3740; doc/modules/managing-dependencies.md:560-568

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of GC work (heap plus roots). Yes, the root set counts: target heap = live heap + (live heap + GC roots) × GOGC/100. GOGC has included the root set only since Go 1.18; before that it counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init <module path>`, for example `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:50-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz=Fuzz` in the tutorial. The default settings work for most cases.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-306

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails. The only web-service material is a tutorial on building a RESTful API with Go and the Gin framework.
Sources: doc/tutorial/web-service-gin.md:6-35

## go-21
Answer: NOT DOCUMENTED. Searches found nothing about Terraform, Ansible or provisioning infrastructure.
Sources: none

## go-22
Answer: NOT DOCUMENTED. Searches found nothing about training machine-learning models or running blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, uses 100 in its examples, and says GOGC is set with the `GOGC` environment variable or `SetGCPercent` (and `GOGC=off` disables the GC), but it never says what the default is.
Sources: doc/gc-guide.html:extracted-lines:95-119

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as a public Google-run module mirror and the default `GOPROXY`, but give no count of modules.
Sources: doc/modules/managing-dependencies.md:550-568; ref/mod.md:3868-3877