## rr-01
Answer: No, not for LLVM. The `optimize` attribute is only a hint, and the compiler may ignore it. With `rustc` at `-C opt-level=0`, which is the default, LLVM optimizations are off for the whole crate, and `optimize(speed)` (or `optimize(size)`) does not turn them on for the marked function. `rustc` still applies its own optimizations to that function, except inlining.
Sources: attributes/codegen.md:271-297, attributes/codegen.md:353-361

## rr-02
Answer: Write `extern "efiapi"`. It is the ABI for UEFI functions (the docs write it as `unsafe extern "efiapi"` in extern blocks). It is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: The closure is `Send` only if both `&T` (the value captured by shared reference) and `U` (the value captured by value) are `Send`. The standard library implements `Send` for `&T` only when `T` is `Sync`. So `T` must be `Sync` and `U` must be `Send`. In general, a closure is `Send` if every value captured by non-unique immutable reference is `Sync`, and every value captured by unique immutable or mutable reference, copy, or move is `Send`.
Sources: special-types-and-traits.md:173-177, types/closure.md:733-735

## rr-04
Answer: NOT DOCUMENTED. The documents never give a default thread stack size or a way to change it. They only mention stack rules for inline assembly, such as not overflowing the stack.
Sources: inline-assembly.md:1351-1355, attributes/codegen.md:199-209

## rr-05
Answer: No. With `self` as the last path segment, the parent must be a module, an enumeration or a trait. So `type Ty = m::E::self;` works for an enum, but `type Ty = S::self;` for a struct is an error (E0223, "Structs cannot be parents of `self`").
Sources: paths.md:244-262, items/use-declarations.md:221-242

## rr-06
Answer: The follow-set rules apply to every possible number of expansions, counting separators. If the repetition can match zero times (`*` or `?`), the token after it must be able to follow whatever comes before the repetition. It must also be able to follow the contents of the repetition. If there is a separator, the separator must be able to follow the contents. With `*` or `+`, the contents must also be able to follow themselves.
Sources: macros-by-example.md:716-724

## rr-07
Answer: No. In procedural macro token trees, the minus sign can be part of an integer or float literal. But when a proc macro emits a negative literal, it is converted into two tokens, `-` and the literal. These may be wrapped in a group with invisible delimiters (`Delimiter::None`) when that is needed to keep parsing priorities. In `macro_rules` token trees, negation is never part of the literal anyway.
Sources: procedural-macros.md:338-375

## rr-08
Answer: Only when every `break` operand itself diverges, for example `break loop {}` or `break panic!()`. If even one break operand does not diverge, the loop does not diverge. Its type is then the least upper bound of the break operands (for example `i32`, which is an error where `!` is expected). A `loop` with no `break` at all always diverges and has type `!`.
Sources: expressions/loop-expr.md:401-447, expressions/loop-expr.md:33-49

## rr-09
Answer: No. `use` paths cannot import associated items, which include associated constants. They also cannot import generic parameters, local variables, paths with `Self`, or tool attributes. Enum variants can be imported. Even `use m::E::C;` for a constant in an inherent impl is an "Unresolved import" error.
Sources: items/use-declarations.md:91-104, names/name-resolution.md:100-110

## rr-10
Answer: NOT DOCUMENTED. The documents do not say how to declare a minimum supported Rust version. They only say that Rust has a release every six weeks and that older Reference versions are at `https://doc.rust-lang.org/<version>/reference/`.
Sources: introduction.md:10-16

## rr-11
Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions, `c"hello"` is lexed as two tokens, `c` and `""`. A Unicode character above U+007F, such as é, is allowed and is replaced by the bytes of its UTF-8 encoding, because a C string has no defined encoding. For example, `c"æ"`, `c"\u{00E6}"` and `c"\xC3\xA6"` are equivalent.
Sources: tokens.md:381-396

## rr-12
Answer: On ARM (Thumb1), the `reg` class gives `r0` to `r7`. Two of those cannot be named as input or output operands. `r7` can be the frame pointer on ARM (the frame pointer is `r7` or `r11` depending on the target). `r6` is used internally by LLVM as a base pointer. LLVM may still allocate a reserved register for a `reg` operand in some cases.
Sources: inline-assembly.md:614-615, inline-assembly.md:850-876, inline-assembly.md:878-888

## rr-13
Answer: For a macro, yes, it is an error. In imports and macro invocations, a name cannot be resolved through a glob import when another candidate exists in an outer scope (E0659, "`ambig` is ambiguous"). For a constant, no. These ambiguity errors only happen during expansion-time resolution. Later resolution picks the closest candidate, so the constant from the inner glob is used (`AMBIG == 1` in the example).
Sources: names/name-resolution.md:229-230, names/name-resolution.md:284-327

## rr-14
Answer: It is a compile error. A variant with no value takes the previous value plus one, which would be 256. An unspecified discriminant is not allowed when the previous discriminant is already the maximum value for the discriminant's size.
Sources: items/enumerations.md:214-230

## rr-15
Answer: NOT DOCUMENTED. The documents never say whether a recursive tail call uses extra stack. "tail-call" appears only as a WebAssembly target feature, and the only other stack rules are for inline assembly.
Sources: attributes/codegen.md:890, inline-assembly.md:1351-1355

## rr-16
Answer: No, not as a whole. Mixing move bindings and `ref` bindings in one pattern causes a partial move, and the object cannot be used afterwards. In the docs' example, after `let Person { name, ref age } = person;`, using `person` or `person.name` is an error. This only applies when the type is not `Copy`.
Sources: patterns.md:342-359

## rr-17
Answer: The return type of `main` must implement the `Termination` trait. Examples are `()`, `!`, and `impl std::process::Termination` (such as `ExitCode`). `Result<T, E>` also works when `T: Termination` and `E: Debug`. `main` must take no arguments and cannot declare trait or lifetime bounds or where clauses.
Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:153, attributes/testing.md:33-36

## rr-18
Answer: In general, prefer constants. Use a static only if:
- you are storing a large amount of data,
- you need the single-address property of statics, or
- you need interior mutability.
Sources: items/static-items.md:132-138

## rr-19
Answer: No. An async block acts like a function boundary. A `?` error (or a `return`) becomes the output of the future, not of the enclosing function. `break` and `continue` cannot leave an async block at all: `break` inside one is error E0267.
Sources: expressions/block-expr.md:196-215

## rr-20
Answer: NOT DOCUMENTED. The documents do not give the iteration order of `HashMap`. They only mention `HashMap` in examples and as a structure whose keys must not be changed while stored.
Sources: items/use-declarations.md:41-62, behavior-not-considered-unsafe.md:28

## rr-21
Answer: No. `no_std` only stops `std` from being linked automatically and switches the prelude to `core`. It does not stop the standard library from being linked: writing `extern crate std` in the crate or in any dependency is still valid and links `std` into the program.
Sources: names/preludes.md:78-96

## rr-22
Answer: No. Before the 2024 edition, `export_name` is allowed without the `unsafe` qualification. It is still an unsafe attribute, because a custom symbol name can collide with another symbol and cause undefined behavior. The form `#[unsafe(export_name = "...")]` is shown as the syntax.
Sources: abi.md:161-183, attributes.md:65-73

## rr-23
Answer: Put `#[no_link]` on the `extern crate` declaration, for example `#[no_link] extern crate other_crate;`. It may only be applied there. `rustc` ignores it in other positions but warns about it (a lint), and this may become an error in the future. Only the first `no_link` on a declaration has effect.
Sources: items/extern-crates.md:64-95

## rr-24
Answer: No. Every closure implements `FnOnce`. A `move` closure can still implement `Fn` or `FnMut`, because the traits depend on what the closure does with its captured values, not how it captures them. A closure that does not move out of its captures is `FnMut`. If it also does not mutate them, it is `Fn`.
Sources: types/closure.md:634-645

## rr-25
Answer: Yes, as long as no variant is marked `#[non_exhaustive]`. A cast with `as` is only forbidden on enums that contain a non-exhaustive variant. Casting such an enum from another crate is an error. An enum that is only `#[non_exhaustive]` itself can still be cast.
Sources: attributes/type_system.md:170-201
