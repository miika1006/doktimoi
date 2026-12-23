## go-01
Answer: No. Go has no `?:` ternary operator. Write an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build very hard-to-read expressions, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1520-1540

## go-02
Answer: Follow the Go proverb "Do not communicate by sharing memory. Instead, share memory by communicating." Use goroutines and channels, and structure the program so that only one goroutine at a time is responsible for a given piece of data.
Sources: doc/faq.md:1297-1306

## go-03
Answer: Go 1.21. It added the built-in `clear`, which deletes all elements from a map and zeroes all elements of a slice. The same release added the matching method `reflect.Value.Clear`.
Sources: doc/go1.21.md:36-50, doc/go1.21.md:923-937

## go-04
Answer: No, not since Go 1.22. Before that, a "for" loop's variables were created once and updated on each iteration, so closures shared them. From Go 1.22 each iteration creates new variables, which removes the accidental sharing. Go 1.21 only had this as a preview (LoopvarExperiment). With the old behaviour, the fix was to pass the value as an argument to the closure or to write `v := v` inside the loop.
Sources: doc/go1.22.md:30-38, doc/go1.22.md:141-143, doc/faq.md:1481-1518, doc/go1.21.md:115-119

## go-05
Answer: Since Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. On all OSes the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. In Kubernetes the cgroup limit generally corresponds to the "CPU limit" option; the "CPU requests" option is ignored. Both behaviours turn off if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`). You can also turn them off explicitly with `GODEBUG` `containermaxprocs=0` and `updatemaxprocs=0`. Earlier versions defaulted to the number of logical CPUs at startup.
Sources: doc/go1.25.md:95-121

## go-06
Answer: Benchmarks showed about 5% better performance and about 2% smaller binaries. In Go 1.17 it was enabled on Linux, macOS and Windows for 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: The prefix `0b` or `0B` (for example `0b1011`), added in Go 1.13. Yes, digits can be grouped with underscores, as in `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits or between the prefix and the first digit. In `text/scanner`, underscores are only accepted when the `AllowDigitSeparators` mode is on, which it is not by default.
Sources: doc/go1.13.md:33-57, doc/go1.13.md:869-879

## go-08
Answer: Since Go 1.24. Go 1.23 only had a preview behind `GOEXPERIMENT=aliastypeparams`, and it did not work across package boundaries. In 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25. Because of an oversight, the compiler had been checking for language version 1.23. Starting with Go 1.28, declaring a generic type alias requires `go 1.24` or later in go.mod.
Sources: doc/go1.24.md:18-25, doc/go1.23.md:38-41, doc/go1.28.md:110-120

## go-09
Answer: Go 1.19. The `GOMEMLIMIT` environment variable sets it; `runtime/debug.SetMemoryLimit` does the same in code. The limit covers the Go heap and all other memory the runtime manages. It applies even when `GOGC=off`.
Sources: doc/go1.19.md:147-167, doc/gc-guide.html:extracted-lines:139-143

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on toolchain switching. Standard toolchains set this in `$GOROOT/go.env`; repackaged toolchains may change it, and if that file is missing or sets nothing, the go command assumes `local`. The `toolchain` directive in go.mod suggests a minimum toolchain. It cannot be lower than the `go` version, and it only takes effect in the main module when the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:52-60, doc/toolchain.md:205-214, ref/mod.md:627-637, doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21: the `-pgo` flag defaults to `-pgo=auto`. In that mode the go command uses a file named `default.pgo` in the main package's directory, if one exists. In Go 1.20 you had to ask for `-pgo=auto`, and it required a single main package.
Sources: doc/go1.21.md:178-187, doc/go1.20.md:151-161

## go-12
Answer: Two idle connections at any given moment. You can change the limit with `DB.SetMaxIdleConns`; raising it can avoid frequent reconnects in programs with a lot of parallelism.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders in prepared statements depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62, doc/database/querying.md:164-167

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:70-80

## go-15
Answer: The lexical-elements section of the reference lists the keywords `module`, `go`, `require`, `replace`, `exclude` and `retract`. The grammar in the same document also includes `tool` and `ignore` directives. The document separately describes `toolchain` and `godebug` directives.
Sources: ref/mod.md:395-401, ref/mod.md:469-488, ref/mod.md:627-637, ref/mod.md:1379-1384

## go-16
Answer: `GOPROXY` is a list of proxy URLs, and the separator after each one controls fallback. After a comma, the go command moves to the next source only on a 404 (Not Found) or 410 (Gone) response; any other error stops it. After a pipe (`|`), it moves on after any error, including timeouts. The default `https://proxy.golang.org,direct` falls back to a direct connection to the repository when the proxy returns 404 or 410.
Sources: ref/mod.md:2895-2901, ref/mod.md:4476-4485, ref/mod.md:3755-3760, doc/modules/managing-dependencies.md:574-589

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of GC work (live heap plus GC roots). The formula is target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18; before that only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init`, given the module path, for example `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:48-58

## go-19
Answer: Run `go test -fuzz=Fuzz`. Plain `go test`, or `go test -run=FuzzReverse`, runs the fuzz test only on its seed inputs without fuzzing. When fuzzing finds a failure, the input is saved under `testdata/fuzz/...` and can be re-run with `go test -run=FuzzReverse/<id>`. More flags are listed in the fuzzing documentation.
Sources: doc/tutorial/fuzz.md:291-336, doc/tutorial/fuzz.md:719-727

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails. The module-layout guide only says server projects vary widely (protocols, deployments, containerization) and focuses on the Go code.
Sources: doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED. The documents never mention Terraform, Ansible or provisioning infrastructure.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents do not cover training machine learning models or running blockchain nodes in Go.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide never states a default. It explains that GOGC is set with the `GOGC` environment variable or `SetGCPercent`, that `GOGC=off` turns the collector off, and it uses GOGC values of 100, 50 and 200 in examples.
Sources: doc/gc-guide.html:extracted-lines:93-111

## go-24
Answer: NOT DOCUMENTED. The module reference says the default `GOPROXY` is `https://proxy.golang.org,direct` and describes the proxy protocol, but gives no count of modules served.
Sources: ref/mod.md:3130-3150, ref/mod.md:3755-3760