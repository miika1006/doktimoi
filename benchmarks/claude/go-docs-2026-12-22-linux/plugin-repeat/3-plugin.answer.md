## go-01
Answer: No. Go has no ternary `?:` operator. Write an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/effective_go.html:extracted-lines:1557; doc/faq.md:1306

## go-03
Answer: Go 1.21. Its new `clear` built-in deletes all elements from a map and zeroes all elements of a slice. The same release added the matching `reflect` method `Value.Clear`.
Sources: doc/go1.21.md:38-50, doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before 1.22, the variables declared by a "for" loop were created once and updated on each iteration, so closures could share them. In Go 1.22 each iteration creates new variables, to avoid accidental sharing bugs. For files that require Go 1.22 or newer (through go.mod or a build constraint), `vet` no longer reports these captures.
Sources: doc/go1.22.md:18-40, doc/go1.22.md:133-143; doc/faq.md:1446-1454

## go-05
Answer: This is the Go 1.25 behaviour. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. Both behaviours turn off automatically if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`. Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may go between any two digits, or between the prefix and the first digit. Both features arrived in Go 1.13.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, where a type alias can be parameterized like a defined type. You can still turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but the `aliastypeparams` setting is due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19. The limit is set with the `GOMEMLIMIT` environment variable (or the equivalent runtime API). It covers the Go heap and all other memory the runtime manages, and it applies even when `GOGC=off`. Very small limits are not recommended; limits of hundreds of megabytes or more are stable and production-ready.
Sources: doc/go1.19.md:147-181

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` line in go.mod (or go.work) sets a preferred toolchain, which takes precedence over the `go` line when choosing a toolchain. The `go` line sets the minimum Go version required to use the module. If the `go` or `toolchain` line is newer than the bundled toolchain, the `go` command runs the newer toolchain.
Sources: doc/toolchain.md:6-60

## go-11
Answer: Yes, from Go 1.21. The `-pgo` build flag defaults to `-pgo=auto`. The `go` command looks for a file named `default.pgo` in the main package's directory and uses it if it exists. `-pgo=off` turns PGO off. In Go 1.20, PGO was a preview that you had to turn on.
Sources: doc/go1.21.md:180-187, doc/go1.21.md:260-268; doc/go1.20.md:152-162

## go-12
Answer: Two. By default an `sql.DB` keeps two idle connections at any time. `DB.SetMaxIdleConns` changes the limit.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees. Unstable versions are not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-79, doc/modules/version-numbers.md:146-149; ref/mod.md:130-133; doc/modules/release-workflow.md:99-101

## go-15
Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`. Each line of go.mod holds one directive: a keyword followed by arguments.
Sources: ref/mod.md:339-353, ref/mod.md:397-398

## go-16
Answer: For each `GOPROXY` entry, the `go` command asks for the latest version of every module path that might provide the package. If that proxy finds no modules, the command tries the next entry in the `GOPROXY` list, and reports an error if no entries are left. If modules are found but none contains the package, it reports an error. If several contain it, the one with the longest path is used.
Sources: ref/mod.md:303-316

## go-17
Answer: 5 MiB. That is 50% of the 10 MiB of work (8 MiB live heap plus 1 MiB stacks plus 1 MiB globals). The formula is new heap = (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init` with the module name, for example `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The default settings work for most cases. In the tutorial, `FuzzReverse` runs with `go test` and the `-fuzz` flag set to `Fuzz`.
Sources: doc/security/fuzz/index.md:179-186; doc/tutorial/fuzz.md:304-306

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails, and nothing describes deploying a Go service with those frameworks.
Sources: doc/faq.md (search hits only, nothing relevant); doc/jsonv2-migration.md:248-255; doc/gc-guide.html:extracted-lines:203

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and provisioning do not appear anywhere in the documents.
Sources: doc/faq.md:1961-1969; doc/devel/weekly.html:extracted-lines:3191

## go-22
Answer: NOT DOCUMENTED. The documents do not cover training machine learning models or running blockchain nodes in Go.
Sources: doc/faq.md:2046-2057; doc/go1.25.md:449-457

## go-23
Answer: NOT DOCUMENTED. The GC guide never states the default. It explains that GOGC is set with the `GOGC` environment variable or `debug.SetGCPercent`, that `GOGC=off` turns the GC off, and it uses GOGC=100 in its examples without calling that the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say Go tools download modules by default from proxy.golang.org (a public Google-run module mirror) or straight from the repository, but give no count of modules served.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3680-3715