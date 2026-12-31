## rr-01
Answer: No, not by LLVM. With `rustc`, `-C opt-level=0` is the default, and it turns off LLVM optimizations for the whole crate. `optimize(speed)` and `optimize(size)` do not turn them back on for the function that carries the attribute. `rustc` still applies its own optimizations to that function, except inlining. Settings whose defaults depend on the optimization level, such as debug assertions and overflow checks, ignore the attribute and follow the crate's level.
Sources: attributes/codegen.md:271-297, attributes/codegen.md:366-369

## rr-02
Answer: Write `extern "efiapi"` on the function. This is the ABI for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: A closure has an auto trait when the types of all its captures have it. A closure that captures a `T` by shared reference and a `U` by value is `Send` only if both `&T` and `U` are `Send`. In practice this means `T` must be `Sync`, because the standard library makes `&T` `Send` only when `T: Sync`, and `U` must be `Send`. The closure-types page says the same thing: values captured by non-unique immutable reference must be `Sync`, and values captured by move or copy must be `Send`.
Sources: special-types-and-traits.md:173-177, types/closure.md:733-735

## rr-04
Answer: NOT DOCUMENTED. The documents only mention `std::thread::spawn` as a way to recover from panics, and the `move` keyword as often used when a closure spawns a thread; they give no default thread stack size and no way to change it.
Sources: panic.md:115-118, types/closure.md:818-819

## rr-05
Answer: No. `self` can follow a module, an enumeration or a trait, so `type Ty = m::E::self;` is fine. A struct cannot be the parent of `self`: `type Ty = S::self;` gives error E0223. `use` declarations have the same rule, and `use S::{self as _};` gives error E0432.
Sources: paths.md:244-262, items/use-declarations.md:221-242

## rr-06
Answer: The follow-set rules apply to every possible number of repetitions, counting separators. For a repetition that can match zero times (`*` or `?`), whatever comes after it must be able to follow whatever comes before it. In addition, whatever comes after must be able to follow the repetition's contents, and the contents must be able to follow whatever comes before. If there is a separator, it must be able to follow the contents. With `*` or `+`, the contents must be able to follow themselves. The allowed tokens depend on the fragment type:
- `expr` and `stmt`: only `=>`, `,` or `;`.
- `pat_param`: `=>`, `,`, `=`, `|`, `if` or `in`.
- `pat`: the same as `pat_param` but without `|`. Before the 2021 edition, `pat` could also be followed by `|`.
- `path` and `ty`: `=>`, `,`, `=`, `|`, `;`, `:`, `>`, `>>`, `[`, `{`, `as`, `where`, or a `block` metavariable.
- `vis`: `,`, an identifier other than a non-raw `priv`, any token that can begin a type, or an `ident`, `ty` or `path` metavariable.
- All other fragment types have no restrictions.
Sources: macros-by-example.md:686-724

## rr-07
Answer: No. Inside a proc macro, a negative number like `-1` can be one literal token. When a proc macro emits a negative literal, it is converted into two tokens, `-` and the literal. These may be wrapped in a group with an invisible delimiter (`Delimiter::None`) when that is needed to keep parsing priorities. In `macro_rules` token trees, the minus sign is never part of the literal and is always a separate operator token.
Sources: procedural-macros.md:339-378

## rr-08
Answer: A `loop` with `break` expressions diverges only if every `break` operand diverges, for example `break panic!()` or `break loop {}`. If even one `break` operand does not diverge, the loop does not diverge. Its type is then the least upper bound of the break operands, so it cannot be `!`. A `loop` with no `break` at all always diverges and has type `!`.
Sources: expressions/loop-expr.md:401-445, expressions/loop-expr.md:42-46

## rr-09
Answer: No. `use` paths can import nameable items, enum variants, built-in types, attributes, derive macros and `macro_rules` macros. They cannot import associated items, so a trait's associated constant cannot be imported this way. They also cannot import generic parameters, local variables, paths with `Self`, or tool attributes.
Sources: items/use-declarations.md:91-104

## rr-10
Answer: NOT DOCUMENTED. The documents only say that Rust releases a new version every six weeks and that a matching Reference exists for each version; they do not explain how a crate declares its minimum supported Rust version.
Sources: introduction.md:8-16, crates-and-source-files.md:2-33

## rr-11
Answer: C string literals are only accepted from the 2021 edition on. In earlier editions, `c"hello"` is lexed as two tokens, the identifier `c` and the string `"hello"`, so the older crate does not compile. A character above U+007F, such as `é`, is allowed and is replaced with the bytes of its UTF-8 encoding. For example, `c"æ"`, `c"\u{00E6}"` and `c"\xC3\xA6"` are equivalent.
Sources: tokens.md:381-396

## rr-12
Answer: On ARM Thumb1, the `reg` class covers `r0` to `r7` (constraint code `r`). Two of these cannot be used as operands:
- `r7`: on ARM the frame pointer is either `r7` or `r11`, depending on the target, and the frame pointer cannot be an input or output.
- `r6`: LLVM uses it internally as a base pointer, so it is also unsupported.

LLVM may still sometimes allocate a reserved register for a `reg` operand, so take care if your assembly code uses reserved registers.
Sources: inline-assembly.md:614-615, inline-assembly.md:854-861, inline-assembly.md:887-888

## rr-13
Answer: For a macro, yes, it is an error. Names in imports and macro invocations may not be resolved through a glob import when another candidate exists in an outer scope; the documents' example gives error E0659, "`ambig` is ambiguous". For a constant, no. These ambiguity errors only happen at expansion time. Later in resolution, several candidates for a name are not an error, so the constant resolves to the closest one, the inner glob import (in the example, `AMBIG == 1`).
Sources: names/name-resolution.md:229-230, names/name-resolution.md:284-326

## rr-14
Answer: It does not compile. A variant without a value gets the previous discriminant plus one, which here would be 256. It is an error to leave a discriminant unspecified when the previous one is already the maximum for the discriminant's size, and 255 is the maximum for `u8`.
Sources: items/enumerations.md:180-183, items/enumerations.md:214-230

## rr-15
Answer: NOT DOCUMENTED. Tail calls appear only as the WebAssembly `tail-call` target feature, and the stack guarantees in the documents concern inline assembly only.
Sources: attributes/codegen.md:875-890, inline-assembly.md:1351-1355

## rr-16
Answer: Not as a whole. Mixing a move binding and a `ref` binding in one pattern partially moves the struct, and the struct cannot be used afterwards. In the documents' example, `let Person { name, ref age } = person;` moves `name` out, so using `person` or `person.name` is an error. This applies only if the type cannot be copied.
Sources: patterns.md:342-359

## rr-17
Answer: The return type of `main` must implement the `Termination` trait. Examples include `()`, `!`, and `impl std::process::Termination`. `main` must take no arguments and must not declare trait or lifetime bounds or `where` clauses, so it cannot have generic bounds.
Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:153

## rr-18
Answer: Constants are generally preferred over statics. Choose a static only if one of these applies:
- you are storing a large amount of data;
- you need the single-address property of statics;
- you need interior mutability.
Sources: items/static-items.md:132-138

## rr-19
Answer: No to both. An async block acts like a function boundary. `?` (and `return`) affect the future's output, not the enclosing function: an error from `?` becomes the future's result. `break` and `continue` cannot jump out of an async block, so `break;` inside `async move { }` in a loop is error E0267.
Sources: expressions/block-expr.md:198-213

## rr-20
Answer: NOT DOCUMENTED. `HashMap` and `HashSet` appear only in examples about `use` declarations and closure captures, and nothing describes their iteration order.
Sources: items/use-declarations.md:41-62, types/closure.md:794-814

## rr-21
Answer: No. `no_std` only stops `std` from being linked automatically and makes the standard library prelude use `core` instead. It does not prevent `std` from being linked: writing `extern crate std` in the crate or in one of its dependencies is still valid, and it makes the compiler link `std` into the program.
Sources: names/preludes.md:78-96

## rr-22
Answer: No. Before the 2024 edition, `export_name` may be used without `unsafe`, so plain `#[export_name = "..."]` is allowed in a 2021-edition crate. The attribute is still unsafe in nature, because a custom symbol name can collide with another symbol and cause undefined behavior. The documented form is `#[unsafe(export_name = "...")]`.
Sources: abi.md:159-184

## rr-23
Answer: Put `#[no_link]` on the line `extern crate other_crate;`. This stops the crate from being linked, which is useful when you only need its macros. The attribute may only be applied to an `extern crate` declaration. `rustc` ignores it anywhere else but warns about it, and this may become an error in the future. Only the first `no_link` on a declaration has an effect.
Sources: items/extern-crates.md:64-94

## rr-24
Answer: No. Every closure implements `FnOnce`. A closure that does not move out of its captured variables also implements `FnMut`, and one that neither mutates nor moves out of them also implements `Fn`. A `move` closure can still implement `Fn` or `FnMut`, because which traits a closure gets depends on what it does with the captured values, not on how it captures them.
Sources: types/closure.md:634-645

## rr-25
Answer: It depends on the variants. If the enum itself is `#[non_exhaustive]` but none of its variants are, you can still cast it with `as`. If even one variant is marked `#[non_exhaustive]`, casting an enum defined in another crate is an error.
Sources: attributes/type_system.md:172-200
