## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions, and the `if-else` form, though longer, is clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Shared values are passed around on channels, so only one goroutine has access to a value at any given time, and data races cannot occur by design. The approach can be taken too far: a reference count, for example, may be best done with a mutex around an integer variable. The FAQ notes that large concurrent programs are likely to use both channels and mutexes.
Sources: doc/effective_go.html:extracted-lines:1549-1559; doc/faq.md:1297-1312

## go-03
Answer: Go 1.21 added the `clear` built-in, one of three new built-ins alongside `min` and `max`. It deletes all elements from a map, and on a slice it zeroes all the elements. The new `reflect.Value.Clear` method corresponds to it.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before 1.22, every iteration used the same loop variable, so goroutine closures could all see the last value (for example `c, c, c`). The workaround was to pass the variable as an argument or write `v := v`. In Go 1.22, loop variables are created anew for each iteration. `vet` no longer reports this capture in files that require Go 1.22 or newer, whether through go.mod or a per-file build constraint. Go 1.21 had offered this change only as a preview.
Sources: doc/faq.md:1444-1518; doc/go1.22.md:133-143; doc/go1.21.md:115-118

## go-05
Answer: This comes from the Go 1.25 notes.
- **Linux:** the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option.
- **All OSes:** the runtime periodically updates `GOMAXPROCS` if the number of logical CPUs or the cgroup limit changes.
- **Ignored setting:** Kubernetes' "CPU requests" option is not considered.
- **Turning it off:** both behaviours are disabled automatically if `GOMAXPROCS` is set manually, either through the environment variable or `runtime.GOMAXPROCS`. They can also be disabled with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on Linux, macOS and Windows on 64-bit x86 only (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`. Since Go 1.13, digits can be grouped with underscores, as in `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 had only preview support, enabled with `GOEXPERIMENT=aliastypeparams`. In 1.24 the feature can be disabled with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25. Starting with Go 1.28, declaring a generic alias requires language version go 1.24 or later.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41; doc/go1.28.md:108-119

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:139-143

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which enables automatic toolchain switching. Standard toolchains set this in `$GOROOT/go.env`; if that file is missing or sets no default, the go command assumes `local`. The `toolchain` directive suggests a minimum toolchain, which may be newer than the `go` line. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:205-214; doc/go1.21.md:167-176; ref/mod.md:627-637

## go-11
Answer: Yes, since Go 1.21, where `-pgo` defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if present. Before Go 1.21 the default was `-pgo=off`. You can pass another profile path with `-pgo=/path`, or disable PGO with `-pgo=off`.
Sources: doc/go1.21.md:180-187; doc/pgo.md:55-71

## go-12
Answer: Two idle connections by default. `DB.SetMaxIdleConns` changes this limit.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders vary by DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` signals an alpha or beta milestone and carries no stability guarantees. Versions with a pre-release suffix count as unstable and are not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:70-78; doc/modules/version-numbers.md:146-149; ref/mod.md:130-133

## go-15
Answer: The lexical section of the reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a separate `toolchain` directive for go.mod.
Sources: ref/mod.md:397-398; ref/mod.md:627-637

## go-16
Answer: For each `GOPROXY` entry, the go command asks for the latest version of every module path that could provide the package. If no modules are found, it tries the next entry in the list, and if no entries are left it reports an error. If modules are found but none contains the package, it reports an error. How it falls back depends on the separator:
- **Comma:** it falls back to later sources only after a 404 or 410 response.
- **Pipe (`|`):** it falls back after any error, including timeouts.
The default is `https://proxy.golang.org,direct`.
Sources: ref/mod.md:300-312; ref/mod.md:2895-2906; ref/mod.md:3755-3760

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of GC work (live heap plus GC roots). Yes, the root set counts, but only as of Go 1.18; before that GOGC counted only the live heap. The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init` with the module path, for example `go mod init example/hello`, which prints `go: creating new go.mod: module example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, for example `-fuzz=Fuzz` in the tutorial. By default it keeps running until a failing input is found or you cancel it (Ctrl^C). `-fuzztime`, for example `-fuzztime 10s`, limits how long fuzzing runs.
Sources: doc/security/fuzz/index.md:95-100; doc/security/fuzz/index.md:179-186; doc/tutorial/fuzz.md:304-319

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails; they only touch on server project layout and on deployment in general (for example, memory-limit advice for containers).
Sources: doc/modules/layout.md:253-259; doc/gc-guide.html:extracted-lines:189-205

## go-21
Answer: NOT DOCUMENTED. Terraform and Ansible do not appear in the documents; the FAQ only says Go is widely used in cloud infrastructure, such as Docker and Kubernetes.
Sources: doc/faq.md:200-215

## go-22
Answer: NOT DOCUMENTED. The documents do not cover machine-learning training or running blockchain nodes in Go.
Sources: doc/faq.md:2046-2057

## go-23
Answer: NOT DOCUMENTED. The GC guide says GOGC is set through the `GOGC` environment variable or `debug.SetGCPercent`, and `GOGC=off` turns the GC off. Its examples use values of 100, 50 and 200, but it never says which one is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/go1.9.md:291-296

## go-24
Answer: NOT DOCUMENTED. The documents say proxy.golang.org is a public, Google-run module mirror and the default first entry in `GOPROXY`, but they give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:550-572; ref/mod.md:3507-3516; ref/mod.md:3866-3885