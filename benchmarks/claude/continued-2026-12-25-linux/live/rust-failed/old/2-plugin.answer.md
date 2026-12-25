## rr-01
Answer: No. In `rustc`, `-C opt-level=0` is the default and turns off LLVM optimizations for the whole crate. `#[optimize(speed)]` (and `optimize(size)`) does not turn them back on for the function it is on. `rustc` still applies its own optimizations to that function, except inlining. In every form the attribute is only a hint, and the compiler may ignore it.
Sources: attributes/codegen.md:271-297; attributes/codegen.md:356-361

## rr-02
Answer: Write `extern "efiapi"`; it is the ABI used for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: `Send` is an auto trait. A closure implements an auto trait if the types of all its captures do. If it captures a `T` by shared reference and a `U` by value, it is `Send` only if both `&T` and `U` are `Send`. Since `&T` is `Send` only when `T: Sync`, this means the value held by shared reference must be `Sync` and the value held by value must be `Send`. More generally: everything captured by non-unique immutable reference must be `Sync`, and everything captured by unique immutable or mutable reference, copy or move must be `Send`.
Sources: special-types-and-traits.md:156-185; types/closure.md:733-735

## rr-04
Answer: NOT DOCUMENTED. The documents mention `std::thread::spawn` only in connection with panic recovery, and say nothing about thread stack size or how to change it.
Sources: panic.md:115-118; inline-assembly.md:1441-1446

## rr-05
Answer: No. The parent of `self` in a path may be a module, an enum or a trait, so `type Ty = m::E::self;` works for an enum. With a struct, `type Ty = S::self;` is an error (E0223: structs cannot be parents of `self`). In `use` brace syntax as well, the path before `self` must resolve to a module, an enum or a trait.
Sources: paths.md:244-262; items/use-declarations.md:221-222

## rr-06
Answer: The follow-set rules apply to every possible number of repetitions, counting separators. Because the repetition can match zero times (`*` or `?`), whatever comes after it must be able to follow whatever comes before it. Whatever comes after must also be able to follow the contents of the repetition, and the contents must be able to follow what comes before. If there is a separator, it must be able to follow the contents. With `*` or `+`, the contents must be able to follow themselves.
Sources: macros-by-example.md:716-724

## rr-07
Answer: Not necessarily as one token. Inside a procedural macro's token model, negation such as `-1` can be part of an integer or float literal. But when a proc macro emits a negative literal, it is converted into two tokens: the `-` and the literal. These may be wrapped in a group with implicit delimiters (`Delimiter::None`) when that is needed to keep parsing priority. In `macro_rules`, `-` is never part of a literal token.
Sources: procedural-macros.md:338-375

## rr-08
Answer: A `loop` with `break` expressions diverges only if all of its `break` operands diverge, for example `break loop {}` or `break panic!()`. In that case it can have type `!`. If any `break` operand does not diverge, the loop does not diverge, and its type is the least upper bound of the break operands. For example, with `break 123i32` the type is `i32`, and returning it as `!` is an error. A `loop` with no `break` at all diverges and has type `!`.
Sources: expressions/loop-expr.md:417-447; expressions/loop-expr.md:33-49; expressions/loop-expr.md:401-416

## rr-09
Answer: No. A `use` path can import enum variants, but it cannot import associated items, and associated constants are associated items. The same restriction covers generic parameters, local variables, paths with `Self` and tool attributes. A type-relative import such as `use m::E::C;` fails with an unresolved import error (E0432).
Sources: items/use-declarations.md:91-104; names/name-resolution.md:98-113

## rr-10
Answer: NOT DOCUMENTED. The documents only say that Rust releases a new version every six weeks and that older versions of the Reference are available. They say nothing about declaring a minimum supported Rust version for a crate.
Sources: introduction.md:10-16

## rr-11
Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions, `c"hello"` is lexed as the identifier `c` followed by the string `"hello"`. Characters above U+007F, such as é, are allowed and are replaced by the bytes of their UTF-8 encoding. For é (U+00E9) that would be the bytes 0xC3 0xA9; the documents' example uses æ (U+00E6), which becomes `\xC3\xA6`.
Sources: tokens.md:381-396; expressions/literal-expr.md:320-324

## rr-12
Answer: On Thumb1, the `reg` class gives `r0` to `r7` (constraint code `r`). `r7` may be the frame pointer: on ARM the frame pointer is either `r7` or `r11` depending on the target, and it cannot be used as an input or output. `r6` from this range also cannot be used, because LLVM uses it as a base pointer for functions with complex stack frames.
Sources: inline-assembly.md:614-615; inline-assembly.md:854-861

## rr-13
Answer: For a macro, yes, it is an error. Names in imports and macro invocations cannot be resolved through a glob import when another candidate exists in an outer scope; this is an ambiguity error (E0659). For a constant used in ordinary code, the documents give no such error rule. Their general rule is that names imported by `use` in an outer scope are shadowed by same-name candidates from an inner scope, except where an ambiguity rule applies. My inference is that the inner glob simply shadows the outer import and there is no error.
Sources: names/name-resolution.md:229-282; names/name-resolution.md:112-113

## rr-14
Answer: Compile error. A variant with no value gets the previous discriminant plus one, which would be 256 and does not fit in `u8`. It is an error to leave a discriminant unspecified when the previous one is the maximum value for the discriminant's size.
Sources: items/enumerations.md:179-230

## rr-15
Answer: NOT DOCUMENTED. The only mention of tail calls is the Wasm `tail-call` target feature ("WebAssembly tail-call proposal"); there is no guarantee about stack use for recursive calls.
Sources: attributes/codegen.md:873-891

## rr-16
Answer: Not as a whole. Mixing move bindings and `ref` bindings in one pattern partially moves the value, so it cannot be used afterwards. This applies only if the type is not `Copy`. In the documents' example, `let Person { name, ref age } = person;` means that using `person` or `person.name` is an error.
Sources: patterns.md:342-359

## rr-17
Answer: `main` must take no arguments, and its return type must implement `Termination`. Examples given are `()`, `!` and `impl std::process::Termination` (for example, returning `ExitCode::SUCCESS`). It may not declare trait or lifetime bounds and may not have where clauses.
Sources: crates-and-source-files.md:54-74; special-types-and-traits.md:153-155

## rr-18
Answer: Constants should generally be preferred. Use a static when you store large amounts of data, when you need the single-address property of statics, or when you need interior mutability.
Sources: items/static-items.md:132-138

## rr-19
Answer: No. An async block acts like a function boundary. `?` and `return` affect the output of the future, not the enclosing function, so an error propagated with `?` becomes the future's result. `break` and `continue` cannot leave an async block: a `break` inside `async move {}` in a loop is error E0267.
Sources: expressions/block-expr.md:198-215

## rr-20
Answer: NOT DOCUMENTED. The documents mention `HashMap` only in examples and in a note that changing keys inside a map violates its constraints; iteration order is not described.
Sources: items/use-declarations.md:41-62; behavior-not-considered-unsafe.md:28-30

## rr-21
Answer: No. `no_std` only stops `std` from being linked automatically and makes the prelude use `core` instead. It does not prevent the standard library from being linked: `extern crate std` is still valid in the crate or in any of its dependencies, and that links `std` into the program.
Sources: names/preludes.md:78-96

## rr-22
Answer: No. Before the 2024 edition, `export_name` may be used without the `unsafe` qualification. The attribute is unsafe because the custom symbol could collide with another symbol, and the documents' example writes it as `#[unsafe(export_name = "...")]`.
Sources: abi.md:161-183

## rr-23
Answer: Put `#[no_link]` on the `extern crate` declaration (`#[no_link] extern crate other_crate;`). It stops the crate from being linked, which is useful when only its macros are needed. It may only be applied to an `extern crate` declaration. In other positions `rustc` ignores it but warns through a lint, and this may become an error later. Only the first use of the attribute has effect.
Sources: items/extern-crates.md:64-94

## rr-24
Answer: No. Every closure implements `FnOnce`. Which other call traits it has depends on what it does with captured values, not on how it captures them. A `move` closure can still implement `FnMut` if it does not move out of its captures, and `Fn` if it also does not mutate them.
Sources: types/closure.md:634-659

## rr-25
Answer: Yes, as long as the enum has no `#[non_exhaustive]` variants: an enum that is only marked `#[non_exhaustive]` itself can be cast. If even one variant is non-exhaustive, using `as` on it from another crate is an error. Inside the defining crate, `non_exhaustive` has no effect.
Sources: attributes/type_system.md:172-203; attributes/type_system.md:10-22
