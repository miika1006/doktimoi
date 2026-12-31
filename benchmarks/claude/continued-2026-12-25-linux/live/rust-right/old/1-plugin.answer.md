## rr-01
Answer: No, not at rustc's default. With `-C opt-level=0` (the default), LLVM optimizations are off for the whole crate, and `optimize(speed)` and `optimize(size)` do not turn them back on for the function that carries the attribute. rustc still applies its own optimizations to that function, except inlining. Every form of the attribute is only a hint, and the compiler may ignore it.
Sources: attributes/codegen.md:288-290, attributes/codegen.md:356-361

## rr-02
Answer: Write `extern "efiapi"`. The documents list it as `unsafe extern "efiapi"`, the ABI used for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: The closure implements an auto trait such as `Send` only if both `&T` (the value captured by shared reference) and `U` (the value captured by value) implement it. In practice, the value borrowed by shared reference must be `Sync`, and the value moved in must be `Send`. This is because the standard library implements `Send` for `&T` only when `T: Sync`. More generally, a closure is `Send` if every value captured by non-unique immutable reference is `Sync`, and every value captured by unique immutable or mutable reference, by copy or by move is `Send`.
Sources: special-types-and-traits.md:173-177, types/closure.md:733-735

## rr-04
Answer: NOT DOCUMENTED. The documents mention `std::thread::spawn` only as setting up panic recovery for the new thread, and say nothing about thread stack size or how to change it.
Sources: panic.md:115-118, types/closure.md:818-819

## rr-05
Answer: No. In a path, only modules, enumerations and traits can come before a trailing `self`. `type Ty = m::E::self;` works for an enum, but `type Ty = S::self;` for a struct is an error (E0223, "Structs cannot be parents of `self`"). `use` declarations follow the same rule.
Sources: paths.md:244-262, items/use-declarations.md:221-240

## rr-06
Answer: The follow-set rules apply to every possible number of expansions, separators included:
- If the repetition has a separator, that separator must be able to follow the repetition's contents.
- If it can repeat more than once (`*` or `+`), the contents must be able to follow themselves.
- The contents must be able to follow whatever comes before, and whatever comes after must be able to follow the contents.
- If it can match zero times (`*` or `?`), whatever comes after must also be able to follow whatever comes before the repetition.

These are the per-fragment restrictions:
- `expr` and `stmt` may only be followed by `=>`, `,` or `;`.
- `pat_param` may only be followed by `=>`, `,`, `=`, `|`, `if` or `in`.
- `pat` may only be followed by `=>`, `,`, `=`, `if` or `in`. Before the 2021 edition, `|` was also allowed.
- `path` and `ty` may only be followed by `=>`, `,`, `=`, `|`, `;`, `:`, `>`, `>>`, `[`, `{`, `as`, `where`, or a `block` metavariable.
- `vis` may only be followed by `,`, an identifier other than non-raw `priv`, any token that can begin a type, or an `ident`, `ty` or `path` metavariable.
- All other fragment specifiers have no restrictions.
Sources: macros-by-example.md:694-724

## rr-07
Answer: No. When a procedural macro emits a negative literal, it is converted into two tokens: the `-` and the literal. These may be wrapped in a group with implicit (`None`) delimiters when that is needed to keep parsing priorities. Inside proc-macro token trees, negation is part of the literal, but in `macro_rules` token trees `-1` is always a separate operator token followed by a literal.
Sources: procedural-macros.md:339-380

## rr-08
Answer: Only when every `break` operand diverges itself, for example `break loop {}` or `break panic!()`. If even one break operand does not diverge, the loop does not diverge. Its type is then the least upper bound of the break operands: in the documents' example, `break 123i32` makes the loop `i32`, which is an error where `!` is expected. A `loop` with no `break` at all always diverges and has type `!`.
Sources: expressions/loop-expr.md:401-447, expressions/loop-expr.md:33-49

## rr-09
Answer: No. `use` paths cannot import associated items (and also not generic parameters, local variables, paths with `Self`, or tool attributes). Enum variants, by contrast, are explicitly allowed.
Sources: items/use-declarations.md:91-104

## rr-10
Answer: NOT DOCUMENTED. The documents only cover Rust's release cadence and where older versions of the Reference can be found; there is nothing on declaring a minimum supported Rust version.
Sources: introduction.md:8-16

## rr-11
Answer: C string literals are only accepted from the 2021 edition on. In earlier editions, `c"hello"` is lexed as the separate tokens `c` and `"hello"`, so the older crate is probably on an edition before 2021. A character above U+007F, such as é, is replaced with the bytes of its UTF-8 encoding. This is because a C string holds bytes with no defined encoding: for example, `c"æ"` equals `c"\xC3\xA6"`.
Sources: tokens.md:381-396

## rr-12
Answer: On ARM Thumb1, the `reg` class covers `r0` to `r7` (LLVM constraint `r`). On ARM, the frame pointer is `r7` or `r11` depending on the target, and it cannot be used as an input or output operand. Separately, `r6` is listed as unsupported on ARM because LLVM uses it internally as a base pointer. The frame pointer and base pointer are reserved, but LLVM may sometimes allocate them for `reg` operands anyway.
Sources: inline-assembly.md:614-615, inline-assembly.md:854-861, inline-assembly.md:878-890

## rr-13
Answer: For the macro, yes, it is an error. Names in imports and macro invocations may not be resolved through a glob import when another candidate exists in an outer scope, so `ambig!()` fails with E0659. For the constant, no. These ambiguity errors apply only to expansion-time resolution, so a constant with the same name resolves to the closest candidate, which is the glob import in the inner block.
Sources: names/name-resolution.md:229-230, names/name-resolution.md:284-326

## rr-14
Answer: It is a compile error. The next variant would implicitly get 256, which overflows the `u8` discriminant type.
Sources: items/enumerations.md:217-230

## rr-15
Answer: NOT DOCUMENTED. The documents mention tail calls only as the WebAssembly `tail-call` target feature and give no guarantee about stack use for recursive calls in tail position.
Sources: attributes/codegen.md:873-891, attributes/limits.md:8-45

## rr-16
Answer: No, not as a whole. Mixing move bindings and `ref` bindings in one pattern partially moves the value, and it cannot be used afterwards. For example, after `let Person { name, ref age } = person;`, using `person` or `person.name` is an error. This applies only when the type is not `Copy`.
Sources: patterns.md:342-359

## rr-17
Answer: `main` may return any type that implements the `Termination` trait. The documents' examples are `()`, `!`, and `impl Termination` such as `ExitCode::SUCCESS`. It may not take generic bounds: `main` must take no arguments, declare no trait or lifetime bounds, and have no `where` clauses.
Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:153

## rr-18
Answer: Prefer constants in general. Use a static only if you store large amounts of data, need the single-address property of statics, or need interior mutability. Constants are inlined wherever they are used and are not guaranteed to have one address. All references to a static point to the same allocation.
Sources: items/static-items.md:132-138, items/constant-items.md:13-14, items/static-items.md:12-13

## rr-19
Answer: No. An async block acts like a function boundary, so `?` (and `return`) affect the output of the future, not the enclosing function. `break` and `continue` cannot leave an async block, so `break` inside one fails with E0267.
Sources: expressions/block-expr.md:198-215

## rr-20
Answer: NOT DOCUMENTED. The documents mention `HashMap` only in `use` examples and as a structure whose key-modification constraints are logic errors, not unsafe; they say nothing about iteration order.
Sources: items/use-declarations.md:41-62, behavior-not-considered-unsafe.md:28-30

## rr-21
Answer: No. `no_std` stops `std` from being linked automatically and switches the prelude to the `core` prelude, but it does not prevent linking `std`. If the crate or any of its dependencies writes `extern crate std`, the compiler links `std` into the program. Linking a `no_std` binary, dylib, cdylib or staticlib requires your own panic handler.
Sources: names/preludes.md:78-108, panic.md:85-86

## rr-22
Answer: No. Before the 2024 edition, `export_name` may be used without `unsafe`, so it is not required in 2021. The attribute is still unsafe in nature, because a custom symbol name can collide with another symbol and cause undefined behavior, and the documented form is `#[unsafe(export_name = "...")]`.
Sources: abi.md:159-183

## rr-23
Answer: Put `#[no_link]` on the `extern crate` declaration, for example `#[no_link] extern crate other_crate;`. It may only be applied there. On any other item it has no effect: rustc ignores it but warns through a lint, and this may become an error in the future. Only the first `no_link` on a declaration has effect.
Sources: items/extern-crates.md:64-94

## rr-24
Answer: No. Every closure implements `FnOnce`. Which further traits it implements depends on what it does with the captured values, not on how it captures them. A `move` closure that does not move out of its captures still implements `FnMut`, and if it also does not mutate them it implements `Fn`.
Sources: types/closure.md:634-645

## rr-25
Answer: Yes, as long as none of the enum's variants is itself marked `#[non_exhaustive]`. An enum that is only non_exhaustive at the enum level can still be cast. If even one variant is non_exhaustive, casting with `as` is an error in other crates. Within the defining crate, `non_exhaustive` has no effect.
Sources: attributes/type_system.md:172-203, attributes/type_system.md:21-22
