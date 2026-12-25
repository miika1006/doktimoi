## rr-01
Answer: No, not by LLVM. With `rustc`, the default `-C opt-level=0` turns off LLVM optimizations for the whole crate, and `optimize(speed)` does not turn them back on for the marked function. `rustc` still applies its own optimizations to that function, except inlining. In every form, the attribute is only a hint that the compiler may ignore.
Sources: attributes/codegen.md:271-297, attributes/codegen.md:356-361

## rr-02
Answer: Write `extern "efiapi"` (in an extern block: `unsafe extern "efiapi"`). This is the ABI used for UEFI functions. It is available only on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: A closure implements an auto trait such as `Send` only if both `&T` and `U` implement it (T is captured by shared reference, U by value). Concretely, the closure is `Send` if every value captured by non-unique shared reference is `Sync`, and every value captured by value (move or copy) is `Send`. The standard library implements `Send` for `&T` only when `T: Sync`.
Sources: special-types-and-traits.md:173-177, types/closure.md:718-735

## rr-04
Answer: NOT DOCUMENTED. The documents mention `std::thread::spawn` only in connection with recovering from panics, and say nothing about thread stack sizes.
Sources: panic.md:112-118, types/closure.md:816-819

## rr-05
Answer: No. A struct cannot be the parent of `self`, so `type Ty = S::self;` is error E0223. Only modules, enumerations and traits can be parents of `self` (for example `m::E::self` is fine).
Sources: paths.md:244-262

## rr-06
Answer: The repetition can match zero times (`*` or `?`), so the token after it must be able to follow whatever comes before the repetition. It must also be able to follow the contents of the repetition. In general, a token after a nonterminal must be one that is allowed to follow that kind of fragment (its follow set).
Sources: macros-by-example.md:684-690, macros-by-example.md:716-724

## rr-07
Answer: No. When a procedural macro emits a negative literal, it is converted into two tokens: `-` and the literal. The pair may be wrapped in a group with implicit delimiters (`Delimiter::None`) where that is needed to keep parsing priorities. Inside proc macros, a negative sign can be part of an integer or float literal. In `macro_rules` token trees, the negation is always a separate operator token.
Sources: procedural-macros.md:339-380

## rr-08
Answer: A `loop` with associated `break` expressions diverges only if all of its break operands diverge (for example `break panic!()` or `break loop {}`). If any break operand does not diverge, the loop does not diverge. Its type is then the least upper bound of the break operands, such as `i32`, so `-> !` fails with "expected `!`". A `loop` with no `break` at all always diverges and has type `!`.
Sources: expressions/loop-expr.md:401-447, expressions/loop-expr.md:33-49

## rr-09
Answer: No. `use` paths cannot import associated items. Associated constants are resolved later, during type-relative resolution, so an import like `use m::E::C;` gives "unresolved import" (E0432). Enum variants, by contrast, can be imported.
Sources: items/use-declarations.md:91-104, names/name-resolution.md:73-112

## rr-10
Answer: NOT DOCUMENTED. The documents only say that Rust releases a new version every six weeks and that older versions of the Reference can be found by version number. They give no way to declare a minimum supported version for a crate.
Sources: introduction.md:10-16, crates-and-source-files.md:2-33

## rr-11
Answer: C string literals are accepted only in the 2021 edition or later. In earlier editions the token `c""` is lexed as `c ""`, so the colleague's crate is probably on an older edition. Characters above U+007F, such as é, are allowed and are replaced by the bytes of their UTF-8 encoding (`c"æ"` is the same as `c"\xC3\xA6"`).
Sources: tokens.md:381-396

## rr-12
Answer: On ARM Thumb1, the `reg` class covers `r[0-7]` (LLVM constraint `r`). Two of these cannot be named as explicit operands:
- `r7`: on ARM the frame pointer is `r7` or `r11` depending on the target, and the frame pointer cannot be an input or output.
- `r6`: LLVM uses it internally as a base pointer.

Both are reserved for LLVM, but LLVM may still allocate one of them for a `reg` operand in some cases.
Sources: inline-assembly.md:613-616, inline-assembly.md:852-888

## rr-13
Answer:
- **Macro: yes, it's an error.** Names in imports and macro invocations may not be resolved through a glob import when another candidate exists in an outer scope (`ambig!()` → E0659 "ambiguous").
- **Constant: no error.** This ambiguity rule applies only at expansion time. A constant is resolved later, and the closest candidate is used, which is the inner glob import (`AMBIG == 1`).
Sources: names/name-resolution.md:229-230, names/name-resolution.md:264-326

## rr-14
Answer: It does not compile. A variant without a value gets the previous discriminant plus one, which would be 256 and overflows `u8`. It is an error to leave a discriminant unspecified when the previous one is the maximum value for the discriminant's size.
Sources: items/enumerations.md:180-230

## rr-15
Answer: NOT DOCUMENTED. The documents mention only the WebAssembly `tail-call` target feature and the `recursion_limit` attribute. They make no guarantee about tail-call elimination.
Sources: attributes/codegen.md:871-890, attributes/limits.md:2-45

## rr-16
Answer: Not as a whole. With `let Person { name, ref age } = person;`, `name` is moved out and `age` is borrowed. Using `person` as a whole, or `person.name`, is then an error because of the partial move.
Sources: patterns.md:345-358

## rr-17
Answer: `main`'s return type must implement the `Termination` trait. Examples are `()`, `!` and `impl std::process::Termination`, such as `ExitCode`; `Result<T, E>` with `T: Termination, E: Debug` also implements it. `main` must take no arguments and may not declare trait or lifetime bounds or where clauses, so generic bounds are not allowed.
Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:151-153, attributes/testing.md:33-36

## rr-18
Answer: Constants should generally be preferred. Choose a static only if at least one of these holds:
- you store large amounts of data;
- you need the single-address property of statics;
- you need interior mutability.

Constants are inlined wherever they are used, and references to the same constant are not guaranteed to have the same address.
Sources: items/static-items.md:132-138, items/constant-items.md:13-14

## rr-19
Answer: No to both. An async block acts like a function boundary. `?` (and `return`) affect the future's output, so the error becomes the future's result, not the enclosing function's. `break` and `continue` cannot branch out of an async block: `break` inside it is error E0267.
Sources: expressions/block-expr.md:196-214

## rr-20
Answer: NOT DOCUMENTED. The documents mention `HashMap` only in examples and in a note that changing keys while they are in the map is a logic error. They say nothing about iteration order.
Sources: items/use-declarations.md:41-60, behavior-not-considered-unsafe.md:28-30

## rr-21
Answer: No. `no_std` only stops `std` from being linked automatically and switches the prelude to `core`. It does not prevent `std` from being linked: writing `extern crate std` in the crate or in any dependency still links it into the program.
Sources: names/preludes.md:78-96

## rr-22
Answer: No. The attribute is unsafe because the custom symbol name can collide with another symbol, which is undefined behaviour. Before the 2024 edition, though, `export_name` may be used without the `unsafe` qualification, so 2021 does not require it.
Sources: abi.md:172-183

## rr-23
Answer: Put `#[no_link]` on the `extern crate` declaration (e.g. `#[no_link] extern crate other_crate;`); the docs note this is useful when only a crate's macros are needed. It may only be applied to an `extern crate` declaration. Anywhere else, `rustc` ignores it but warns through a lint, and this may become an error in the future. Only the first use on a declaration has any effect.
Sources: items/extern-crates.md:64-95

## rr-24
Answer: No. Every closure implements `FnOnce`, and `move` closures can still implement `Fn` or `FnMut`. Which call traits a closure implements depends on what it does with captured values (moving out of them or mutating them), not on how it captures them.
Sources: types/closure.md:632-646

## rr-25
Answer: It depends on the variants. If the enum itself is `#[non_exhaustive]` but none of its variants are, `as` casts are allowed. If any variant is marked `#[non_exhaustive]`, casting it in another crate is an error. Inside the defining crate, `non_exhaustive` has no effect.
Sources: attributes/type_system.md:170-200, attributes/type_system.md:20-22
