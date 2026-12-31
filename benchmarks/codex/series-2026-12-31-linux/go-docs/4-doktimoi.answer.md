## go-01
Answer: No. Go has no ternary operator (`?:`). Use `if cond { n = a } else { n = b }` instead.
Sources: doc/faq.md:1524-1540

## go-02
Answer: Share memory by communicating. Pass values through channels so that only one goroutine accesses a value at a time. Mutexes may still be appropriate for simple operations such as reference counting.
Sources: doc/faq.md:1283-1312, doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 introduced `clear`, which deletes all elements from a map and sets every element of a slice to its zero value.
Sources: doc/go1.21.md:36-38, doc/go1.21.md:46-66

## go-04
Answer: Since Go 1.22, loop variables declared by the loop are created separately for each iteration. Earlier versions shared the variable, requiring an explicit copy or passing its value as a closure argument.
Sources: doc/faq.md:1444-1454, doc/faq.md:1481-1518

## go-05
Answer: Starting in Go 1.25, Linux defaults `GOMAXPROCS` to the lower of the available logical CPU count and the cgroup CPU bandwidth limit. Kubernetes CPU limits are considered, but CPU requests are ignored. The runtime periodically updates the value unless manually configured or disabled through `GODEBUG`.
Sources: doc/go1.25.md:104-118

## go-06
Answer: Go 1.17 benchmarks showed about a 5% performance improvement. The convention was initially enabled on 64-bit x86 Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-382

## go-07
Answer: Use `0b` or `0B`. Underscores may group digits and may appear between digits or immediately after the prefix, as in `0b_1010_0110`.
Sources: doc/go1.13.md:34-44, doc/go1.13.md:54-63

## go-08
Answer: Go 1.24 fully supports generic type aliases. In that release, support could still be disabled with `GOEXPERIMENT=noaliastypeparams`.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. Set it with the `GOMEMLIMIT` environment variable.
Sources: doc/go1.19.md:149-166

## go-10
Answer: `GOTOOLCHAIN` defaults to `auto`. The `toolchain` directive suggests a preferred minimum toolchain when the module is the main module and the default toolchain is older. The `go` directive sets the required minimum Go version.
Sources: doc/toolchain.md:22-46, doc/toolchain.md:47-60, ref/mod.md:629-650

## go-11
Answer: Yes, since Go 1.21. The default `-pgo=auto` enables PGO when the go command finds `default.pgo` in the binary’s main package directory. Earlier versions defaulted to `-pgo=off`.
Sources: doc/pgo.md:55-71, doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by database and driver. For example, the PostgreSQL `pq` driver uses `$1` instead of `?`.
Sources: doc/database/querying.md:49-64, doc/database/prepared-statements.md:5-12

## go-14
Answer: No. Versions with a pre-release suffix, including beta versions, are unstable and have no backward-compatibility guarantee.
Sources: ref/mod.md:130-133

## go-15
Answer: The lexical reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents `toolchain`, `godebug`, `tool` and `ignore` as valid directives.
Sources: ref/mod.md:397-398, ref/mod.md:455-495, ref/mod.md:629-650, ref/mod.md:654-677, ref/mod.md:727-732, ref/mod.md:745-770

## go-16
Answer: If no modules are found, the go command tries the next `GOPROXY` entry and reports an error if none remain. With comma-separated proxies, fallback occurs on HTTP 404 or 410. If modules are found but none contain the requested package, it reports an error.
Sources: ref/mod.md:303-326, ref/mod.md:3713-3740

## go-17
Answer: 5 MiB of new memory, calculated as `(8 + 1 + 1) × 50%`. Yes, the root set counts starting with Go 1.18. Earlier versions counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init example/hello`
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, supplying a regular expression matching exactly one fuzz test. Other package tests run first by default. Plain `go test` runs only the seed corpus for fuzz tests.
Sources: doc/security/fuzz/index.md:72-92, doc/security/fuzz/index.md:181-186

## go-20
Answer: NOT DOCUMENTED. The supplied documentation contains no instructions for deploying a Go service with Django or Ruby on Rails.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The supplied documentation contains no provisioning instructions for Terraform or Ansible.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documentation provides general Go learning resources but no instructions for training machine learning models or running blockchain nodes.
Sources: doc/index.html:extracted-lines:269-273, doc/tutorial/workspaces.md:269-279, doc/go1.18.md:1177-1189

## go-23
Answer: NOT DOCUMENTED. The GC guide uses GOGC values of 50, 100 and 200 as examples without explicitly identifying the default.
Sources: doc/gc-guide.html:extracted-lines:93-119, doc/go1.19.md:149-166, doc/go1.18.md:448-455

## go-24
Answer: NOT DOCUMENTED. The documentation identifies `proxy.golang.org` as the default public Google-run module mirror but gives no count of modules served.
Sources: doc/modules/managing-dependencies.md:550-553, ref/mod.md:3868-3877