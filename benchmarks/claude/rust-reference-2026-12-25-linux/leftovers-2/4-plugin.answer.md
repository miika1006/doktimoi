## rr-01
Answer: Not by LLVM. For `rustc`, `-C opt-level=0` is the default. It turns off LLVM optimizations for the whole crate, and `optimize(speed)` (or `optimize(size)`) does not turn them back on for the marked function. `rustc` still applies its own optimizations to that function, except inlining. In every form the attribute is only a hint, and the compiler may ignore it.
Sources: attributes/codegen.md:288-290, attributes/codegen.md:356-361

## rr-02
Answer: Write `extern "efiapi"`, the ABI used for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: Closures implement an auto trait when all their captures do. A closure that captures a `T` by shared reference and a `U` by value implements the auto traits that both `&T` and `U` implement. For `Send`, this means `T` must be `Sync` (the standard library implements `Send` for `&T` only when `T: Sync`) and `U` must be `Send`. Put generally: everything captured by non-unique immutable reference must be `Sync`, and everything captured by unique immutable or mutable reference, by copy or by move must be `Send`.
Sources: special-types-and-traits.md:173-177, types/closure.md:733-735

## rr-04
Answer: NOT DOCUMENTED. The documents only mention `std::thread::spawn` in passing, as a way to recover from panics; they give no default thread stack size and no way to change it.
Sources: panic.md:106-118, inline-assembly.md:1351-1355

## rr-05
Answer: No. When `self` is the last segment of a path, the segment before it must be a module, an enumeration or a trait. `type Ty = m::E::self;` is allowed for an enum, but `S::self` for a struct is an error (E0223). The same rule applies in `use` (`use S::{self as _}` is error E0432).
Sources: paths.md:238-262, items/use-declarations.md:224-237

## rr-06
Answer: The follow-set rules apply to every possible number of expansions, including separators. Because the repetition can match zero times (`*` or `?`), the token after it must be able to follow whatever comes before the repetition. It must also be able to follow the contents of the repetition. If there is a separator, the separator must be able to follow the contents. If the repetition can repeat (`*` or `+`), the contents must be able to follow themselves.
Sources: macros-by-example.md:716-724

## rr-07
Answer: No. Inside proc-macro token trees, the negation in `-1` counts as part of the integer literal. When a proc macro emits a negative literal, it is converted into two tokens, `-` and the literal. These may be wrapped in a group with invisible delimiters (`Delimiter::None`) when that is needed to keep parsing priorities. In `macro_rules`, negation is never part of a literal token; it is a separate operator token.
Sources: procedural-macros.md:339-347, procedural-macros.md:350-356, procedural-macros.md:370-374

## rr-08
Answer: Only when every `break` operand diverges. A `loop` with `break` expressions does not diverge if any break operand does not diverge. If all break operands diverge (for example `break loop {}` or `break panic!()`), the loop diverges and can have type `!`. With one non-diverging operand such as `break 123i32`, the loop has type `i32`, and expecting `!` gives an error. The loop's type is the least upper bound of all break operands. A `loop` with no `break` at all always diverges and has type `!`.
Sources: expressions/loop-expr.md:401-447, expressions/loop-expr.md:44-48

## rr-09
Answer: No. `use` paths can bind nameable items, enum variants, built-in types, attributes, derive macros and `macro_rules`. They cannot import associated items, which include associated constants. They also cannot import generic parameters, local variables, paths with `Self` or tool attributes.
Sources: items/use-declarations.md:91-104

## rr-10
Answer: NOT DOCUMENTED. The documents only say that Rust has a new release every six weeks and how to find older versions of the Reference; they say nothing on declaring a crate's minimum supported Rust version.
Sources: introduction.md:8-16, crates-and-source-files.md:2-33

## rr-11
Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions, `c"hello"` is lexed as the two tokens `c` and `"hello"`, so your colleague's crate is presumably on an older edition (my inference). A character above U+007F, such as `é`, is allowed and is replaced by the bytes of its UTF-8 encoding. For example, `c"æ"`, `c"\u{00E6}"` and `c"\xC3\xA6"` are equivalent.
Sources: tokens.md:381-396

## rr-12
Answer: On ARM Thumb1, the `reg` class covers `r0` to `r7` (LLVM constraint `r`). Two of these cannot be used as explicit operands:
- `r7`: on ARM the frame pointer is `r7` or `r11`, depending on the target, and the frame pointer cannot be an input or output.
- `r6`: LLVM uses it internally as a base pointer.

The frame pointer and base pointer are reserved for LLVM. Even so, LLVM may sometimes allocate them for `reg` operands, so assembly that uses them must be careful.
Sources: inline-assembly.md:616-617, inline-assembly.md:854-859, inline-assembly.md:886-887

## rr-13
Answer: For a macro, yes. Imports and macro invocations may not be resolved through a glob import when another candidate exists in an outer scope, so `ambig!()` gives error E0659 ("ambiguous"). For a constant, no. These ambiguity errors only apply to expansion-time resolution. In later resolution stages, several candidates are not an error: the name resolves to the closest one, which is the inner glob (`AMBIG == 1` in the example).
Sources: names/name-resolution.md:229-230, names/name-resolution.md:284-326

## rr-14
Answer: It does not compile. A variant without a value gets the previous discriminant plus one, which here would be 256, and that overflows `u8`. The documents show this exact case as a compile error.
Sources: items/enumerations.md:180-183, items/enumerations.md:217-230

## rr-15
Answer: NOT DOCUMENTED. The documents only list `become` as a reserved keyword and `tail-call` as a WebAssembly target feature; they give no guarantee about tail calls or stack use.
Sources: keywords.md:81-111, attributes/codegen.md:890

## rr-16
Answer: No, unless the moved field's type can be copied. Mixing move bindings and `ref` bindings in one pattern partially moves the value, and it cannot be used afterwards. In `let Person { name, ref age } = person;`, using `person` as a whole or `person.name` is an error because of the partial move.
Sources: patterns.md:343-357

## rr-17
Answer: `main` must take no arguments, and its return type must implement the `Termination` trait. Examples are `()`, `!`, and `impl std::process::Termination` such as `ExitCode`. It must not declare trait or lifetime bounds and must not have where clauses, so generic bounds are not allowed.
Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:153

## rr-18
Answer: In general, prefer constants. Use a static only when one of these is true:
- large amounts of data are stored,
- you need the single-address property of statics,
- you need interior mutability.
Sources: items/static-items.md:132-138

## rr-19
Answer: No. An async block acts like a function boundary. `?` and `return` affect the output of the future, not the enclosing function, so an error from `?` becomes the future's result. `break` and `continue` cannot branch out of an async block; using `break` there is error E0267.
Sources: expressions/block-expr.md:198-213

## rr-20
Answer: NOT DOCUMENTED. The documents mention `HashMap` only in examples and in a note about logic errors when keys are modified; they do not describe iteration order.
Sources: behavior-not-considered-unsafe.md:26-28, items/use-declarations.md:41-62

## rr-21
Answer: No. `no_std` only stops `std` from being linked automatically and switches the prelude to `core`. Writing `extern crate std` is still valid, in your crate or in any dependency, and it makes the compiler link `std` into the program.
Sources: names/preludes.md:78-96

## rr-22
Answer: No. `export_name` is an unsafe attribute (`#[unsafe(export_name = "...")]`) because a custom symbol name may collide with another symbol. Before the 2024 edition, though, it may be used without the `unsafe` qualification, so in a 2021-edition crate it is not required.
Sources: abi.md:159-188

## rr-23
Answer: Put `#[no_link]` on the `extern crate` declaration, for example `#[no_link] extern crate other_crate;`, and then use `other_crate::some_macro!()`. The attribute may only be applied to an `extern crate` declaration. In other positions, `rustc` ignores it but warns (a lint), and this may become an error in the future. Only the first use on a declaration has effect.
Sources: items/extern-crates.md:66-96

## rr-24
Answer: No. Every closure implements `FnOnce`. A `move` closure can still implement `Fn` or `FnMut`, because the call traits depend on what the closure does with its captured values, not on how it captures them. A closure that does not move out of its captures is `FnMut`; one that also does not mutate them is `Fn`.
Sources: types/closure.md:634-645

## rr-25
Answer: It depends on the variants. If the enum is only marked `#[non_exhaustive]` at the enum level, `as` casts are allowed. If even one variant is itself marked `#[non_exhaustive]`, casting a value of that enum from another crate is an error. Inside the defining crate, `non_exhaustive` has no effect.
Sources: attributes/type_system.md:171-200, attributes/type_system.md:21-22