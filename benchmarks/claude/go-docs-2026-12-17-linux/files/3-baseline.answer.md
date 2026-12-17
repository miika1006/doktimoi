Six questions aren't answered by the docs (go-20 to go-24, plus most of go-23). The other 18 are answered from the documents below.

## go-01
Answer: No. Go has no ternary `?:` operator. Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers had seen `?:` used too often to build very complex expressions, so they left it out. The longer if-else form is clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Structure the program so that only one goroutine at a time is responsible for a particular piece of data, and pass that data between goroutines over channels. Low-level tools such as mutexes are still useful for small jobs like reference counts or small-scale mutual exclusion.
Sources: doc/faq.md:1295-1312; doc/effective_go.html:2725-2726

## go-03
Answer: Go 1.21 added the built-in `clear`. On a map it deletes all elements. On a slice it does not remove elements; it sets every element to its zero value.
Sources: doc/go1.21.md:38-50, 935-936

## go-04
Answer: Not since Go 1.22. Each iteration of a "for" loop now creates new variables, so closures no longer share a single loop variable. Before 1.22, all iterations used the same variable, so goroutine closures could all print the last value (for example `c, c, c`). The old fixes were to pass the variable as an argument to the closure or to write `v := v` inside the loop. `go vet` could help catch the problem.
Sources: doc/go1.22.md:26-32; doc/faq.md:1444-1518

## go-05
Answer: Starting with Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower value. In Kubernetes this limit usually corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all operating systems the runtime also updates `GOMAXPROCS` periodically when the CPU count or cgroup limit changes. Both behaviours are turned off if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with `GODEBUG` `containermaxprocs=0` and `updatemaxprocs=0`. Earlier releases defaulted to the number of logical CPUs at startup.
Sources: doc/go1.25.md:96-121

## go-06
Answer: Go 1.17's register-based calling convention made programs about 5% faster in benchmarks and typically about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B` (for example `0b1011`); this was added in Go 1.13. Yes, digits can be grouped with underscores, as in `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-39, 54-57

## go-08
Answer: Go 1.24 (Go 1.23 had preview support). In 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in 1.25. The draft Go 1.28 notes add that the compiler mistakenly accepted these aliases at language version 1.23. From 1.28 on, they require language version `go 1.24` or later.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:39; doc/go1.28.md:10-13, 110-119

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or, equivalently, `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It excludes external memory such as mappings of the binary itself and memory managed in other languages.
Sources: doc/go1.19.md:149-161

## go-10
Answer: In standard Go toolchains, `$GOROOT/go.env` sets `GOTOOLCHAIN=auto`, which is shorthand for `local+auto`. Repackaged toolchains may change this value. If `go.env` is missing or sets no default, the go command assumes `GOTOOLCHAIN=local`. The `toolchain` directive in go.mod declares a suggested toolchain. If it is omitted, it is implied as `toolchain go<V>`, where V is the version from the `go` line. The `go` line itself declares the minimum required Go version.
Sources: doc/toolchain.md:127-146, 205-226

## go-11
Answer: Yes. `go build` uses `-pgo=auto` by default: it looks for a pprof CPU profile named `default.pgo` in the main package's directory and turns on PGO automatically if it finds one. `-pgo=off` disables PGO. You can also pass a profile path directly, for example `-pgo=/tmp/foo.pprof`.
Sources: doc/pgo.md:53-65

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in programs with a lot of parallelism.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the pq driver for Postgres needs `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25; doc/database/prepared-statements.md:9-12

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees. You create one by adding a hyphen and an identifier after major.minor.patch.
Sources: doc/modules/version-numbers.md:145-158

## go-15
Answer: The lexical section of the reference lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents the `toolchain`, `godebug`, `tool` and `ignore` directives. The go.mod reference likewise has sections for module, go, toolchain, godebug, require, tool, replace, exclude, retract and ignore.
Sources: ref/mod.md:397-398, 477-484, 627-672, 739-780; doc/modules/gomod-ref.md:68-718

## go-16
Answer: If the first proxy finds no module for any prefix of the package path, the go command tries the next entry in `GOPROXY`. If no entries are left, it reports an error. How it falls back depends on the separator. After a comma, it moves on only after a 404 (Not Found) or 410 (Gone) response. After a pipe (`|`), it moves on after any error, including timeouts. If a proxy has modules but none of them contains the package, the go command reports an error instead.
Sources: ref/mod.md:294-328, 2890-2903

## go-17
Answer: 5 MiB. The work base is live heap plus GC roots: 8 + 1 + 1 = 10 MiB, and 50% of that is 5 MiB. The formula is Target heap = Live heap + (Live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:430-455

## go-18
Answer: `go mod init`, in the tutorial run as `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:103-124

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz=Fuzz`. Useful flags:
- `-fuzztime`: how long or how many iterations to fuzz. Default is indefinitely; for example `-fuzztime 30s`.
- `-fuzzminimizetime`: time per minimization attempt. Default is 60 seconds; `0` turns minimization off.
- `-parallel`: number of fuzzing processes. Default is `$GOMAXPROCS`; `-cpu` has no effect when fuzzing.
Sources: doc/security/fuzz/index.md:179-199; doc/tutorial/fuzz.md:309, 695-699

## go-20
Answer: NOT DOCUMENTED. The documentation never mentions Django or Ruby on Rails.
Sources: searched the whole corpus for "Django" and "Rails" (no matches)

## go-21
Answer: NOT DOCUMENTED. The documentation never mentions Terraform or Ansible.
Sources: searched the whole corpus for "Terraform" and "Ansible" (no matches)

## go-22
Answer: NOT DOCUMENTED. The documentation never mentions machine learning or blockchain.
Sources: searched the whole corpus for "machine learning" and "blockchain" (no matches)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC and works through examples with values 50, 100 and 200, but never says which value is the default. It notes that GOGC can be set with the `GOGC` environment variable or `SetGCPercent`, and that `GOGC=off` turns off the GC.
Sources: doc/gc-guide.html:416-491; doc/go1.9.md:295-296; doc/go1.18.md:455; doc/go1.19.md:151-161; doc/go1.21.md:249, 1007

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the public module mirror run by Google and show example requests to it, but give no count of modules.
Sources: ref/mod.md:315-328, 3060-3124, 3511, 4504