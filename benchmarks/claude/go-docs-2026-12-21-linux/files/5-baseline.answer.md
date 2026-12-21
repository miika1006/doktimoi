I found answers to 19 of the 24 questions. The other 5 (go-20 to go-24) aren't covered in the docs.

## go-01
Answer: No. Go has no `?:` ternary operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left it out because it was often used to write very hard-to-read expressions, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." In practice, use goroutines and channels, and structure the program so that only one goroutine at a time is responsible for a given piece of data.
Sources: doc/faq.md:1298-1310; doc/effective_go.html:2725

## go-03
Answer: Go 1.21 added the built-in `clear`. On a map it deletes all elements. On a slice it does not remove anything: it sets every element to its zero value.
Sources: doc/go1.21.md:38-50, 935-936

## go-04
Answer: Not since Go 1.22. Each loop iteration now creates new variables, so closures no longer share one variable. Before 1.22 they did share it (a loop could print `c, c, c`). The old workarounds were to pass the value as an argument to the closure or to write `v := v` inside the loop.
Sources: doc/go1.22.md:28-32; doc/faq.md:1444-1518

## go-05
Answer: This changed in Go 1.25. On Linux, if the cgroup's CPU bandwidth limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to that limit. In Kubernetes this generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all OSes, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. Both behaviours turn off if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with `GODEBUG` `containermaxprocs=0` and `updatemaxprocs=0`. Before 1.25, the default was the number of logical CPUs at startup.
Sources: doc/go1.25.md:96-121

## go-06
Answer: Go 1.17 introduced it. It made programs about 5% faster and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: Use the prefix `0b` or `0B` (e.g. `0b1011`). Yes, digits can be grouped with underscores, such as `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit. This arrived in Go 1.13.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 only had preview support. In 1.24 you could still turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in 1.25. The draft Go 1.28 notes add that, from 1.28, declaring a generic type alias requires language version go 1.24 or later. Earlier compilers wrongly accepted go 1.23.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:39; doc/go1.28.md:10-13, 110-119

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, and it still applies when `GOGC=off`.
Sources: doc/go1.19.md:149-162; doc/gc-guide.html:643

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which is shorthand for `local+auto` and enables automatic toolchain switching. In standard toolchains it is set in `$GOROOT/go.env`. The `toolchain` directive declares a suggested toolchain, which the go command may use if the default toolchain is older. If there is no `toolchain` line, it is taken as `toolchain goV`, where V comes from the `go` line. Note that the `go` line is what sets the minimum *required* Go version.
Sources: doc/toolchain.md:30-38, 52-56, 127-146, 208-222

## go-11
Answer: Yes. `go build` defaults to `-pgo=auto`: it finds a pprof CPU profile named `default.pgo` in the main package's directory and enables PGO. You can turn it off with `-pgo=off`, or point to a different profile with `-pgo=/path/to/profile`. That path applies to all main packages.
Sources: doc/pgo.md:53-67

## go-12
Answer: Two. You can change the limit with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in programs that do a lot of work in parallel.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders depend on the database and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees, even when its major version is v1 or higher.
Sources: doc/modules/version-numbers.md:74-78, 145-158, 206-208

## go-15
Answer: The lexical section lists the keywords `module`, `go`, `require`, `replace`, `exclude` and `retract`. However, the same reference also documents `toolchain`, `godebug`, `tool` and `ignore` directives. The grammar's Directive rule includes `tool` and `ignore` too, but not `toolchain` or `godebug`.
Sources: ref/mod.md:397-398, 477-484, 497-882 (directive headings)

## go-16
Answer: For each entry in `GOPROXY`, the go command asks for the latest version of every module path that could provide the package. If that proxy finds no modules at all, the go command moves on to the next entry in `GOPROXY`. If no entries are left, it reports an error. If modules are found but none of them contains the package, it reports an error straight away.
Sources: ref/mod.md:294-311

## go-17
Answer: 5 MiB. The target heap is live heap + (live heap + GC roots) × GOGC/100, so (8 + 1 + 1) × 0.5 = 5 MiB of new memory. Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, only the live heap was counted.
Sources: doc/gc-guide.html:433-454

## go-18
Answer: `go mod init`, given the module path. The tutorial uses `go mod init example/hello`, which prints `go: creating new go.mod: module example/hello`.
Sources: doc/tutorial/getting-started.html:103-127

## go-19
Answer: Run `go test -fuzz={FuzzTestName}` (e.g. `go test -fuzz=Fuzz`). Useful options:
- `-fuzztime`: how long or how many iterations to run; runs indefinitely by default.
- `-fuzzminimizetime`: limit for each minimization attempt; 60 seconds by default, and `0` turns minimization off.
- `-parallel`: how many fuzzing processes run at once; defaults to `$GOMAXPROCS`.

Setting `-cpu` has no effect while fuzzing.
Sources: doc/security/fuzz/index.md:179-199; doc/tutorial/fuzz.md:309, 695-699

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails. The FAQ only says that tools such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:205 (corpus-wide search)

## go-21
Answer: NOT DOCUMENTED. The documents never mention Terraform or Ansible.
Sources: none (corpus-wide search found no matches)

## go-22
Answer: NOT DOCUMENTED. The documents never mention machine-learning training or blockchain nodes.
Sources: none (corpus-wide search found no matches)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, how to set it (the `GOGC` environment variable or `SetGCPercent`), and `GOGC=off`, and its examples use 100. It never says what the default value is.
Sources: doc/gc-guide.html:416-491; doc/go1.19.md:159-162

## go-24
Answer: NOT DOCUMENTED. The documents describe how proxies and `GOPROXY` work and mention proxy.golang.org, but give no count of the modules it serves.
Sources: ref/mod.md:294-311; doc/go1.13.md; doc/modules/managing-dependencies.md