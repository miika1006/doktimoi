## rr-01
Answer: No. `optimize(speed)` is only a hint, and the compiler may ignore it. With rustc, the default `-C opt-level=0` turns off LLVM optimizations for the whole crate, and `optimize(size)` or `optimize(speed)` does not turn them back on for the marked function. rustc still applies its own optimizations to that function, except inlining.
Sources: attributes/codegen.md:271-297, attributes/codegen.md:356-361

## rr-02
Answer: Write `extern "efiapi"`, the ABI used for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: The closure is `Send` if every value it captures by non-unique immutable (shared) reference is `Sync`, and every value it captures by unique immutable or mutable reference, copy or move is `Send`. Put generally, a closure that captures a `T` by shared reference and a `U` by value implements an auto trait only if both `&T` and `U` implement it. For `Send`, `&T` is `Send` only when `T: Sync`, so you need `T: Sync` and `U: Send`.
Sources: types/closure.md:733-735, special-types-and-traits.md:173-177

## rr-04
Answer: NOT DOCUMENTED. The documents mention `std::thread::spawn` only as a way to recover from panics and as a reason to use `move` closures; they say nothing about thread stack size.
Sources: panic.md:115-118, types/closure.md:818-819

## rr-05
Answer: No. A struct cannot be the parent of `self`, so `type Ty = S::self;` is an error (E0223). Only modules, enumerations (`m::E::self`) and traits can come before `self`. The same rule applies in `use`: `use S::{self as _};` is an error.
Sources: paths.md:244-262, items/use-declarations.md:221-240

## rr-06
Answer: The rules apply to every possible number of expansions. Because the repetition can match zero times (`*` or `?`), the token after it must be able to follow whatever comes before the repetition. It must also be able to follow the contents of the repetition. On top of that, the contents must be able to follow what comes before; with `*` or `+` they must be able to follow themselves; and if there is a separator, it must be able to follow the contents.
Sources: macros-by-example.md:716-724

## rr-07
Answer: No. Inside a procedural macro, `-1` can be a single integer literal token. When a proc macro emits a negative literal, it is converted into two tokens, the `-` and the literal. These may be wrapped in a `Group` with implicit delimiters (`Delimiter::None`) when that is needed to keep parsing priorities. In `macro_rules` token trees, the negation is never part of the literal.
Sources: procedural-macros.md:340-356, procedural-macros.md:370-374

## rr-08
Answer: A `loop` with `break` expressions diverges only if all of its `break` operands diverge, for example `break loop {}` or `break panic!()`. If any `break` operand does not diverge, the loop does not diverge: its type is the least upper bound of the break operands (for example `i32`, not `!`). A `loop` without any `break` always diverges and has type `!`.
Sources: expressions/loop-expr.md:401-447, expressions/loop-expr.md:44-45

## rr-09
Answer: No. `use` paths cannot import associated items, and associated constants are associated items. They also cannot import generic parameters, local variables, paths with `Self`, or tool attributes. Enum variants, however, can be imported.
Sources: items/use-declarations.md:91-104, items/traits.md:24-25

## rr-10
Answer: NOT DOCUMENTED. The documents only say that Rust has a new release every six weeks and how to find the Reference for older versions; they do not cover declaring a minimum supported version.
Sources: introduction.md:8-16

## rr-11
Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions, `c"hello"` is lexed as `c ""`, that is, an identifier `c` followed by a string. A character above U+007F, such as é, is replaced by the bytes of its UTF-8 representation. C strings have no defined encoding, so é becomes the bytes 0xC3 0xA9 (my own working, since the documents' example uses `c"æ"` = `c"\xC3\xA6"`).
Sources: tokens.md:381-396

## rr-12
Answer: On Thumb1, the `reg` class covers `r[0-7]`. Two of these cannot be used as input or output operands:
- **`r7`:** on ARM the frame pointer is either `r7` or `r11` depending on the target, and the frame pointer is never allowed as an operand.
- **`r6`:** LLVM uses it internally as a base pointer.

Both are reserved for LLVM, but LLVM may still allocate them for `reg` operands in some cases.
Sources: inline-assembly.md:593-640, inline-assembly.md:852-861, inline-assembly.md:886-887

## rr-13
Answer:
- **Macro:** yes, it is a compile error (E0659). Names in imports and macro invocations may not be resolved through a glob import when another candidate exists in an outer scope.
- **Constant:** no error. These ambiguity errors only happen during expansion-time resolution. In later resolution the closest candidate wins, here the inner glob import, and the documents' example shows `AMBIG == 1` coming from the glob.
Sources: names/name-resolution.md:229-230, names/name-resolution.md:284-327

## rr-14
Answer: It does not compile. The next variant would get 256, which overflows the `u8` discriminant type, so this is an error.
Sources: items/enumerations.md:217-230

## rr-15
Answer: NOT DOCUMENTED. The documents say nothing about tail-call guarantees; they only list a WebAssembly `tail-call` target feature and describe stack rules for inline assembly.
Sources: attributes/codegen.md:890, inline-assembly.md:1351-1355

## rr-16
Answer: No, if the type is not `Copy`. Mixing move bindings and `ref` bindings in one pattern partially moves the struct, and it cannot be used afterwards. For example, after `let Person { name, ref age } = person;`, using `person` or `person.name` is an error.
Sources: patterns.md:342-359

## rr-17
Answer: `main`'s return type must implement the `Termination` trait. Examples are `()`, `!` and `impl std::process::Termination`, and the documents mention `Result<T, E>` with `T: Termination` and `E: Debug`. `main` must take no arguments, must not declare any trait or lifetime bounds, and must not have any `where` clauses.
Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:153-155, attributes/testing.md:33-36

## rr-18
Answer: Constants should generally be preferred. Use a `static` only if you store large amounts of data, need the single-address property of statics, or need interior mutability.
Sources: items/static-items.md:132-138

## rr-19
Answer: No. An async block acts like a function boundary. `?` and `return` affect the output of the future, not the enclosing function, so an error from `?` becomes the future's result. `break` and `continue` cannot be used to leave an async block, so `break` inside it is an error (E0267).
Sources: expressions/block-expr.md:198-213

## rr-20
Answer: NOT DOCUMENTED. The documents mention `HashMap` only in `use` examples and in a note about key-modification constraints being logic errors; they say nothing about iteration order.
Sources: items/use-declarations.md:41-60, behavior-not-considered-unsafe.md:28

## rr-21
Answer: No. `no_std` only stops `std` from being linked automatically and switches the prelude to `core`. Writing `extern crate std` in the crate or in one of its dependencies is still valid and makes the compiler link `std` into the program.
Sources: names/preludes.md:78-96

## rr-22
Answer: No. Before the 2024 edition, `export_name` may be used without the `unsafe` qualification. The attribute is unsafe in principle, because a custom symbol name may collide with another symbol and cause undefined behavior, and the documented form is `#[unsafe(export_name = "...")]`.
Sources: abi.md:159-182

## rr-23
Answer: Put `#[no_link]` on the `extern crate` item, for example `#[no_link] extern crate other_crate;`, which is useful when you only need its macros. The attribute may only be applied to an `extern crate` declaration. rustc ignores it in other positions but warns about it (lint), and this may become an error in the future. Only the first `no_link` on a declaration has effect.
Sources: items/extern-crates.md:64-93

## rr-24
Answer: No. Every closure implements `FnOnce`, but `move` closures may still implement `Fn` or `FnMut`. The traits depend on what the closure does with captured values, not on how it captures them. A closure that does not move out of its captures is `FnMut`, and one that also does not mutate them is `Fn`.
Sources: types/closure.md:634-645

## rr-25
Answer: Yes, as long as the enum has no non-exhaustive variants: an enum marked `#[non_exhaustive]` only at the enum level can be cast with `as`. If even one variant is marked `#[non_exhaustive]`, numeric casts on that enum from another crate are an error. Within the defining crate, `non_exhaustive` has no effect.
Sources: attributes/type_system.md:172-200, attributes/type_system.md:21-22