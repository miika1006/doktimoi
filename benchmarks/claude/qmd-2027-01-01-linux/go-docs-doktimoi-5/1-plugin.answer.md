## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if`/`else` form is longer but clearer, and the language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." For example, you can structure a program so that only one goroutine at a time is responsible for a given piece of data, using goroutines and channels.
Sources: doc/faq.md:1297-1306; doc/effective_go.html:extracted-lines:1557

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. The same release also added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Starting with Go 1.22, each loop iteration gets a new variable, so closures no longer share one. Before 1.22, every iteration reused the same variable, so closures (for example, in goroutines) could all see its last value. The workaround then was to pass the variable to the closure as an argument or to redeclare it with `v := v`. `vet` no longer reports this for files that require Go 1.22 or later.
Sources: doc/faq.md:1446-1518; doc/go1.22.md:133-143

## go-05
Answer: This describes Go 1.25. On Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit usually corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all operating systems, the runtime also updates `GOMAXPROCS` periodically when the CPU count or cgroup limit changes. Both behaviours turn off if you set `GOMAXPROCS` yourself, through the environment variable or `runtime.GOMAXPROCS`. You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: This came in Go 1.17. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B` (for example, `0b1011`). Yes, digits can be grouped with underscores (for example, `0b_1010_0110`, `1_000_000`). An underscore may go between any two digits, or between the prefix and the first digit. Both features arrived in Go 1.13.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 had only a preview behind `GOEXPERIMENT=aliastypeparams`. In Go 1.24 you could still turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41

## go-09
Answer: Go 1.19 added the soft memory limit. Set it with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`.
Sources: doc/go1.19.md:147-158; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on toolchain switching. Standard toolchains set this in `$GOROOT/go.env`. If that file is missing or sets nothing, the go command assumes `local`. The `toolchain` directive in go.mod sets a suggested minimum toolchain, which may be newer than the strict minimum in the `go` line. It only takes effect when the module is the main module and the default toolchain is older than the one suggested.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:205-214; doc/go1.21.md:167-176; ref/mod.md:627-634

## go-11
Answer: Yes, as of Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, so PGO is on for any binary that has a `default.pgo` profile. The go command looks for a file named `default.pgo` in the main package's directory. (In Go 1.20, PGO was a preview and `-pgo=auto` had to be given explicitly.)
Sources: doc/go1.21.md:178-186; doc/go1.21.md:260-268; doc/go1.20.md:151-161

## go-12
Answer: Two. By default, an `sql.DB` keeps two idle connections at any given moment. `DB.SetMaxIdleConns` changes that limit.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees. Versions with a pre-release suffix are unstable and have no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:70-79; ref/mod.md:130-133

## go-15
Answer: The "Lexical elements" section lists these keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents `toolchain`, `godebug`, `tool` (since Go 1.24) and `ignore` directives, which that list leaves out.
Sources: ref/mod.md:397-398; ref/mod.md:627-634; ref/mod.md:652-659; ref/mod.md:725-729; ref/mod.md:754-758

## go-16
Answer: If the first proxy finds no module for the package, the go command tries the next entry in the `GOPROXY` list, and reports an error once no entries are left. What counts as falling back depends on the separator. After a comma, the go command moves on only after a 404 (Not Found) or 410 (Gone) response, and any other error is terminal. After a pipe, it moves on after any error, including timeouts. The default, `https://proxy.golang.org,direct`, falls back to a direct connection.
Sources: ref/mod.md:303-311; ref/mod.md:4467-4481; ref/mod.md:3755-3760

## go-17
Answer: 5 MiB. The root set counts: the work is 8 + 1 + 1 = 10 MiB, and 50% of that is 5 MiB. The formula is new memory = (live heap + GC roots) × GOGC / 100. GOGC has included the root set only since Go 1.18. Before that, it counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init`, followed by the module name. The tutorial runs `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}` (the tutorial uses `go test -fuzz=Fuzz`). By default it runs until it finds a failing input or you cancel it, for example with Ctrl-C. Other options include `-fuzztime` and `-fuzzminimizetime`.
Sources: doc/security/fuzz/index.md:179-186; doc/security/fuzz/index.md:95-100; doc/tutorial/fuzz.md:308-310; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The words Django, Ruby and Rails appear nowhere in the docs. The module layout guide only says that server projects vary widely in structure, including deployments and containerization.
Sources: doc/modules/layout.md:253-259 (index search for "django", "ruby" and "rails": no matches)

## go-21
Answer: NOT DOCUMENTED. The words Terraform, Ansible and provision appear nowhere in the docs. The FAQ only mentions Docker and Kubernetes as cloud infrastructure projects written in Go.
Sources: doc/faq.md:202-219 (index search for "terraform", "ansible" and "provision": no matches)

## go-22
Answer: NOT DOCUMENTED. The word "blockchain" appears nowhere in the docs, and the search found nothing about training machine learning models.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide gives the GOGC formula and worked examples at values 50, 100 and 200, and mentions a peak "for a GOGC of 100", but never says what the default is.
Sources: doc/gc-guide.html:extracted-lines:93-103; doc/gc-guide.html:extracted-lines:157

## go-24
Answer: NOT DOCUMENTED. The docs say `GOPROXY` defaults to the Google-run mirror `proxy.golang.org` followed by `direct`, but give no count of modules it serves.
Sources: doc/modules/managing-dependencies.md:548-568; ref/mod.md:3507-3513