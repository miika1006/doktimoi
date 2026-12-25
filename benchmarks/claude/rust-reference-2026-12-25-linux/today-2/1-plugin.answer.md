I've found evidence for all 25 questions. Here are the answers.

## rr-01
Answer: No, not really. With `rustc`, `-C opt-level=0` is the default and turns off LLVM optimizations for the whole crate. `optimize(speed)` and `optimize(size)` do not turn them back on for the function that carries the attribute. `rustc` still applies its own optimizations to that function, except inlining.
Sources: attributes/codegen.md:288-297

## rr-02
Answer: Write `extern "efiapi"`. It is the ABI for UEFI functions and is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: `Send` is an auto trait. A closure implements it only if the types of all its captures do. A closure that captures `T` by shared reference and `U` by value is `Send` only if both `&T` and `U` are `Send`. Since `&T` is `Send` when `T` is `Sync`, this means `T` must be `Sync` and `U` must be `Send`.
Sources: special-types-and-traits.md:158-159, 173-177

## rr-04
Answer: NOT DOCUMENTED. The documents only mention `std::thread::spawn` in the context of panic recovery and say nothing about thread stack size or how to change it.
Sources: panic.md:106-118; items/static-items.md:2-42; inline-assembly.md:1441-1446

## rr-05
Answer: No. `self` as the last segment of a path refers to the entity named by the segment before it, and that segment must resolve to a module, an enumeration or a trait. `type Ty = m::E::self;` works for an enum, but `type Ty = S::self;` for a struct is an error (E0223). Structs also cannot be the parent of `self` in `use`.
Sources: paths.md:235-262; items/use-declarations.md:220-242

## rr-06
Answer: The follow-set rules apply to every possible number of expansions, counting separators:
- If the repetition can match zero times (`*` or `?`), the token after it must be able to follow whatever comes before the repetition.
- Whatever comes after must also be able to follow the repetition's contents, and the contents must be able to follow what comes before.
- If there is a separator, it must be able to follow the contents. If the repetition can repeat (`*` or `+`), the contents must be able to follow themselves.

The restrictions by fragment type are:
- `expr` and `stmt` may only be followed by `=>`, `,` or `;`.
- `pat_param` may only be followed by `=>`, `,`, `=`, `|`, `if` or `in`.
- `pat` may only be followed by `=>`, `,`, `=`, `if` or `in`. Before the 2021 edition it could also be followed by `|`.
- `path` and `ty` may only be followed by `=>`, `,`, `=`, `|`, `;`, `:`, `>`, `>>`, `[`, `{`, `as`, `where`, or a `block` metavariable.
- `vis` may only be followed by `,`, an identifier other than a non-raw `priv`, a token that can begin a type, or an `ident`, `ty` or `path` metavariable.
- All other fragment types have no restrictions.

Sources: macros-by-example.md:689-724

## rr-07
Answer: No. A negative literal emitted from a proc macro is converted into two tokens, the `-` and the literal. When needed to keep parsing priorities, they may be wrapped in a group with implicit (`Delimiter::None`) delimiters. In `macro_rules` token trees, negation is never part of the literal; it is a separate operator token.
Sources: procedural-macros.md:336-345, 370-374

## rr-08
Answer: A `loop` with `break` expressions diverges, and can have type `!`, only if all of the break operands diverge, for example `break loop {}` or `break panic!()`. If any break operand does not diverge, the loop does not diverge. Its type is then the least upper bound of the break operands, for example `i32`, which gives an "expected `!`" error.
Sources: expressions/loop-expr.md:401-447

## rr-09
Answer: No. `use` paths cannot import associated items, which include a trait's associated constants. They also cannot import generic parameters, local variables, paths with `Self` or tool attributes. Enum variants can be imported, but not through a type alias.
Sources: items/use-declarations.md:103-104, 458-470

## rr-10
Answer: NOT DOCUMENTED. The documents only say that Rust has a new release every six weeks and that each Reference version matches a Rust version; they say nothing about declaring a crate's minimum supported Rust version.
Sources: introduction.md:10-16; crates-and-source-files.md:23-24

## rr-11
Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions `c""` is lexed as `c ""`, which is why the older crate fails. A C string literal may contain Unicode characters above U+007F, such as é. Each such character is replaced with the bytes of its UTF-8 encoding. The result is a `CStr` with a null byte appended.
Sources: tokens.md:381-396; expressions/literal-expr.md:328-337

## rr-12
Answer: On ARM Thumb1, the `reg` class covers `r0` to `r7` (LLVM constraint `r`). Two of these cannot be used as operands:
- `r7`: on ARM the frame pointer is either `r7` or `r11` depending on the target, and the frame pointer cannot be an input or output.
- `r6`: LLVM uses it internally as a base pointer.

LLVM may still pick a reserved register for a `reg` operand, so assembly that uses these registers should be careful.
Sources: inline-assembly.md:616-617, 850-861, 878-889

## rr-13
Answer: For a macro, yes: it is ambiguous (error E0659) when an inner glob import and an outer import provide the same macro name. That ambiguity error only applies during expansion-time resolution. For a constant it is not an error: the closest candidate wins, so the glob import in the inner block is used (`AMBIG == 1` in the example).
Sources: names/name-resolution.md:284-326

## rr-14
Answer: It fails to compile. The next variant would implicitly get 256, which overflows `u8`.
Sources: items/enumerations.md:217-230

## rr-15
Answer: NOT DOCUMENTED. The documents only mention tail calls as the WebAssembly `tail-call` target feature and do not say that recursive calls in tail position reuse stack space.
Sources: attributes/codegen.md:871-890; inline-assembly.md:1351-1358

## rr-16
Answer: Not as a whole. Mixing move bindings and `ref` bindings in one pattern partially moves the value. You can no longer use the struct as a whole, or the moved field. In the example, `person` and `person.name` give errors. This only applies if the moved field's type is not `Copy`.
Sources: patterns.md:345-358

## rr-17
Answer: `main` must take no arguments, and its return type must implement the `Termination` trait. It must not declare trait or lifetime bounds or have a `where` clause, so generic bounds are not allowed.
Sources: crate-and-source-files.md is named crates-and-source-files.md:56-60; special-types-and-traits.md:153

## rr-18
Answer: Constants should generally be preferred. Use a static only if you store large amounts of data, need the single-address property of statics, or need interior mutability.
Sources: items/static-items.md:134-138

## rr-19
Answer: No. An async block acts like a function boundary. `?` and `return` inside it affect the future's output, not the enclosing function: the error becomes the future's result. `break` and `continue` cannot leave an async block at all; `break` inside one is error E0267.
Sources: expressions/block-expr.md:198-213

## rr-20
Answer: NOT DOCUMENTED. The documents only use `HashMap` as an example in `use` declarations and say nothing about its iteration order.
Sources: items/use-declarations.md:41-62, 165-171

## rr-21
Answer: No. `no_std` does not prevent the standard library from being linked. Writing `extern crate std` is still valid in your crate or in any dependency, and that links `std` into the program. `no_std` swaps the `std` prelude for the `core` prelude. A `no_std` binary, dylib, cdylib or staticlib needs its own panic handler.
Sources: names/preludes.md:92-108; panic.md:84-85

## rr-22
Answer: No. Before the 2024 edition, `export_name` may be used without `unsafe`, so plain `#[export_name = "..."]` works in 2021. The attribute is still unsafe in nature, because a custom symbol name can collide with another symbol and cause undefined behavior. The `#[unsafe(export_name = "...")]` form is shown as the syntax.
Sources: abi.md:161-183

## rr-23
Answer: Put `#[no_link]` on the `extern crate` item. It prevents linking the crate, which is useful when only its macros are needed. The documents describe it only as applicable to an `extern crate` item and do not say what happens if it is placed elsewhere.
Sources: items/extern-crates.md:66-82; attributes.md:243

## rr-24
Answer: No. All closures implement `FnOnce`. A closure also implements `FnMut` if it does not move out of captured variables, and `Fn` if it also does not mutate them. A `move` closure can still implement `Fn` or `FnMut`, because the traits depend on what the closure does with the captured values, not on how it captures them.
Sources: types/closure.md:634-645

## rr-25
Answer: Yes, if no variant is marked non-exhaustive: an enum that is `#[non_exhaustive]` as a whole can still be cast with `as`. If even one variant has `#[non_exhaustive]`, casting it in another crate is an error.
Sources: attributes/type_system.md:170-200