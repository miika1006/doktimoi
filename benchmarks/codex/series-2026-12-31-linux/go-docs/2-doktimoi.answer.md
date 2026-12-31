## go-01
Answer: No. Go has no ternary operator (`?:`). Use `if cond { n = a } else { n = b }` instead.
Sources: doc/faq.md:1524-1540

## go-02
Answer: Do not communicate by sharing memory. Instead, share memory by communicating.
Sources: doc/faq.md:1306-1306

## go-03
Answer: Go 1.21 introduced `clear`, which deletes all elements from a map and sets every element of a slice to its zero value.
Sources: doc/go1.21.md:36-38, doc/go1.21.md:46-66

## go-04
Answer: Since Go 1.22, variables declared by a `for` loop are created separately for each iteration. Previously, closures shared the same loop variable.
Sources: doc/go1.22.md:26-47, doc/faq.md:1500-1518

## go-05
Answer: Starting in Go 1.25, on Linux the runtime defaults `GOMAXPROCS` to the lower of the available logical CPU count and the cgroup CPU bandwidth limit. It considers Kubernetes CPU limits and ignores CPU requests. It periodically updates the value unless `GOMAXPROCS` is manually set or automatic behavior is explicitly disabled.
Sources: doc/go1.25.md:104-118

## go-06
Answer: Go 1.17 benchmarks showed about a 5% performance improvement. The convention was initially enabled on 64-bit x86 Linux (`linux/amd64`), macOS (`darwin/amd64`) and Windows (`windows/amd64`).
Sources: doc/go1.17.md:371-382

## go-07
Answer: Use `0b` or `0B`. Underscores may group digits between any two digits or between the prefix and first digit, as in `0b_1010_0110`.
Sources: doc/go1.13.md:34-44, doc/go1.13.md:54-62

## go-08
Answer: Go 1.24.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. Set it with the `GOMEMLIMIT` environment variable.
Sources: doc/go1.19.md:150-152, doc/go1.19.md:157-160

## go-10
Answer: `GOTOOLCHAIN` defaults to `auto`. The `toolchain` directive suggests a preferred minimum toolchain when working in the main module. The `go` directive specifies the minimum required Go version.
Sources: doc/toolchain.md:12-40, doc/toolchain.md:47-60, ref/mod.md:620-650

## go-11
Answer: Since Go 1.21, the default is `-pgo=auto`. The `go` command automatically enables PGO when it finds `default.pgo` in the main package's directory. Before Go 1.21, the default was off.
Sources: doc/pgo.md:55-71, doc/go1.21.md:180-186

## go-12
Answer: Two idle connections by default. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by database management system and driver. For example, PostgreSQL's `pq` driver requires `$1` instead of `?`.
Sources: doc/database/querying.md:59-62

## go-14
Answer: No. A beta pre-release is considered unstable and carries no backward-compatibility guarantee, even with its corresponding final release.
Sources: ref/mod.md:130-133

## go-15
Answer: The lexical section lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference additionally documents `toolchain`, `godebug`, `tool` and `ignore`.
Sources: ref/mod.md:397-401, ref/mod.md:469-495, ref/mod.md:620-650, ref/mod.md:654-677, ref/mod.md:679-742

## go-16
Answer: If no modules are found, the `go` command tries the next `GOPROXY` entry and reports an error if none remain. If modules are found but none contain the package, it reports an error. Comma-separated proxies allow fallback only on HTTP 404 or 410, while pipe-separated proxies allow fallback on any error.
Sources: ref/mod.md:303-330, ref/mod.md:4467-4486

## go-17
Answer: 5 MiB of new memory. Since Go 1.18, GOGC includes the root set, so the calculation is `(8 + 1 + 1) × 50% = 5 MiB`. Earlier versions counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init example/hello`
Sources: doc/tutorial/getting-started.html:extracted-lines:54-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, replacing the placeholder with your fuzz test's name. Fuzzing runs indefinitely by default. Use `-fuzztime` to limit the duration or iteration count.
Sources: doc/security/fuzz/index.md:181-199

## go-20
Answer: NOT DOCUMENTED. The supplied documentation contains no references to Django, Ruby or Rails.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The supplied documentation contains no references to Terraform or Ansible.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documentation provides no instructions for training machine learning models or running blockchain nodes.
Sources: doc/faq.md:987-1007, doc/faq.md:2048-2057, doc/security/threat-model.md:1-5

## go-23
Answer: NOT DOCUMENTED. The GC guide uses GOGC values of 50, 100 and 200 as examples without explicitly identifying the default.
Sources: doc/gc-guide.html:extracted-lines:93-119, doc/gc-guide.html:extracted-lines:527-569

## go-24
Answer: NOT DOCUMENTED. The documentation identifies `proxy.golang.org` as Google's public module mirror but gives no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:550-553, ref/mod.md:3868-3917