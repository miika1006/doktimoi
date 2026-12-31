## go-01
Answer: No. Go has no ternary (`?:`) operator. Write an `if expr { n = trueVal } else { n = falseVal }` statement instead. The designers left `?:` out because they had seen it used too often to build very hard-to-read expressions, and they consider the longer `if-else` form clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." Pass shared values over channels so that only one goroutine is responsible for, or has access to, a piece of data at a time. Effective Go adds that this can be taken too far: a mutex around an integer, for a reference count for example, may be better.
Sources: doc/faq.md:1297-1312; doc/effective_go.html:extracted-lines:1549-1559

## go-03
Answer: Go 1.21 added the built-in `clear`. On a map it deletes all elements; on a slice it sets all elements to zero rather than removing them. Go 1.21 also added the matching `reflect.Value.Clear`.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Each loop iteration now creates new variables, so closures no longer share one variable. Before 1.22, the variables were created once and updated each iteration, so closures shared them. The old fixes were to pass the value as an argument to the closure or to write `v := v`. For files that require Go 1.22 or newer, `vet` no longer reports these captures. Go 1.21 offered this change only as a preview (the LoopvarExperiment).
Sources: doc/go1.22.md:26-32; doc/go1.22.md:133-143; doc/faq.md:1444-1518; doc/go1.21.md:115-119

## go-05
Answer: This is the Go 1.25 behaviour.
- **Linux:** the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit generally corresponds to the "CPU limit" option.
- **Ignored setting:** the runtime does not consider the Kubernetes "CPU requests" option.
- **All OSes:** the runtime periodically updates `GOMAXPROCS` if the CPU count or the cgroup limit changes.
- **Exceptions:** both behaviours are turned off when `GOMAXPROCS` is set manually, through the environment variable or `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled only on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Go 1.18 extended it to arm64, ppc64 and ppc64le, and to amd64 on all operating systems. On 64-bit ARM and PowerPC, benchmarks showed typical gains of 10% or more.
Sources: doc/go1.17.md:371-381; doc/go1.18.md:472-483

## go-07
Answer: Use the prefix `0b` or `0B`, as in `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-63

## go-08
Answer: Since Go 1.24, where a type alias may be parameterized like a defined type. In 1.24 the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25. Go 1.23 had only preview support, and generic aliases could not be used across package boundaries.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41

## go-09
Answer: Go 1.19 introduced it. The `GOMEMLIMIT` environment variable sets it; `runtime/debug.SetMemoryLimit` is the equivalent function. The limit works alongside `GOGC` and is still respected when `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:139-139

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which is shorthand for `local+auto` and turns on toolchain switching. Standard toolchains set this in `$GOROOT/go.env`. If that file is missing or sets no default, the go command assumes `local`. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the `go` line. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:205-214; doc/go1.21.md:167-176; ref/mod.md:627-637

## go-11
Answer: Yes, since Go 1.21: the `-pgo` flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if present. `-pgo=off` turns PGO off, and `-pgo=<path>` gives a profile file directly. In Go 1.20, PGO was a preview that you had to request with `-pgo`.
Sources: doc/go1.21.md:180-187; doc/go1.21.md:260-268; doc/go1.20.md:151-163; doc/pgo.md:53-65

## go-12
Answer: Two idle connections by default. `DB.SetMaxIdleConns` changes this limit.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by database system and driver. For example, the pq driver for Postgres needs `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix are unstable and not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; doc/modules/version-numbers.md:146-149; ref/mod.md:130-133

## go-15
Answer: The lexical section of the reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. Other parts of the documentation also describe a `toolchain` directive for go.mod.
Sources: ref/mod.md:397-398; ref/mod.md:627-637

## go-16
Answer: It depends on the separator after the proxy URL in `GOPROXY`:
- **Comma:** the go command tries the next proxy only after a 404 (Not Found) or 410 (Gone) response. Any other error stops the search.
- **Pipe (`|`):** it moves to the next source after any error, including timeouts.

The default is `https://proxy.golang.org,direct`.
Sources: ref/mod.md:4467-4482; doc/modules/managing-dependencies.md:574-589; doc/go1.15.md:102-111

## go-17
Answer: 5 MiB. Stacks and globals are GC roots, so the work is 8 + 1 + 1 = 10 MiB, and 50% of that is 5 MiB. Yes, the root set counts, but only as of Go 1.18; before that GOGC counted only the live heap. The formula is: Target heap = Live heap + (Live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init`, given the module path, for example `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz=Fuzz`. `-fuzztime` limits how long fuzzing runs, for example `-fuzztime 10s`. Without `-fuzz`, `go test` runs only the seed inputs; use `go test -run=FuzzReverse` to run just that test. A failing input is saved under `testdata/fuzz/<FuzzTestName>` and runs on the next `go test` even without `-fuzz`.
Sources: doc/tutorial/fuzz.md:300-319; doc/tutorial/fuzz.md:338-343

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails; the closest material is general server project layout guidance.
Sources: doc/faq.md:1370-1404; doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED. No document mentions Terraform, Ansible or infrastructure provisioning.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents contain nothing about training machine learning models or running blockchain nodes.
Sources: ref/mod.md:3780-3825; doc/tutorial/workspaces.md:269-279

## go-23
Answer: NOT DOCUMENTED. The GC guide uses GOGC values of 50, 100 and 200 in examples but never states the default.
Sources: doc/gc-guide.html:extracted-lines:93-107; doc/gc-guide.html:extracted-lines:157-157

## go-24
Answer: NOT DOCUMENTED. The documents say Go tools download modules by default from proxy.golang.org, a public Google-run module mirror, but give no number of modules served.
Sources: doc/modules/managing-dependencies.md:548-558; ref/mod.md:3077-3110
