Of the 24 questions, 19 are answered from the documents and 5 are marked NOT DOCUMENTED (go-20 to go-24).

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build very complex expressions; the if-else form is longer but clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass data between goroutines over channels rather than sharing memory.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:38, 46-50, 932-937

## go-04
Answer: No, not since Go 1.22. Before that, a "for" loop's variables were created once and updated on each iteration. In Go 1.22 each iteration creates new variables, which avoids accidental sharing. The FAQ describes the older workaround: pass the loop value to the closure as an argument.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: This describes Go 1.25. On Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower value. In Kubernetes this limit usually corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all operating systems, the runtime also updates GOMAXPROCS periodically if the CPU count or the cgroup limit changes. Both behaviours are turned off if GOMAXPROCS is set manually (environment variable or `runtime.GOMAXPROCS`). They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: The change came in Go 1.17. Benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-382

## go-07
Answer: The prefix is `0b` or `0B` (for example `0b1011`). Yes, digits can be grouped with underscores (for example `0b_1010_0110`, `1_000_000`). An underscore may appear between any two digits, or between the prefix and the first digit. Both features arrived in Go 1.13.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. For now the feature can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on toolchain switching. The `toolchain` line in go.mod, together with the `go` line, can direct the go command to use a newer toolchain. The form `<name>+auto` (for example `go1.21.3+auto`) sets the default toolchain the go command starts from before deciding whether to switch.
Sources: doc/toolchain.md:47-60

## go-11
Answer: Yes, since Go 1.21. PGO is enabled by default for binaries that have a `default.pgo` profile in the main package directory. PGO was a preview in Go 1.20.
Sources: doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the Postgres `pq` driver uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-25; doc/database/prepared-statements.md:9-12

## go-14
Answer: No. A pre-release version (for example `vx.x.x-beta.2`) signals an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-79, 146-149; doc/modules/release-workflow.md:99-101

## go-15
Answer: The two sections of the reference give different lists:
- The "Lexical elements" section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`.
- The grammar's Directive rule also includes `tool` and `ignore` directives.
Sources: ref/mod.md:396-397, 471-484

## go-16
Answer: GOPROXY holds a list of proxies, and the go command tries them in order until one gives a successful response or a terminal error. A proxy signals that it doesn't have a module with a 404 (Not Found) or 410 (Gone) response. The separator after each URL decides what happens next:
- **Comma:** the go command moves to the next URL only after a 404 or 410. Any other error is terminal.
- **Pipe (`|`):** it moves to the next source after any error, including timeouts.
Sources: ref/mod.md:4466-4482; ref/mod.md:3931-3935

## go-17
Answer: 5 MiB. The GC work is 8 MiB live heap + 1 MiB stacks + 1 MiB globals = 10 MiB, and GOGC 50 means 50% of that. (At GOGC 100 it would be 10 MiB, for an 18 MiB total heap.) Yes, the root set counts, but only as of Go 1.18. Before that, GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The default settings suit most cases. Optional flags include `-fuzztime`, `-fuzzminimizetime` and `-parallel` (defaults to `$GOMAXPROCS`). `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:181-199; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django or Ruby on Rails. The only web-framework material is a tutorial on writing a RESTful service with Go and Gin.
Sources: doc/tutorial/web-service-gin.md:6-16; doc/faq.md:1370-1404

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and infrastructure provisioning don't appear in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents contain nothing about training machine-learning models or running blockchain nodes.
Sources: doc/faq.md:2048-2057; doc/index.html:extracted-lines:273-277

## go-23
Answer: NOT DOCUMENTED. The GC guide explains the GOGC formula and gives examples at 50, 100 and 200, but never says which value is the default.
Sources: doc/gc-guide.html:extracted-lines:72-107, 527-565; doc/go1.10.md:80-96

## go-24
Answer: NOT DOCUMENTED. The documents say the go command uses the Go module mirror (proxy.golang.org) by default for public modules, but give no count of modules served.
Sources: ref/mod.md:3507-3516; doc/go1.13.md:23-30; ref/mod.md:4736-4739