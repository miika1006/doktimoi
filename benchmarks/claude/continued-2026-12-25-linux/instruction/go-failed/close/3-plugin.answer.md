## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build very hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." For example, structure the program so that only one goroutine at a time is responsible for a given piece of data, and use goroutines and channels to coordinate. Effective Go adds that this can be taken too far: reference counts may be best done with a mutex around an integer variable. As a high-level approach, though, using channels to control access makes clear, correct programs easier to write.
Sources: doc/faq.md:1297-1312; doc/effective_go.html:extracted-lines:1557-1559

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:36-50, doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before 1.22, a `for` loop's variables were created once and updated on each iteration, so closures (for example, ones run as goroutines) shared one variable. The workaround was to pass the variable as an argument or write `v := v`. In Go 1.22 and later, each iteration creates new variables. This applies when the file requires Go 1.22 or newer through its go.mod or a per-file build constraint, and `vet` no longer reports these captures in such files. Go 1.21 offered the change only as a preview (LoopvarExperiment).
Sources: doc/go1.22.md:26-32, doc/go1.22.md:133-143; doc/faq.md:1444-1518; doc/go1.21.md:115-119

## go-05
Answer: On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. On all OSes, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. In Kubernetes, the cgroup limit generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. Both behaviours are off if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS`). They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`. (Introduced in Go 1.25.)
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Go 1.18 extended it to arm64, ppc64 and ppc64le, and to amd64 on all operating systems. On 64-bit ARM and PowerPC, typical gains were 10% or more.
Sources: doc/go1.17.md:371-383; doc/go1.18.md:472-483

## go-07
Answer: The prefix `0b` or `0B` (e.g. `0b1011`), added in Go 1.13. Yes, digits can be grouped. Since Go 1.13, the digits of any number literal can be separated with underscores, e.g. `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, where a type alias may be parameterized like a defined type. In 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25. Go 1.23 had only preview support.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41

## go-09
Answer: Go 1.19 introduced it. The environment variable is `GOMEMLIMIT`, or you can call `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It works together with GOGC and is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which enables toolchain switching. Standard toolchains set this in `$GOROOT/go.env`; repackaged toolchains may change it. If that file is missing or sets no default, the go command assumes `local`. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the `go` line. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60, doc/toolchain.md:134-149, doc/toolchain.md:205-214; doc/go1.21.md:167-176; ref/mod.md:627-637

## go-11
Answer: Yes, since Go 1.21: the `-pgo` build flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if it is there. `-pgo=off` turns PGO off, and you can pass a profile path directly, e.g. `-pgo=/tmp/foo.pprof`. In Go 1.20, PGO was a preview that you had to request with `-pgo`.
Sources: doc/go1.21.md:180-186, doc/go1.21.md:260-268; doc/pgo.md:53-65; doc/go1.20.md:151-163

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`. Raising the limit can avoid frequent reconnects in programs with a lot of parallelism.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders vary by DBMS and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like an alpha or beta and carries no stability guarantees. Versions with a pre-release suffix count as unstable and are not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:70-83, doc/modules/version-numbers.md:146-149; ref/mod.md:130-133

## go-15
Answer: The lexical-elements section of the Modules Reference lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference, and the go.mod reference, also describe a `toolchain` directive, and the go.mod reference describes a `godebug` directive.
Sources: ref/mod.md:395-398, ref/mod.md:627-637; doc/modules/gomod-ref.md:219-227, doc/modules/gomod-ref.md:253-256

## go-16
Answer: It depends on the separator after that proxy's URL in `GOPROXY`:
- **Comma:** the go command tries the next proxy only after a 404 (Not Found) or 410 (Gone) response. Any other error is terminal.
- **Pipe (`|`):** it tries the next source after any error, including timeouts.

The default `https://proxy.golang.org,direct` falls back to a direct repository connection when the mirror doesn't have the module (404/410).
Sources: ref/mod.md:4467-4485, ref/mod.md:2895-2901; doc/go1.15.md:102-111; doc/modules/managing-dependencies.md:574-589

## go-17
Answer: 5 MiB. That is 50% of the 10 MiB of GC work (live heap plus GC roots), using Target heap = Live heap + (Live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18. Before that, GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init`, given the name of your module. In the tutorial: `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test` with the `-fuzz` flag set to the fuzz test name, e.g. `go test -fuzz=FuzzReverse` or `go test -fuzz={FuzzTestName}`. You can add `-fuzztime 10s` to limit how long fuzzing runs. By default, fuzzing runs until a failing input is found or you cancel it.
Sources: doc/tutorial/fuzz.md:304-319; doc/security/fuzz/index.md:179-186, doc/security/fuzz/index.md:95-100

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails. The closest material is a tutorial on writing a RESTful web service with Go and the Gin web framework.
Sources: doc/tutorial/web-service-gin.md:6-35; doc/faq.md:1370-1404 (checked)

## go-21
Answer: NOT DOCUMENTED. The search found no mention of Terraform, Ansible or infrastructure provisioning.
Sources: none

## go-22
Answer: NOT DOCUMENTED. Searches for machine learning and blockchain found nothing on training models or running blockchain nodes.
Sources: ref/mod.md:3780-3825, doc/faq.md:2048-2057 (checked, not relevant)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains that GOGC is set through the `GOGC` environment variable or `debug.SetGCPercent`, and that `GOGC=off` turns the GC off. It uses a value of 100 in its examples but never says which value is the default.
Sources: doc/gc-guide.html:extracted-lines:93-111

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as Google's public module mirror and the default first entry in `GOPROXY`, but they give no count of the modules it serves.
Sources: ref/mod.md:3866-3885, ref/mod.md:3507-3516; doc/modules/managing-dependencies.md:548-553
