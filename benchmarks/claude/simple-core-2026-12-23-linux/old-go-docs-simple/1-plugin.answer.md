## go-01
Answer: No. Go has no `?:` ternary operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left it out because they had seen it used too often to build hard-to-read expressions, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1520-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." For higher-level coordination, use goroutines and channels. For example, you can structure the program so that only one goroutine at a time is responsible for a particular piece of data.
Sources: doc/faq.md:1297-1306

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:36-50, doc/go1.21.md:923-937

## go-04
Answer: Not since Go 1.22. Each iteration of a "for" loop now creates new variables, so closures no longer share one variable. Before 1.22 the variables were created once and updated on each iteration, so closures shared them; the FAQ example prints `c, c, c` for that reason. The old workarounds were to pass the variable as an argument to the closure or run `go vet`. Go 1.21 only had this change as a preview (LoopvarExperiment). For files that require Go 1.22 or newer, `vet` no longer reports these references.
Sources: doc/go1.22.md:30-38, doc/go1.22.md:129-143, doc/go1.21.md:115-119, doc/faq.md:1460-1498

## go-05
Answer: This applies from Go 1.25. On Linux, if the cgroup CPU bandwidth limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to that lower limit. In Kubernetes this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all OSes the runtime also updates `GOMAXPROCS` periodically when the CPU count or cgroup limit changes. Both behaviours are turned off if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS`). They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: In Go 1.17, benchmarks showed performance improvements of about 5% and binaries about 2% smaller. It was enabled on Linux, macOS and Windows for 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:372-382

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (since Go 1.13). Yes, digits can be grouped with underscores, for example `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-58

## go-08
Answer: Since Go 1.24, where a type alias can be parameterized like a defined type. It can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25. Go 1.23 had only preview support, which did not work across package boundaries.
Sources: doc/go1.24.md:18-25, doc/go1.23.md:38-41

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It excludes external memory, such as mappings of the binary or memory managed by other languages.
Sources: doc/go1.19.md:147-158, doc/gc-guide.html:extracted-lines:139-143

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` directive suggests a minimum toolchain, and it may be newer than the strict minimum set by the `go` line. When the `go` command chooses a toolchain, the `toolchain` line takes precedence over the `go` line.
Sources: doc/toolchain.md:34-38, doc/toolchain.md:52-60, doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21: `-pgo` now defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if present. In Go 1.20 it was a preview and needed `-pgo=auto` set explicitly with a single main package.
Sources: doc/go1.21.md:178-189, doc/go1.21.md:258-268, doc/go1.20.md:151-161

## go-12
Answer: Two idle connections. You can change the limit with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in programs with a lot of parallelism.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders vary by DBMS and driver. For example, the pq driver for Postgres needs `$1` instead of `?`.
Sources: doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like alpha or beta and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:70-80

## go-15
Answer: The reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. Other pages also describe a `toolchain` line in go.mod.
Sources: ref/mod.md:395-401, doc/toolchain.md:13-16

## go-16
Answer: If no modules are found at that proxy, the go command tries the next entry in the `GOPROXY` list. If no entries are left, it reports an error. If modules are found but none contains the package, it reports an error without trying the next proxy. A 404 or 410 response means the module is not available there but may be found elsewhere.
Sources: ref/mod.md:296-312, ref/mod.md:2888-2893, ref/mod.md:3726-3729

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (heap plus roots). Yes, the root set counts, but only as of Go 1.18; before that, GOGC counted only the live heap. The formula is target = live heap + (live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-58

## go-19
Answer: Run `go test -fuzz=Fuzz` to fuzz with random inputs. Plain `go test`, or `go test -run=FuzzReverse`, runs the fuzz test against the seed inputs without fuzzing. After a failure you can re-run the failing input with `go test -run=FuzzReverse/<id>`.
Sources: doc/tutorial/fuzz.md:291-336

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django or Ruby on Rails; the server-project layout guidance covers only the parts of a project written in Go.
Sources: doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED. Neither Terraform nor Ansible appears anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. No document covers machine learning training or blockchain nodes; the word "blockchain" appears nowhere in them.
Sources: doc/index.html:extracted-lines:273-277

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC with example values of 50, 100 and 200 and how to set it (`GOGC` environment variable, `SetGCPercent`, `off`), but never says which value is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say only that proxy.golang.org is the default mirror for public modules (default `GOPROXY` is `https://proxy.golang.org,direct`), and give no count of modules.
Sources: ref/mod.md:3507-3513, ref/mod.md:3866-3877