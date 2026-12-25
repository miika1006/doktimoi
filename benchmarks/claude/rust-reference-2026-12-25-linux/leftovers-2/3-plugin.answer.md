## rr-01
Answer: No, not in practice. `#[optimize(speed)]` is only a hint, and the compiler may ignore it. For `rustc`, the default `-C opt-level=0` turns off LLVM optimizations for the whole crate, and neither `optimize(speed)` nor `optimize(size)` turns them back on for the marked function. `rustc` still applies its own optimizations to that function, except inlining.
Sources: attributes/codegen.md:271-297, attributes/codegen.md:356-361

## rr-02
Answer: Write `extern "efiapi"` (in an extern block it is `unsafe extern "efiapi"`). This is the ABI for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: A closure is `Send` only if every value it captures by shared (non-unique immutable) reference is `Sync`, and every value it captures by unique immutable or mutable reference, copy or move is `Send`. For a closure that captures `T` by shared reference and `U` by value, this means `T: Sync` (so `&T: Send`) and `U: Send`.
Sources: types/closure.md:733-735, special-types-and-traits.md:173-177

## rr-04
Answer: NOT DOCUMENTED. The documents only mention `std::thread::spawn` as a way to recover from panics and say that `move` closures are often used to spawn threads; they say nothing about stack size.
Sources: panic.md:115-118, types/closure.md:818-819

## rr-05
Answer: No. When `self` is the last segment of a path, the segment before it must resolve to a module, an enumeration or a trait. So `m::E::self` is accepted as a type, but `S::self` for a struct is an error (E0223). The same rule applies in `use` declarations: `use S::{self}` gives error E0432.
Sources: paths.md:233-260, items/use-declarations.md:214-237

## rr-06
Answer: The follow-set rules apply to every possible number of expansions. Whatever comes after the repetition must be able to follow the contents of the repetition, and the contents must be able to follow whatever comes before. If the repetition can match zero times (`*` or `?`), whatever comes after must also be able to follow whatever comes before the repetition. If there is a separator, it must be able to follow the contents. With `*` or `+`, the contents must also be able to follow themselves.
Sources: macros-by-example.md:716-724

## rr-07
Answer: Not as a single token. Proc-macro token trees do allow negation as part of integer and float literals. But when tokens are emitted from a proc macro, negative literals are converted into two tokens, `-` and the literal. These may be wrapped in a group with invisible delimiters (`Delimiter::None`) where that is needed to keep parsing priority. In `macro_rules`, `-1` is also never one literal token; the `-` is a separate operator token.
Sources: procedural-macros.md:334-375

## rr-08
Answer: A `loop` with `break` expressions diverges only if all of its break operands diverge, for example `break loop {}` or `break panic!()`. If any break operand does not diverge, the loop does not diverge. Its type is then the least upper bound of the break operands, so `break 123i32` makes the loop `i32` and you get "expected `!`".
Sources: expressions/loop-expr.md:401-447

## rr-09
Answer: No. A `use` path cannot import associated items, which includes associated constants. It also cannot import generic parameters, local variables, paths with `Self`, or tool attributes. Enum variants can be imported.
Sources: items/use-declarations.md:91-104

## rr-10
Answer: NOT DOCUMENTED. The documents only say that Rust has a new release every six weeks, starting with 1.0.0, and where to find older versions of the Reference; there is nothing on declaring a minimum supported Rust version.
Sources: introduction.md:8-16, crates-and-source-files.md:2-33

## rr-11
Answer: C string literals are only accepted in the 2021 edition or later. In older editions, `c"hello"` is lexed as the separate tokens `c ""`. A character above U+007F, such as é, is allowed in a C string literal and is replaced by the bytes of its UTF-8 encoding. A C string itself has no defined encoding.
Sources: tokens.md:381-396

## rr-12
Answer: On Thumb1, the `reg` class covers `r0` to `r7` (LLVM constraint `r`). On ARM, the frame pointer is either `r7` or `r11` depending on the target, and it cannot be used as an input or output operand. So `r7` can be the one you can't name. The documents also list `r6` on ARM as unusable, because LLVM uses it internally as a base pointer for functions with complex stack frames.
Sources: inline-assembly.md:614-615, inline-assembly.md:854-861

## rr-13
Answer: For a macro, yes, it is an error. During expansion-time resolution, a name in a macro invocation or import may not be resolved through a glob import when another candidate exists in an outer scope; the example gives E0659 "`ambig` is ambiguous". For a constant, no. These ambiguity errors only apply to expansion-time resolution. Several candidates in later stages are not an error, and the closest one wins, which is the inner glob import (`AMBIG == 1` in the example).
Sources: names/name-resolution.md:229-230, names/name-resolution.md:284-327

## rr-14
Answer: It is a compile error. A variant with no discriminant gets the previous value plus one, which would be 256 and overflows `u8`. It is an error to leave a discriminant unspecified when the previous one is already the maximum for the discriminant size.
Sources: items/enumerations.md:215-230

## rr-15
Answer: NOT DOCUMENTED. The documents only mention `tail-call` as a WebAssembly target feature and describe how a function body's tail expression is returned; there is no guarantee about stack use for recursion.
Sources: attributes/codegen.md:890, items/functions.md:114-131

## rr-16
Answer: No, if the type cannot be copied. Mixing move bindings and `ref` bindings in one pattern partially moves the value, and the value cannot be used afterwards. In the example `let Person { name, ref age } = person;`, using `person` as a whole or `person.name` is an error.
Sources: patterns.md:342-359

## rr-17
Answer: The return type of `main` must implement the `Termination` trait. The examples show `()`, `!` and `impl Termination`. `main` must take no arguments and must not declare any trait or lifetime bounds or any `where` clauses.
Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:153

## rr-18
Answer: Constants should generally be preferred. Use a static only if:
- you store large amounts of data,
- you need the single-address property of statics, or
- you need interior mutability.

The reason: constants are inlined wherever they are used and are not tied to a fixed memory location.
Sources: items/static-items.md:132-138, items/constant-items.md:10-17

## rr-19
Answer: No. An async block acts like a function boundary. `?` and `return` affect the output of the future, not the enclosing function. `break` and `continue` cannot be used to leave an async block; `break` inside one gives error E0267.
Sources: expressions/block-expr.md:196-215

## rr-20
Answer: NOT DOCUMENTED. The documents only mention `HashMap` in `use` examples and as a structure with constraints on modifying keys; they say nothing about iteration order.
Sources: items/use-declarations.md:41-62, behavior-not-considered-unsafe.md:28-30

## rr-21
Answer: No. `no_std` stops `std` from being linked automatically and switches the prelude to `core`, but it does not prevent `std` from being linked. Writing `extern crate std` in the crate or in any dependency still links `std` into the program.
Sources: names/preludes.md:78-96

## rr-22
Answer: No. `export_name` is an unsafe attribute, written `#[unsafe(export_name = "...")]`. Before the 2024 edition it may be used without the `unsafe` qualification, so in a 2021-edition crate it is optional.
Sources: abi.md:159-182, attributes.md:65-73

## rr-23
Answer: Put `#[no_link]` on the `extern crate` declaration, for example `#[no_link] extern crate other_crate;`. It only works there: `no_link` may only be applied to an `extern crate` declaration. `rustc` ignores it elsewhere, warns about it (lint), and it may become an error in the future. Only the first `no_link` on a declaration has effect.
Sources: items/extern-crates.md:64-95

## rr-24
Answer: No. Every closure implements `FnOnce`. Which other traits it implements (`FnMut`, `Fn`) depends on what it does with the captured values, not how it captures them. A `move` closure that does not move out of its captures can still be `FnMut` or `Fn`.
Sources: types/closure.md:634-645

## rr-25
Answer: It depends on the variants. An enum that only has `#[non_exhaustive]` on the enum itself can still be cast with `as`. If the enum has even one non-exhaustive variant, `as` casts are an error when the enum is defined in another crate. Inside the defining crate, `non_exhaustive` has no effect.
Sources: attributes/type_system.md:171-203, attributes/type_system.md:21-22