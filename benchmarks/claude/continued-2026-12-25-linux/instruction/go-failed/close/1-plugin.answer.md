## go-01
Answer: No. Go has no ternary operator (`?:`). Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any given time. Effective Go adds that this can be taken too far. For example, a reference count may be better done with a mutex around an integer variable. As a high-level approach, though, using channels to control access makes clear, correct programs easier to write.
Sources: doc/faq.md:1297-1310; doc/effective_go.html:extracted-lines:1549-1559

## go-03
Answer: Go 1.21 added the `clear` built-in (alongside `min` and `max`). `clear` deletes all elements from a map. On a slice it zeroes all elements rather than removing them. Go 1.21 also added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before Go 1.22, a "for" loop's variables were created once and updated on each iteration, so all closures shared the same variable. The usual workarounds were passing the variable as an argument or writing `v := v`. In Go 1.22 each iteration creates new variables, which removes the accidental-sharing bug. Go 1.21 offered this change only as a preview, through the LoopvarExperiment. `vet` stops reporting such captures for files that require Go 1.22 or newer.
Sources: doc/go1.22.md:26-32; doc/go1.22.md:133-143; doc/faq.md:1444-1518; doc/go1.21.md:115-118

## go-05
Answer: As of Go 1.25, the runtime on Linux considers the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, the default GOMAXPROCS is the lower value. In Kubernetes, this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all operating systems, the runtime also periodically updates GOMAXPROCS when the CPU count or the cgroup limit changes. Both behaviours are turned off if GOMAXPROCS is set manually, either through the environment variable or `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Go 1.18 extended it to arm64, ppc64 and ppc64le, and to amd64 on all operating systems. On 64-bit ARM and PowerPC, typical gains were 10% or more.
Sources: doc/go1.17.md:371-381; doc/go1.18.md:472-483

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`; this arrived in Go 1.13. Yes, digits can be grouped with underscores, as in `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, where a type alias may be parameterized like a defined type. In Go 1.24 the feature can still be disabled with `GOEXPERIMENT=noaliastypeparams`, but that setting is to be removed in Go 1.25. Go 1.23 had only preview support, and generic aliases could not be used across package boundaries.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41

## go-09
Answer: Go 1.19 introduced it, set with the `GOMEMLIMIT` environment variable or `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, and it is respected even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected; limits of hundreds of MB or more are production-ready.
Sources: doc/go1.19.md:147-181; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which enables toolchain switching. Standard toolchains set this in `$GOROOT/go.env`, though repackaged toolchains may change it. If that file is missing or sets no default, `local` is assumed. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the `go` line. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:205-214; doc/go1.21.md:167-176; ref/mod.md:627-637

## go-11
Answer: Yes, as of Go 1.21: the `-pgo` build flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if present. Use `-pgo=off` to disable PGO, or `-pgo=<path>` to point at a different profile. In Go 1.20, PGO was a preview that had to be requested with `-pgo`.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268; doc/pgo.md:53-65; doc/go1.20.md:151-163

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`, and `DB.SetConnMaxIdleTime` releases idle connections later.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Parameter placeholders vary by DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees. The modules reference treats versions with a pre-release suffix as unstable, so `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; doc/modules/version-numbers.md:146-149; ref/mod.md:130-133

## go-15
Answer: The go.mod lexical rules allow the keywords `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a separate `toolchain` directive.
Sources: ref/mod.md:395-398; ref/mod.md:627-637

## go-16
Answer: It depends on the separator after that proxy in `GOPROXY`:
- **Comma:** the go command tries the next proxy only after a 404 (Not Found) or 410 (Gone) response. Any other error is terminal.
- **Pipe (`|`):** it moves to the next source after any error, including timeouts.

The default is `https://proxy.golang.org,direct`, so a 404 or 410 from the proxy makes it fall back to direct download from the repository.
Sources: ref/mod.md:4467-4482; doc/go1.15.md:102-111; ref/mod.md:3755-3760

## go-17
Answer: 5 MiB: 50% of the 10 MiB of work, since target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init` with the module path, for example `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz=Fuzz`, or in general `go test -fuzz={FuzzTestName}`. You can add `-fuzztime`, such as `-fuzztime 30s`, to stop after that time if no failure occurs. Otherwise fuzzing runs until it finds a failing input or you press Ctrl-C. A failing input is written to `testdata/fuzz/<FuzzTest>`, and that seed corpus is rerun by plain `go test`.
Sources: doc/tutorial/fuzz.md:304-343; doc/tutorial/fuzz.md:676-699; doc/security/fuzz/index.md:179-186

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails. The closest material is the GC guide's advice on using a memory limit when deploying into containers.
Sources: doc/faq.md:1370-1404; doc/gc-guide.html:extracted-lines:189-205; doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED. A search found no mention of Terraform, Ansible or infrastructure provisioning.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents have nothing on machine-learning training or running blockchain nodes.
Sources: ref/mod.md:3780-3825; doc/go1.25.md:449-457

## go-23
Answer: NOT DOCUMENTED. No document states the default value of GOGC. The GC guide uses GOGC=100 only as a worked example, and says GOGC can be set with the `GOGC` environment variable or `SetGCPercent`, or turned off with `GOGC=off`.
Sources: doc/gc-guide.html:extracted-lines:93-111; doc/install/source.html:extracted-lines:232-236

## go-24
Answer: NOT DOCUMENTED. No count of served modules is given. The documents only say that proxy.golang.org is a public, Google-run module mirror and the default first entry in `GOPROXY`.
Sources: doc/modules/managing-dependencies.md:548-568; ref/mod.md:3866-3885; ref/mod.md:3507-3513
