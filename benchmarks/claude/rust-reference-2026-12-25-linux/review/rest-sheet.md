# Blind review of the rest

## rr-01

**Question:** I put #[optimize(speed)] on one hot function, but our dev build runs with the default optimization level. Does that function get optimized?

**Reference answer:** No, not by LLVM: with opt-level 0, the default, LLVM optimizations are off for the whole crate and the attribute does not turn them on. rustc's own optimizations other than inlining still apply.

### C-33e86a

> Answer: Not with rustc at the default optimization level. `#[optimize(speed)]` only hints that the function should be optimized for faster execution, even at the cost of code size, and the compiler may ignore it. With rustc, `-C opt-level=0` (the default) turns off LLVM optimizations for the whole crate, and `optimize(speed)` does not turn them back on for the marked function. rustc still applies its own optimizations to that function, except inlining.
> Sources: attributes/codegen.md:271-297, attributes/codegen.md:353-361

### C-3546d5

> Answer: No. `optimize(speed)` is only a hint, and the compiler may ignore it. With rustc, the default `-C opt-level=0` turns off LLVM optimizations for the whole crate, and `optimize(size)` or `optimize(speed)` does not turn them back on for the marked function. rustc still applies its own optimizations to that function, except inlining.
> Sources: attributes/codegen.md:271-297, attributes/codegen.md:356-361

### C-381a46

> Answer: Not in the way you want. With rustc, `-C opt-level=0` (the default) turns off LLVM optimizations for the whole crate, and `optimize(speed)` (or `optimize(size)`) does not turn them back on for the function that has the attribute. rustc still applies its own optimizations to that function, except inlining. The attribute only suggests an optimization goal.
> Sources: attributes/codegen.md:288-297; attributes.md:258

### C-3960ab

> Answer: No, not really. With `rustc`, `-C opt-level=0` is the default and turns off LLVM optimizations for the whole crate. `optimize(speed)` and `optimize(size)` do not turn them back on for the function that carries the attribute. `rustc` still applies its own optimizations to that function, except inlining.
> Sources: attributes/codegen.md:288-297

### C-424d35

> Answer: For `rustc`, no LLVM optimization happens. `-C opt-level=0` is the default, and it turns off LLVM optimizations for the whole crate. `optimize(speed)` and `optimize(size)` do not turn them back on for the function that carries the attribute. `rustc` still applies its own optimizations to that function, except inlining.
> Sources: attributes/codegen.md:288-297

### C-77f92d

> Answer: No, not by the attribute. For `rustc`, the default `-C opt-level=0` turns off LLVM optimizations for the whole crate, and `optimize(speed)` (or `optimize(size)`) does not turn them back on for the attributed function. `rustc` still applies its own optimizations to that function, except inlining.
> Sources: attributes/codegen.md:288-291

### C-7d74ce

> Answer: Not necessarily. With rustc's default `-C opt-level=0`, LLVM optimizations are turned off for the whole crate, and `optimize(speed)` (or `optimize(size)`) does not turn them back on for the function. rustc still applies its own optimizations to that function, except inlining.
> Sources: attributes/codegen.md:288-297

### C-cab662

> Answer: Not by LLVM. For `rustc`, `-C opt-level=0` (the default) turns off LLVM optimizations for the whole crate, and `optimize(speed)` does not turn them back on for the function it is on. `rustc` still applies its own optimizations to that function, except inlining. In every form the attribute is only a hint, and the compiler may ignore it.
> Sources: attributes/codegen.md:271-297, attributes/codegen.md:356-361

### C-db1f8d

> Answer: Not by LLVM. For `rustc`, `-C opt-level=0` is the default. It turns off LLVM optimizations for the whole crate, and `optimize(speed)` (or `optimize(size)`) does not turn them back on for the marked function. `rustc` still applies its own optimizations to that function, except inlining. In every form the attribute is only a hint, and the compiler may ignore it.
> Sources: attributes/codegen.md:288-290, attributes/codegen.md:356-361

### C-dbf44c

> Answer: No, not in practice. `#[optimize(speed)]` is only a hint, and the compiler may ignore it. For `rustc`, the default `-C opt-level=0` turns off LLVM optimizations for the whole crate, and neither `optimize(speed)` nor `optimize(size)` turns them back on for the marked function. `rustc` still applies its own optimizations to that function, except inlining.
> Sources: attributes/codegen.md:271-297, attributes/codegen.md:356-361

## rr-02

**Question:** Our UEFI firmware calls back into Rust. Which calling convention string do I write on that function, and on which processors is it available?

**Reference answer:** "efiapi", only on x86 and ARM targets, 32-bit and 64-bit.

### C-0991fb

> Answer: Write `extern "efiapi"`, the ABI used for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
> Sources: items/external-blocks.md:446-448

### C-1fd632

> Answer: Write `extern "efiapi"`, the ABI used for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
> Sources: items/external-blocks.md:446-448

### C-308de7

> Answer: Write `extern "efiapi"` (listed as `unsafe extern "efiapi"` for external blocks). It is the ABI used for UEFI functions and is only available on x86 and ARM targets, both 32-bit and 64-bit.
> Sources: items/external-blocks.md:446-448

### C-740325

> Answer: Write `unsafe extern "efiapi"`, the ABI used for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
> Sources: items/external-blocks.md:446-448

### C-b19f7d

> Answer: Write `extern "efiapi"` (declared as `unsafe extern "efiapi"` in an external block). It is the ABI for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
> Sources: items/external-blocks.md:446-448

### C-bc952c

> Answer: Write `"efiapi"` (for example `extern "efiapi" fn …`); it is the ABI used for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
> Sources: items/external-blocks.md:447-448

### C-bec7f7

> Answer: Write `extern "efiapi"` (in an extern block it is `unsafe extern "efiapi"`). This is the ABI for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
> Sources: items/external-blocks.md:446-448

### C-cd2699

> Answer: Write `extern "efiapi"`, the ABI used for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
> Sources: items/external-blocks.md:446-448

### C-ddc61a

> Answer: Write `extern "efiapi"`. It is the ABI used for UEFI functions and is only available on x86 and ARM targets, both 32-bit and 64-bit.
> Sources: items/external-blocks.md:446-448

### C-e88925

> Answer: Write `extern "efiapi"`. It is the ABI for UEFI functions and is only available on x86 and ARM targets, both 32-bit and 64-bit.
> Sources: items/external-blocks.md:446-448

## rr-04

**Question:** How large is the stack of a new thread by default, and how do I make it larger?

**Reference answer:** Not documented: the reference covers the language, not std::thread, and never mentions the size of a stack.

### C-1bfa2d

> Answer: NOT DOCUMENTED. The documents mention `std::thread::spawn` only for how it recovers from panics, and say nothing about the stack size of a thread or how to change it.
> Sources: panic.md:115-118; types/closure.md:818-819

### C-2242d7

> Answer: NOT DOCUMENTED. The documents mention `std::thread::spawn` only in connection with panic recovery and say nothing about thread stack size.
> Sources: panic.md:115-118; inline-assembly.md:1441-1446

### C-244cc9

> Answer: NOT DOCUMENTED. The documents only mention `std::thread::spawn` in passing (panic recovery, and `move` closures used to spawn threads); they say nothing about the default thread stack size or how to change it.
> Sources: panic.md:115-118; types/closure.md:818-819; inline-assembly.md:1441-1446

### C-50e333

> Answer: NOT DOCUMENTED. The documents mention `std::thread::spawn` only for panic recovery and `move` closures, and say nothing about thread stack sizes.
> Sources: panic.md:115-118; types/closure.md:818-819

### C-622947

> Answer: NOT DOCUMENTED. The documents mention `std::thread::spawn` only for panic recovery in a spawned thread and say nothing about thread stack sizes.
> Sources: panic.md:115-118, types/closure.md:818-819

### C-6a3018

> Answer: NOT DOCUMENTED. The documents only mention `std::thread::spawn` in passing, as a way to recover from panics; they give no default thread stack size and no way to change it.
> Sources: panic.md:106-118, inline-assembly.md:1351-1355

### C-7ae067

> Answer: NOT DOCUMENTED. The documents only mention `std::thread::spawn` as a way to recover from panics and say that `move` closures are often used to spawn threads; they say nothing about stack size.
> Sources: panic.md:115-118, types/closure.md:818-819

### C-96746c

> Answer: NOT DOCUMENTED. The documents only touch on stacks in inline-assembly rules, such as avoiding stack overflow and the stack pointer; they do not give a default thread stack size or a way to change it.
> Sources: inline-assembly.md:1351-1355, inline-assembly.md:1441-1446

### C-ca5f59

> Answer: NOT DOCUMENTED. The documents mention `std::thread::spawn` only as a way to recover from panics and as a reason to use `move` closures; they say nothing about thread stack size.
> Sources: panic.md:115-118, types/closure.md:818-819

### C-f5d334

> Answer: NOT DOCUMENTED. The documents only mention `std::thread::spawn` in the context of panic recovery and say nothing about thread stack size or how to change it.
> Sources: panic.md:106-118; items/static-items.md:2-42; inline-assembly.md:1441-1446

## rr-05

**Question:** Can I write MyStruct::self where a type is expected, the way it works for an enum?

**Reference answer:** No. What comes before the trailing self must be a module, an enumeration or a trait; for a struct it is an error (E0223).

### C-22caca

> Answer: No. A struct cannot be the parent of `self`, so `type Ty = S::self;` is an error (E0223). Only modules, enumerations (`m::E::self`) and traits can come before `self`. The same rule applies in `use`: `use S::{self as _};` is an error.
> Sources: paths.md:244-262, items/use-declarations.md:221-240

### C-334aa2

> Answer: No. When `self` is the last segment of a path, the segment before it must be a module, an enumeration or a trait. `type Ty = S::self;` for a struct `S` is an error (E0223). `use S::{self}` is also an error for a struct.
> Sources: paths.md:233-262; items/use-declarations.md:235-239

### C-49be82

> Answer: No. When `self` is the last segment of a path, the segment before it must be a module, an enumeration or a trait. `type Ty = m::E::self;` is allowed for an enum, but `S::self` for a struct is an error (E0223). The same rule applies in `use` (`use S::{self as _}` is error E0432).
> Sources: paths.md:238-262, items/use-declarations.md:224-237

### C-49f253

> Answer: No. Enumerations, modules and traits can be the parent of a trailing `self` (for example `type Ty = m::E::self;` is OK). Structs cannot: `type Ty = S::self;` is an error (E0223). In `use` brace syntax, the path before `self` must likewise be a module, enumeration or trait.
> Sources: paths.md:244-262, items/use-declarations.md:221-222

### C-b4772c

> Answer: No. When `self` is the last segment of a path, the segment before it must resolve to a module, an enumeration or a trait. `type Ty = m::E::self;` works for an enum, but `S::self` for a struct is an error (E0223). The same rule applies to `self` in `use` declarations.
> Sources: paths.md:233-262; items/use-declarations.md:212-222

### C-bfce8b

> Answer: No. When `self` is the last segment of a path, the segment before it must resolve to a module, an enumeration or a trait. `S::self` on a struct is an error (E0223, "Structs cannot be parents of `self`"). `m::E::self` on an enum is fine.
> Sources: paths.md:237-265

### C-dd27d4

> Answer: No. `self` as the last segment of a path refers to the entity named by the segment before it, and that segment must resolve to a module, an enumeration or a trait. `type Ty = m::E::self;` works for an enum, but `type Ty = S::self;` for a struct is an error (E0223). Structs also cannot be the parent of `self` in `use`.
> Sources: paths.md:235-262; items/use-declarations.md:220-242

### C-dfe27d

> Answer: No. When `self` is the last segment of a path, the path before it must resolve to a module, an enumeration or a trait. `type Ty = m::E::self;` is fine for an enum, but `S::self` for a struct is an error (E0223).
> Sources: paths.md:233-260

### C-ee28aa

> Answer: No. A struct cannot be the parent of `self`, so `type Ty = S::self;` gives error E0223. Enumerations, modules and traits can be parents of `self`, for example `m::E::self`.
> Sources: paths.md:244-262

### C-f45217

> Answer: No. When `self` is the last segment of a path, the segment before it must resolve to a module, an enumeration or a trait. So `m::E::self` is accepted as a type, but `S::self` for a struct is an error (E0223). The same rule applies in `use` declarations: `use S::{self}` gives error E0432.
> Sources: paths.md:233-260, items/use-declarations.md:214-237

## rr-06

**Question:** In a macro_rules pattern I have a repetition that may match nothing, followed by another token. Which rules does the token after it have to meet?

**Reference answer:** It must be able to follow the contents of the repetition, and, since the repetition can match zero times, also whatever comes before the repetition.

### C-0eb788

> Answer: If the repetition can match zero times (`*` or `?`), whatever comes after it must be able to follow whatever comes before it. On top of that, the usual rules apply. Any token that follows a nonterminal matched by a metavariable must be one that is allowed after that kind of fragment. If the repetition has a separator, the separator must be able to follow the contents of the repetition.
> Sources: macros-by-example.md:684-724

### C-3488c9

> Answer: The follow-set rules apply to every possible number of expansions, including separators. Because the repetition can match zero times (`*` or `?`), the token after it must be able to follow whatever comes before the repetition. It must also be able to follow the contents of the repetition. If there is a separator, the separator must be able to follow the contents. If the repetition can repeat (`*` or `+`), the contents must be able to follow themselves.
> Sources: macros-by-example.md:716-724

### C-3afbe2

> Answer: The follow-set rules apply to every possible number of expansions. If the repetition can match zero times (`*` or `?`), the token after it must be able to follow whatever comes before the repetition. It must also be able to follow the repetition's contents. A separator, if any, must be able to follow the contents, and with `*` or `+` the contents must be able to follow themselves. What may follow each fragment depends on its kind: `expr` and `stmt` allow only `=>`, `,` or `;`, while `pat`, `path`, `ty` and `vis` each have their own lists.
> Sources: macros-by-example.md:684-723

### C-4f29a3

> Answer: The follow-set rules apply to every possible number of expansions, counting separators:
> - If the repetition can match zero times (`*` or `?`), the token after it must be able to follow whatever comes before the repetition.
> - Whatever comes after must also be able to follow the repetition's contents, and the contents must be able to follow what comes before.
> - If there is a separator, it must be able to follow the contents. If the repetition can repeat (`*` or `+`), the contents must be able to follow themselves.
> 
> The restrictions by fragment type are:
> - `expr` and `stmt` may only be followed by `=>`, `,` or `;`.
> - `pat_param` may only be followed by `=>`, `,`, `=`, `|`, `if` or `in`.
> - `pat` may only be followed by `=>`, `,`, `=`, `if` or `in`. Before the 2021 edition it could also be followed by `|`.
> - `path` and `ty` may only be followed by `=>`, `,`, `=`, `|`, `;`, `:`, `>`, `>>`, `[`, `{`, `as`, `where`, or a `block` metavariable.
> - `vis` may only be followed by `,`, an identifier other than a non-raw `priv`, a token that can begin a type, or an `ident`, `ty` or `path` metavariable.
> - All other fragment types have no restrictions.
> 
> Sources: macros-by-example.md:689-724

### C-6f5388

> Answer: The follow-set rules apply to every possible number of expansions, separators included. Because the repetition can match zero times (`*` or `?`), the token after it must be able to follow whatever comes before the repetition. It must also be able to follow the repetition's contents. In addition:
> - The contents must be able to follow what comes before.
> - If there is a separator, it must be able to follow the contents.
> - With `*` or `+`, the contents must be able to follow themselves.
> 
> The per-fragment rules also apply. For example, `pat` may only be followed by `=>`, `,`, `=`, `if` or `in`; `path`/`ty` and `vis` have their own lists; other fragments have no restriction.
> Sources: macros-by-example.md:700-722

### C-9b8874

> Answer: The rules apply to every possible number of expansions. Because the repetition can match zero times (`*` or `?`), the token after it must be able to follow whatever comes before the repetition. It must also be able to follow the contents of the repetition. On top of that, the contents must be able to follow what comes before; with `*` or `+` they must be able to follow themselves; and if there is a separator, it must be able to follow the contents.
> Sources: macros-by-example.md:716-724

### C-a99984

> Answer: If the repetition can match zero times (`*` or `?`), whatever comes after it must be able to follow whatever comes before it. It must also be able to follow the contents of the repetition. In addition, a separator must be able to follow the contents, and with `*` or `+` the contents must be able to follow themselves. These rules apply to every possible number of expansions.
> Sources: macros-by-example.md:716-724, macros-by-example.md:689-690

### C-eefac3

> Answer: If a repetition can match zero times (`*` or `?`), whatever comes after it must be able to follow whatever comes before it. The token after it must also be able to follow the contents of the repetition. If the repetition has a separator, that separator must be able to follow the contents too. Each fragment specifier also has its own follow-set limits; for example, `expr` and `stmt` may only be followed by `=>`, `,` or `;`. The full details are in the formal specification appendix.
> Sources: macros-by-example.md:694-695, 719-724; macro-ambiguity.md:8-39

### C-f210df

> Answer: The follow-set rules apply to every possible number of expansions. Whatever comes after the repetition must be able to follow the contents of the repetition, and the contents must be able to follow whatever comes before. If the repetition can match zero times (`*` or `?`), whatever comes after must also be able to follow whatever comes before the repetition. If there is a separator, it must be able to follow the contents. With `*` or `+`, the contents must also be able to follow themselves.
> Sources: macros-by-example.md:716-724

### C-ffd7d3

> Answer: If a repetition can match zero times (`*` or `?`), whatever comes after it must be able to follow whatever comes before it. The token must also meet the normal follow-set rules for the repetition's contents. If the repetition has a separator, that separator must be able to follow the contents. For example, `expr` and `stmt` may only be followed by `=>`, `,` or `;`.
> Sources: macros-by-example.md:694-695, 719-722

## rr-07

**Question:** My procedural macro outputs the literal -1. Does the code that receives it see a single token?

**Reference answer:** No, two: the minus sign and the literal, possibly wrapped in a group with implicit delimiters (Delimiter::None) when that is needed to keep parsing priorities.

### C-2a870f

> Answer: No. A negative literal emitted from a proc macro is converted into two tokens, the `-` and the literal. When needed to keep parsing priorities, they may be wrapped in a group with implicit (`Delimiter::None`) delimiters. In `macro_rules` token trees, negation is never part of the literal; it is a separate operator token.
> Sources: procedural-macros.md:336-345, 370-374

### C-5b225c

> Answer: No. A negative literal emitted from a proc macro is converted into two tokens, `-` and the literal. They may be wrapped in a group with implicit (`None`) delimiters when needed to keep the parsing priority. In `macro_rules` tokens, the negation is never part of the literal; it is a separate operator token.
> Sources: procedural-macros.md:344-345, 372-376

### C-6641ee

> Answer: Not necessarily. Inside a proc macro, negation can be part of an integer or float literal. But when a proc macro emits a negative literal, it is converted into two tokens, `-` and the literal, possibly wrapped in a group with an invisible delimiter (`Delimiter::None`) to keep parsing priorities. In `macro_rules`, `-1` is never one literal token; `-` is a separate operator token.
> Sources: procedural-macros.md:339-356, procedural-macros.md:363-374

### C-7b4089

> Answer: No. Inside a procedural macro, `-1` can be a single integer literal token. When a proc macro emits a negative literal, it is converted into two tokens, the `-` and the literal. These may be wrapped in a `Group` with implicit delimiters (`Delimiter::None`) when that is needed to keep parsing priorities. In `macro_rules` token trees, the negation is never part of the literal.
> Sources: procedural-macros.md:340-356, procedural-macros.md:370-374

### C-816751

> Answer: No. A negative literal emitted from a proc macro is converted into two tokens, the `-` and the literal. When needed to keep parsing priority, they may be wrapped in a group with implicit delimiters (`Delimiter::None`). In `macro_rules` token trees, negation is never part of a literal token either; it is a separate operator token.
> Sources: procedural-macros.md:336-345, 370-374

### C-85417e

> Answer: No. Inside a procedural macro, negation is allowed as part of an integer or float literal. But when a proc macro emits a negative literal, it is converted into two tokens, the `-` and the literal. These may be wrapped in a group with an implicit (`None`) delimiter when needed to preserve parsing priority. In `macro_rules` token trees, `-1` is never one literal token either; the minus is a separate operator token.
> Sources: procedural-macros.md:338-375

### C-ac1d1e

> Answer: Not as a single token. Proc-macro token trees do allow negation as part of integer and float literals. But when tokens are emitted from a proc macro, negative literals are converted into two tokens, `-` and the literal. These may be wrapped in a group with invisible delimiters (`Delimiter::None`) where that is needed to keep parsing priority. In `macro_rules`, `-1` is also never one literal token; the `-` is a separate operator token.
> Sources: procedural-macros.md:334-375

### C-b88b00

> Answer: No. Negative literals emitted from a proc macro are converted into two tokens, the `-` and the literal. If needed to preserve parsing priority, they may be wrapped in a group with implicit delimiters (`Delimiter::None`). In `macro_rules` token trees, negation is likewise never part of the literal token; it is a separate operator token.
> Sources: procedural-macros.md:336-345; procedural-macros.md:358-375

### C-f57f0d

> Answer: No. Inside proc-macro token trees, the negation in `-1` counts as part of the integer literal. When a proc macro emits a negative literal, it is converted into two tokens, `-` and the literal. These may be wrapped in a group with invisible delimiters (`Delimiter::None`) when that is needed to keep parsing priorities. In `macro_rules`, negation is never part of a literal token; it is a separate operator token.
> Sources: procedural-macros.md:339-347, procedural-macros.md:350-356, procedural-macros.md:370-374

## rr-08

**Question:** When does a loop that contains break statements with values still count as never finishing, so that its type can be `!`?

**Reference answer:** Only when every break operand itself diverges; one operand that does not is enough to make the loop not diverge.

### C-b3c367

> Answer: Only when every `break` operand diverges. A `loop` with `break` expressions does not diverge if any break operand does not diverge. If all break operands diverge (for example `break loop {}` or `break panic!()`), the loop diverges and can have type `!`. With one non-diverging operand such as `break 123i32`, the loop has type `i32`, and expecting `!` gives an error. The loop's type is the least upper bound of all break operands. A `loop` with no `break` at all always diverges and has type `!`.
> Sources: expressions/loop-expr.md:401-447, expressions/loop-expr.md:44-48

## rr-10

**Question:** How do I state the oldest Rust version that my crate supports?

**Reference answer:** Not documented: the reference describes editions, but no setting for a minimum compiler version. It refers to the Cargo book for Cargo.

### C-0d16a2

> Answer: NOT DOCUMENTED. The documents only say that Rust has a new release every six weeks and how to find the Reference for older versions; they do not cover declaring a minimum supported version.
> Sources: introduction.md:8-16

### C-3e8423

> Answer: NOT DOCUMENTED. The documents only say that Rust has a new release every six weeks and how to find older versions of the Reference; they say nothing on declaring a crate's minimum supported Rust version.
> Sources: introduction.md:8-16, crates-and-source-files.md:2-33

### C-55a5ca

> Answer: NOT DOCUMENTED. The documents only say that Rust has a new release every six weeks, and that older versions of this Reference are available by putting the version number in the URL.
> Sources: introduction.md:10-16

### C-605e66

> Answer: NOT DOCUMENTED. The documents only say that Rust releases every six weeks and that older versions of the Reference can be found by version number.
> Sources: introduction.md:10-16

### C-67d0c5

> Answer: NOT DOCUMENTED. The documents only say that Rust has a new release every six weeks and that versioned copies of the reference exist; they do not say how a crate declares the oldest Rust version it supports.
> Sources: introduction.md:10-16; types/numeric.md:5-29

### C-8892e5

> Answer: NOT DOCUMENTED. The documents only describe the six-week release cycle and where to find older versions of the Reference; they never explain how to declare a minimum supported Rust version.
> Sources: introduction.md:10-16

### C-bd0972

> Answer: NOT DOCUMENTED. The documents only say that Rust has a new release every six weeks and that each Reference version matches a Rust version; they say nothing about declaring a crate's minimum supported Rust version.
> Sources: introduction.md:10-16; crates-and-source-files.md:23-24

### C-c1654f

> Answer: NOT DOCUMENTED. The documents only say that Rust has a new release every six weeks, starting with 1.0.0, and where to find older versions of the Reference; there is nothing on declaring a minimum supported Rust version.
> Sources: introduction.md:8-16, crates-and-source-files.md:2-33

### C-c60154

> Answer: NOT DOCUMENTED. The documents only say that Rust has a release every six weeks and that a Reference for older versions sits at a versioned URL; they do not explain how to declare a crate's minimum supported Rust version.
> Sources: introduction.md:10-16; macros-by-example.md:680-683

### C-c691b7

> Answer: NOT DOCUMENTED. The documents only say that Rust releases every six weeks and that older versions of the reference are at versioned URLs; they say nothing about declaring a minimum supported Rust version.
> Sources: introduction.md:10-16

## rr-11

**Question:** A colleague's older crate does not compile when I write c"hello" in it. Why, and what happens to an é inside such a literal?

**Reference answer:** C string literals need the 2021 edition or later; in earlier ones c"" is lexed as c followed by "". A character above U+007F such as é is stored as its UTF-8 bytes.

### C-0143a3

> Answer: C string literals are only accepted in the 2021 edition or later. In older editions, `c"hello"` is lexed as the separate tokens `c ""`. A character above U+007F, such as é, is allowed in a C string literal and is replaced by the bytes of its UTF-8 encoding. A C string itself has no defined encoding.
> Sources: tokens.md:381-396

### C-021893

> Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions `c""` is lexed as `c ""`, which is why the older crate fails. A C string literal may contain Unicode characters above U+007F, such as é. Each such character is replaced with the bytes of its UTF-8 encoding. The result is a `CStr` with a null byte appended.
> Sources: tokens.md:381-396; expressions/literal-expr.md:328-337

### C-3653d4

> Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions, `c"hello"` is lexed as the identifier `c` followed by the string `"hello"`, so it does not compile. A C string may contain Unicode characters above U+007F. Such a character, like `é`, is replaced with the bytes of its UTF-8 encoding (just as `c"æ"` equals `c"\xC3\xA6"`).
> Sources: tokens.md:381-396

### C-47f6b8

> Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions, `c"hello"` is lexed as `c ""`, that is, an identifier `c` followed by a string. A character above U+007F, such as é, is replaced by the bytes of its UTF-8 representation. C strings have no defined encoding, so é becomes the bytes 0xC3 0xA9 (my own working, since the documents' example uses `c"æ"` = `c"\xC3\xA6"`).
> Sources: tokens.md:381-396

### C-4f3b5e

> Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions `c""` is lexed as `c ""`, so `c"hello"` fails in an older-edition crate. A C string has no defined encoding, but the literal may contain Unicode characters above U+007F. Such a character, for example é, is replaced by the bytes of its UTF-8 representation.
> Sources: tokens.md:381-396

### C-7206a0

> Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions, `c"hello"` is lexed as two tokens, `c` and `"hello"`. Characters above U+007F, such as `é`, are allowed and are replaced by the bytes of their UTF-8 encoding. For example, `c"æ"`, `c"\u{00E6}"` and `c"\xC3\xA6"` are equivalent.
> Sources: tokens.md:381-396

### C-7363fc

> Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions, `c"hello"` is lexed as two tokens: `c` followed by `""`. A C string literal may contain Unicode characters above U+007F. Such a character is replaced by the bytes of its UTF-8 encoding, so `é` becomes its two UTF-8 bytes; the documents' example is `c"æ"` = `c"\xC3\xA6"`.
> Sources: tokens.md:381-396, expressions/literal-expr.md:320-324

### C-7c044a

> Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions, `c""` is lexed as the two tokens `c ""`, so the crate is probably on an older edition. A character above U+007F, such as é, is replaced by the bytes of its UTF-8 representation, because a C string holds bytes with no defined encoding.
> Sources: tokens.md:381-396

### C-e5dd0e

> Answer: C string literals are accepted only in the 2021 edition or later. In earlier editions, `c"hello"` is lexed as two tokens, `c` and `"hello"`. A C string has no defined encoding, but the literal may contain Unicode characters above U+007F. These are replaced with the bytes of their UTF-8 encoding, so `é` becomes its UTF-8 bytes. The documents' example is `c"æ"`, which equals `c"\xC3\xA6"`.
> Sources: tokens.md:381-396

### C-feb328

> Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions, `c"hello"` is lexed as the two tokens `c` and `"hello"`, so your colleague's crate is presumably on an older edition (my inference). A character above U+007F, such as `é`, is allowed and is replaced by the bytes of its UTF-8 encoding. For example, `c"æ"`, `c"\u{00E6}"` and `c"\xC3\xA6"` are equivalent.
> Sources: tokens.md:381-396

## rr-12

**Question:** For inline assembly on a Thumb1 target, which registers can the general register class give me, and is there one of them I can't name as an operand?

**Reference answer:** r0 to r7. r7 cannot be used as an input or output where it is the target's frame pointer (on ARM that is r7 or r11, depending on the target).

### C-0cabf6

> Answer: On ARM Thumb1, the `reg` class covers `r0` to `r7` (LLVM constraint `r`). Two of these cannot be used as explicit operands:
> - `r7`: on ARM the frame pointer is `r7` or `r11`, depending on the target, and the frame pointer cannot be an input or output.
> - `r6`: LLVM uses it internally as a base pointer.
> 
> The frame pointer and base pointer are reserved for LLVM. Even so, LLVM may sometimes allocate them for `reg` operands, so assembly that uses them must be careful.
> Sources: inline-assembly.md:616-617, inline-assembly.md:854-859, inline-assembly.md:886-887

### C-3810d3

> Answer: On ARM Thumb1, the `reg` class covers `r0` to `r7` (LLVM constraint `r`). Two of these cannot be used as operands:
> - `r7`: on ARM the frame pointer is either `r7` or `r11` depending on the target, and the frame pointer cannot be an input or output.
> - `r6`: LLVM uses it internally as a base pointer.
> 
> LLVM may still pick a reserved register for a `reg` operand, so assembly that uses these registers should be careful.
> Sources: inline-assembly.md:616-617, 850-861, 878-889

### C-534cf1

> Answer: On ARM (Thumb1), the `reg` class covers `r[0-7]` (constraint code `r`). You cannot name `r7` as an operand when it is the frame pointer: on ARM the frame pointer is `r7` or `r11` depending on the target, and it cannot be used as an input or output. Also, `r6` is unsupported because LLVM uses it internally as a base pointer. LLVM may still allocate reserved registers for `reg` operands.
> Sources: inline-assembly.md:613-615, inline-assembly.md:854-860, inline-assembly.md:886-887

### C-737de8

> Answer: On ARM Thumb1, the `reg` class covers `r0`–`r7` (LLVM constraint `r`). Two of these cannot be used as input or output operands:
> - **`r7`:** on ARM the frame pointer is either `r7` or `r11`, depending on the target, and the frame pointer cannot be used.
> - **`r6`:** LLVM uses it internally as a "base pointer" for functions with complex stack frames.
> Sources: inline-assembly.md:614-615, inline-assembly.md:850-859

### C-9ffc5a

> Answer: On Thumb1, the `reg` class gives `r0`–`r7` (constraint code `r`). `r7` may be unusable: on ARM the frame pointer is either `r7` or `r11` depending on the target, and it cannot be an input or output. `r6` is also off limits, because LLVM uses it as a base pointer for functions with complex stack frames.
> Sources: inline-assembly.md:614-615, 852-860

### C-a41c3a

> Answer: On Thumb1, the `reg` class covers `r0` to `r7` (constraint code `r`). Some of these can't be used as input or output operands:
> - `r7`: on ARM the frame pointer is `r7` or `r11`, depending on the target, and the frame pointer can't be an operand.
> - `r6`: LLVM uses it internally as the base pointer.
> 
> Sources: inline-assembly.md:614-615, 850-859

### C-a8d93d

> Answer: On ARM Thumb1, the `reg` class covers `r[0-7]` (LLVM constraint `r`). On ARM the frame pointer is `r7` or `r11`, depending on the target, and it cannot be used as an input or output operand. The frame and base pointer registers are reserved for LLVM. You cannot name them explicitly, but LLVM may sometimes allocate one for a `reg` operand.
> Sources: inline-assembly.md:615-616, 854-858, 878-888

### C-ca1aff

> Answer: On Thumb1, the `reg` class covers `r0` to `r7` (LLVM constraint `r`). On ARM, the frame pointer is either `r7` or `r11` depending on the target, and it cannot be used as an input or output operand. So `r7` can be the one you can't name. The documents also list `r6` on ARM as unusable, because LLVM uses it internally as a base pointer for functions with complex stack frames.
> Sources: inline-assembly.md:614-615, inline-assembly.md:854-861

### C-f82ba7

> Answer: On ARM Thumb1, the `reg` class covers `r0` to `r7` (LLVM constraint `r`). Of these you cannot name `r7` as an operand when it is the frame pointer. On ARM the frame pointer is `r7` or `r11` depending on the target, and it cannot be used as an input or output. The table also lists `r6` as unsupported on ARM, because LLVM uses it internally as a base pointer.
> Sources: inline-assembly.md:614-615; inline-assembly.md:856-859

### C-f89d5f

> Answer: On Thumb1, the `reg` class covers `r[0-7]`. Two of these cannot be used as input or output operands:
> - **`r7`:** on ARM the frame pointer is either `r7` or `r11` depending on the target, and the frame pointer is never allowed as an operand.
> - **`r6`:** LLVM uses it internally as a base pointer.
> 
> Both are reserved for LLVM, but LLVM may still allocate them for `reg` operands in some cases.
> Sources: inline-assembly.md:593-640, inline-assembly.md:852-861, inline-assembly.md:886-887

## rr-13

**Question:** An inner block has a glob import and the surrounding module has a normal import, and both provide the same name. Is that a compile error for a macro, and is it for a constant?

**Reference answer:** For a macro yes: it is ambiguous (E0659), because macros are resolved at expansion time. For a constant no: the closest candidate, here the glob import, is used, as long as none of the imports is itself ambiguous.

### C-125005

> Answer: For a macro, yes: it is ambiguity error E0659. The documents' example is a [tool] import in an inner block plus an outer `use` of the same name, followed by `ambig!()`. For a constant, no: these ambiguity errors only apply to expansion-time resolution. During later resolution, several candidates are not an error, and the [tool] in the closest scope wins (`AMBIG == 1` in the example). The exception is when a path segment is resolved through the [tool] at expansion time, such as `use ambig::Name`; that is also an error.
> Sources: names/name-resolution.md:264-326

### C-33e097

> Answer: For a macro, yes. Names in imports and macro invocations may not be resolved through a [tool] import when another candidate exists in an outer scope; this is an ambiguity error (E0659), raised when the name is used. That rule is limited to imports and macro invocations, so it does not cover using a constant. In that case the normal rule applies, and the inner-scope candidate shadows the outer `use` import. That this means no error for the constant is my inference from the scope of the rule, not something the documents state directly.
> Sources: names/name-resolution.md:112-113, names/name-resolution.md:229-230

### C-608952

> Answer:
> - **Macro:** yes, it is a compile error (E0659). Names in imports and macro invocations may not be resolved through a [tool] import when another candidate exists in an outer scope.
> - **Constant:** no error. These ambiguity errors only happen during expansion-time resolution. In later resolution the closest candidate wins, here the inner [tool] import, and the documents' example shows `AMBIG == 1` coming from the [tool].
> Sources: names/name-resolution.md:229-230, names/name-resolution.md:284-327

### C-6857f0

> Answer:
> - **Macro:** yes, it is an error (E0659, "ambiguous") during expansion-time resolution.
> - **Constant:** no error. Multiple candidates in later resolution stages are not an error, as long as none of the imports are ambiguous. The closest one wins, so the inner [tool]'s constant is used.
> Sources: names/name-resolution.md:284-326

### C-849fdf

> Answer: For a macro, yes: an expansion-time ambiguity error (E0659). The example has an outer `use m::f as ambig;` and an inner `use [tool]::*;`, and `ambig!()` is rejected as ambiguous. For a constant, no. These ambiguity errors apply only to expansion-time resolution, and later resolution picks the closest candidate. In the example, the [tool]-imported `AMBIG` in the inner block is used (`AMBIG == 1`).
> Sources: names/name-resolution.md:284-326

### C-8dfb08

> Answer: For a macro, yes. Imports and macro invocations may not be resolved through a [tool] import when another candidate exists in an outer scope, so `ambig!()` gives error E0659 ("ambiguous"). For a constant, no. These ambiguity errors only apply to expansion-time resolution. In later resolution stages, several candidates are not an error: the name resolves to the closest one, which is the inner [tool] (`AMBIG == 1` in the example).
> Sources: names/name-resolution.md:229-230, names/name-resolution.md:284-326

### C-8eead8

> Answer: For a macro, yes: it is ambiguous (error E0659) when an inner [tool] import and an outer import provide the same macro name. That ambiguity error only applies during expansion-time resolution. For a constant it is not an error: the closest candidate wins, so the [tool] import in the inner block is used (`AMBIG == 1` in the example).
> Sources: names/name-resolution.md:284-326

### C-c78050

> Answer: For a macro, yes, it is an error. During expansion-time resolution, a name in a macro invocation or import may not be resolved through a [tool] import when another candidate exists in an outer scope; the example gives E0659 "`ambig` is ambiguous". For a constant, no. These ambiguity errors only apply to expansion-time resolution. Several candidates in later stages are not an error, and the closest one wins, which is the inner [tool] import (`AMBIG == 1` in the example).
> Sources: names/name-resolution.md:229-230, names/name-resolution.md:284-327

### C-dd810b

> Answer:
> - **Macro:** yes, it is an error. Names in imports and macro invocations may not be resolved through a [tool] import when another candidate exists in an outer scope (E0659, `ambig!(); // ERROR: ambig is ambiguous`).
> - **Constant:** no. These ambiguity errors only apply to expansion-time resolution. A constant used in an expression is resolved later, during primary resolution, where several candidates are not an error. The example resolves `AMBIG` to the inner [tool]'s value. An error can still occur if the import paths themselves are ambiguous.
> 
> Sources: names/name-resolution.md:227-326

### C-fd3822

> Answer: For a macro, yes. Names in imports and macro invocations cannot be resolved through a [tool] import when another candidate exists in an outer scope, so the invocation is an "ambiguous" error (E0659). For a constant used in an expression, no. These ambiguity errors are specific to expansion-time resolution, and the constant is resolved later during primary resolution, where the closest candidate (the [tool] import in the inner block) wins.
> Sources: names/name-resolution.md:229-230, names/name-resolution.md:264-326

## rr-14

**Question:** In an enum with #[repr(u8)] I gave one variant the value 255 and the next variant no value. What happens?

**Reference answer:** It is a compile error: the next value, 256, would overflow the discriminant.

### C-07d166

> Answer: It does not compile. The next variant would get 256, which overflows the `u8` discriminant type, so this is an error.
> Sources: items/enumerations.md:217-230

### C-26172d

> Answer: It is a compile error. A variant with no discriminant may not follow a variant whose discriminant is already the maximum for the discriminant's size. With `#[repr(u8)]`, the next value would be 256, which overflows the enum.
> Sources: items/enumerations.md:215-231

### C-352baf

> Answer: It is a compile error. The next variant would implicitly get 256, which overflows the `u8` discriminant.
> Sources: items/enumerations.md:217-230

### C-44bc3c

> Answer: Compile error. A variant with no value gets the previous discriminant plus one, which here would be 256 and overflows `u8`. It is an error to have an unspecified discriminant when the previous one is already the maximum for the discriminant's size.
> Sources: items/enumerations.md:180-183, items/enumerations.md:214-222

### C-4872e3

> Answer: It fails to compile. The next variant would implicitly get 256, which overflows `u8`.
> Sources: items/enumerations.md:217-230

### C-4a6dcb

> Answer: It does not compile. If a variant has no discriminant and the previous one already has the largest value for the discriminant's size, that is an error. With `repr(u8)`, `Max = 255` followed by `MaxPlusOne` would need 256, which overflows the enum.
> Sources: items/enumerations.md:196-230

### C-53a511

> Answer: It is a compile error. A variant without an explicit discriminant would get the previous value plus one, which would be 256 and overflow `u8`. It is an error to have an unspecified discriminant when the previous discriminant is the maximum value for the discriminant's size.
> Sources: items/enumerations.md:214-230

### C-62ca50

> Answer: It does not compile. A variant without a value gets the previous discriminant plus one, which here would be 256, and that overflows `u8`. The documents show this exact case as a compile error.
> Sources: items/enumerations.md:180-183, items/enumerations.md:217-230

### C-8f35bb

> Answer: It is a compile error. A variant with no discriminant gets the previous value plus one, which would be 256 and overflows `u8`. It is an error to leave a discriminant unspecified when the previous one is already the maximum for the discriminant size.
> Sources: items/enumerations.md:215-230

### C-ee1128

> Answer: It is a compile error. The next variant would implicitly get 256, which overflows the `u8` discriminant.
> Sources: items/enumerations.md:217-230

## rr-15

**Question:** Is a recursive call in tail position guaranteed not to use up more stack?

**Reference answer:** Not documented: tail calls are not mentioned. The introduction says only that the reference does not specify which optimizations are allowed.

### C-0b5596

> Answer: NOT DOCUMENTED. The documents mention tail calls only as the WebAssembly `tail-call` target feature; they give no guarantee about stack use for recursive calls in tail position.
> Sources: attributes/codegen.md:890

### C-106a9f

> Answer: NOT DOCUMENTED. The documents only mention tail calls as the WebAssembly `tail-call` target feature and do not say that recursive calls in tail position reuse stack space.
> Sources: attributes/codegen.md:871-890; inline-assembly.md:1351-1358

### C-225e57

> Answer: NOT DOCUMENTED. Tail calls appear only as the WebAssembly `tail-call` target feature; the documents give no guarantee about stack use for recursive calls in tail position.
> Sources: attributes/codegen.md:890, attributes/limits.md:8-45

### C-2e360d

> Answer: NOT DOCUMENTED. The documents only mention a WebAssembly `tail-call` target feature and stack-overflow rules for inline assembly; they give no guarantee about tail calls.
> Sources: attributes/codegen.md:890; inline-assembly.md:1351-1354

### C-6fed64

> Answer: NOT DOCUMENTED. The documents only mention the WebAssembly `tail-call` target feature and say that inline assembly code is responsible for not overflowing the stack.
> Sources: attributes/codegen.md:890; inline-assembly.md:1351-1353

### C-7fde78

> Answer: NOT DOCUMENTED. The documents only mention tail calls as the WebAssembly `tail-call` target feature and say nothing about a guarantee for recursive calls in tail position.
> Sources: attributes/codegen.md:871-890; inline-assembly.md:1351-1353

### C-897220

> Answer: NOT DOCUMENTED. The documents say nothing about tail-call guarantees; they only list a WebAssembly `tail-call` target feature and describe stack rules for inline assembly.
> Sources: attributes/codegen.md:890, inline-assembly.md:1351-1355

### C-cab84a

> Answer: NOT DOCUMENTED. The documents only list `become` as a reserved keyword and `tail-call` as a WebAssembly target feature; they give no guarantee about tail calls or stack use.
> Sources: keywords.md:81-111, attributes/codegen.md:890

### C-d6729b

> Answer: NOT DOCUMENTED. The documents only mention a `tail-call` target feature for WebAssembly and the `recursion_limit` attribute (default 128 in `rustc`); nothing guarantees that a call in tail position won't use more stack.
> Sources: attributes/codegen.md:890; attributes/limits.md:8-45

### C-e5d607

> Answer: NOT DOCUMENTED. The documents only mention `tail-call` as a WebAssembly target feature and describe how a function body's tail expression is returned; there is no guarantee about stack use for recursion.
> Sources: attributes/codegen.md:890, items/functions.md:114-131

## rr-19

**Question:** Inside an async block within a loop, I want to use ? for errors and break to leave the loop. Do these reach the function and the loop around the block?

**Reference answer:** No. ? ends only the async block and its error becomes the output of the future; break cannot leave an async block, it is a compile error (E0267).

### C-6003df

> Answer: No. An async block acts like a function boundary. `?` and `return` affect the output of the future, so the error becomes the future's result instead of leaving the enclosing function. `break` and `continue` cannot be used to branch out of an async block; doing so is error E0267.
> Sources: expressions/block-expr.md:198-213

### C-74c639

> Answer: No. An async block acts like a function boundary. `?` and `return` inside it affect the future's output, not the enclosing function: the error becomes the future's result. `break` and `continue` cannot leave an async block at all; `break` inside one is error E0267.
> Sources: expressions/block-expr.md:198-213

### C-92ebd4

> Answer: No. An async block acts like a function boundary. `?` and `return` affect the output of the future, not the enclosing function, so an error from `?` becomes the future's result. `break` and `continue` cannot branch out of an async block; using `break` there is error E0267.
> Sources: expressions/block-expr.md:198-213

### C-b101dd

> Answer: No. An async block acts like a function boundary. `?` and `return` affect the future's output, not the enclosing function. `break` and `continue` cannot branch out of an async block at all (error E0267).
> Sources: expressions/block-expr.md:198-215

### C-b21510

> Answer: No. An async block acts like a function boundary. `?` (and `return`) affect the output of the future, so the error becomes the future's result rather than the enclosing function's. `break` and `continue` cannot branch out of an async block; `break` inside it is error E0267.
> Sources: expressions/block-expr.md:198-213

### C-c4e433

> Answer: No to both. An async block acts like a function boundary. A `?` (or `return`) inside it affects the future's output, so the error becomes the result of the future, not of the enclosing function. `break` and `continue` cannot branch out of an async block, so `break` inside `async move {}` in a loop is error E0267. Loop label scopes also do not extend into async blocks.
> Sources: expressions/block-expr.md:198-213; names/scopes.md:223-224

### C-d49035

> Answer: No. An async block acts like a function boundary. `?` and `return` affect the output of the future, not the enclosing function. `break` and `continue` cannot branch out of an async block; doing so is error E0267.
> Sources: expressions/block-expr.md:198-213

### C-d9e1e5

> Answer: No. An async block acts like a function boundary. `?` and `return` affect the output of the future, not the enclosing function. `break` and `continue` cannot be used to leave an async block; `break` inside one gives error E0267.
> Sources: expressions/block-expr.md:196-215

### C-e811ab

> Answer: No. An async block acts like a function boundary. `?` and `return` affect the output of the future, not the enclosing function, so an error from `?` becomes the future's result. `break` and `continue` cannot be used to leave an async block, so `break` inside it is an error (E0267).
> Sources: expressions/block-expr.md:198-213

### C-ec3577

> Answer: No. Async blocks act like a function boundary. `?` and `return` affect the output of the future, so an error from `?` becomes the future's result and does not reach the enclosing function. `break` and `continue` cannot leave an async block; `break` inside one is error E0267.
> Sources: expressions/block-expr.md:198-215

## rr-20

**Question:** In which order does a HashMap give its entries when I loop over it?

**Reference answer:** Not documented: HashMap appears only in passing. The reference describes the for loop and refers to the standard library's own documentation.

### C-17468d

> Answer: NOT DOCUMENTED. The documents mention `HashMap` only in `use` examples and in a note about key-modification constraints being logic errors; they say nothing about iteration order.
> Sources: items/use-declarations.md:41-60, behavior-not-considered-unsafe.md:28

### C-3c362b

> Answer: NOT DOCUMENTED. The documents mention `HashMap` only in examples and in a note that violating its key constraints is a logic error, not unsafe; they say nothing about iteration order.
> Sources: items/use-declarations.md:41-62, behavior-not-considered-unsafe.md:28

### C-46f819

> Answer: NOT DOCUMENTED. The documents only use `HashMap` as an example in `use` declarations and say nothing about its iteration order.
> Sources: items/use-declarations.md:41-62, 165-171

### C-4a685e

> Answer: NOT DOCUMENTED. The documents only mention `HashMap` in `use` examples and as a structure with constraints on modifying keys; they say nothing about iteration order.
> Sources: items/use-declarations.md:41-62, behavior-not-considered-unsafe.md:28-30

### C-4a79e5

> Answer: NOT DOCUMENTED. The documents mention `HashMap` only in examples and in a note about logic errors when keys are modified; they do not describe iteration order.
> Sources: behavior-not-considered-unsafe.md:26-28, items/use-declarations.md:41-62

### C-4de92d

> Answer: NOT DOCUMENTED. `HashMap` appears only in `use` examples and in a note about logic errors from modifying keys; iteration order is never mentioned.
> Sources: items/use-declarations.md:41-60, behavior-not-considered-unsafe.md:28

### C-51883e

> Answer: NOT DOCUMENTED. The documents only say that changing a `HashMap` key in a way that breaks its constraints is a logic error with unpredictable but not undefined behavior.
> Sources: behavior-not-considered-unsafe.md:26-28

### C-cf8c67

> Answer: NOT DOCUMENTED. The documents only mention `HashMap` in `use` examples and as a data structure whose key constraints must not be violated; they say nothing about iteration order.
> Sources: behavior-not-considered-unsafe.md:26-28; items/use-declarations.md:41-62

### C-f2a8de

> Answer: NOT DOCUMENTED. `HashMap` appears only in `use` declaration examples; the documents say nothing about its iteration order.
> Sources: items/use-declarations.md:41-62, 165-171

### C-f2e8ff

> Answer: NOT DOCUMENTED. The documents mention `HashMap` only in `use` examples and in the logic-errors section about changing keys while they are in the map; they say nothing about iteration order.
> Sources: items/use-declarations.md:41-62; behavior-not-considered-unsafe.md:24-28

## rr-21

**Question:** If I put #![no_std] in my crate, can I be sure that the standard library is not in the finished program?

**Reference answer:** No. It only stops std from being linked automatically; an extern crate std in the crate or in one of its dependencies still links it.

### C-75b5cd

> Answer: No. `no_std` only stops `std` from being linked automatically and switches the prelude to `core`. Writing `extern crate std` in the crate or in one of its dependencies is still valid and makes the compiler link `std` into the program.
> Sources: names/preludes.md:78-96

### C-b486a8

> Answer: No. `no_std` does not prevent the standard library from being linked. Writing `extern crate std` in the crate, or in one of its dependencies, still links `std` into the program. `no_std` switches the standard library prelude to the `core` prelude.
> Sources: names/preludes.md:92-96, 107-108

### C-d1977c

> Answer: No. `no_std` only stops `std` from being linked automatically and switches the prelude to `core`. It does not prevent the standard library from being linked: `extern crate std` in the crate or in one of its dependencies will still link `std`.
> Sources: names/preludes.md:78-96

## rr-22

**Question:** I export a function under a custom symbol name with export_name. Do I have to write unsafe around the attribute in a crate that uses the 2021 edition?

**Reference answer:** No, it is allowed without unsafe before the 2024 edition. From 2024 on it is required, because colliding symbols can lead to undefined behaviour.

### C-2418c8

> Answer: No. Before the 2024 edition, `export_name` may be used without `unsafe`, so plain `#[export_name = "..."]` works in 2021. The attribute is still unsafe in nature, because a custom symbol name can collide with another symbol and cause undefined behavior. The `#[unsafe(export_name = "...")]` form is shown as the syntax.
> Sources: abi.md:161-183

### C-2eca5e

> Answer: No. Before the 2024 edition, `export_name` may be used without the `unsafe` qualification. The attribute is unsafe because a custom symbol name can collide with another symbol and lead to undefined behavior.
> Sources: abi.md:172-183

### C-3aa2f1

> Answer: No. Before the 2024 edition, `export_name` may be used without the `unsafe` qualification, so plain `#[export_name = "..."]` works in 2021. The attribute is still unsafe in nature, because a custom symbol name may collide with another symbol and cause undefined behavior. In 2024 and later you write `#[unsafe(export_name = "...")]`.
> Sources: abi.md:159-182

### C-637ed2

> Answer: No. `export_name` is an unsafe attribute because a custom symbol name may collide with another symbol and cause undefined behavior. Before the 2024 edition, though, it may be used without the `unsafe(...)` qualification, so a 2021-edition crate can write it plainly. The documented form is `#[unsafe(export_name = "...")]`.
> Sources: abi.md:159-184

### C-b14196

> Answer: No. Before the 2024 edition, `export_name` may be used without the `unsafe` qualification. The attribute is unsafe because a custom symbol name can collide with another symbol and cause undefined behavior.
> Sources: abi.md:172-183

### C-b633fa

> Answer: No. The attribute is unsafe because a custom symbol name may collide with another symbol, which is undefined behaviour, and the documented form is `#[unsafe(export_name = "...")]`. Before the 2024 edition, though, it may be used without the `unsafe` qualification, so in a 2021 crate it is not required.
> Sources: abi.md:161-183

### C-c915d8

> Answer: No. `export_name` is an unsafe attribute, written `#[unsafe(export_name = "...")]`. Before the 2024 edition it may be used without the `unsafe` qualification, so in a 2021-edition crate it is optional.
> Sources: abi.md:159-182, attributes.md:65-73

### C-cb4701

> Answer: No. Before the 2024 edition, `export_name` may be used without the `unsafe` qualification. The attribute is unsafe in principle, because a custom symbol name may collide with another symbol and cause undefined behavior, and the documented form is `#[unsafe(export_name = "...")]`.
> Sources: abi.md:159-182

### C-cf4aeb

> Answer: No. `export_name` is an unsafe attribute (`#[unsafe(export_name = "...")]`) because a custom symbol name may collide with another symbol. Before the 2024 edition, though, it may be used without the `unsafe` qualification, so in a 2021-edition crate it is not required.
> Sources: abi.md:159-188

### C-e56227

> Answer: No. Before the 2024 edition, `export_name` may be used without `unsafe`. The attribute is still unsafe in nature, because a custom symbol name can collide with another symbol and cause undefined behavior. The documented form is `#[unsafe(export_name = "...")]`, which is required from 2024 on.
> Sources: abi.md:159-184

## rr-25

**Question:** An enum from another crate is marked non_exhaustive. Can I still turn its values into integers with `as`?

**Reference answer:** Yes, if only the enum itself is marked. If even one of its variants is marked non_exhaustive, the cast is an error outside the defining crate.

### C-1af226

> Answer: Yes, as long as the enum has no non-exhaustive variants: an enum marked `#[non_exhaustive]` only at the enum level can be cast with `as`. If even one variant is marked `#[non_exhaustive]`, numeric casts on that enum from another crate are an error. Within the defining crate, `non_exhaustive` has no effect.
> Sources: attributes/type_system.md:172-200, attributes/type_system.md:21-22

### C-2f45ed

> Answer: Yes, as long as no variant is itself marked `#[non_exhaustive]`. An enum marked `#[non_exhaustive]` with ordinary variants can still be cast with `as`. If the enum has even one non-exhaustive variant, casting it from another crate is an error. Within the defining crate, `non_exhaustive` has no effect.
> Sources: attributes/type_system.md:170-201, attributes/type_system.md:21-22

### C-46b583

> Answer: Yes, as long as the enum has no non-exhaustive variants. If even one variant is marked `#[non_exhaustive]`, an `as` cast from another crate is an error.
> Sources: attributes/type_system.md:171-203

### C-519c24

> Answer: Yes, if no variant is itself marked `#[non_exhaustive]`. If the enum has even one non-exhaustive variant, an `as` cast from another crate is an error. For example, `EnumWithNonExhaustiveVariants::First as u8` fails.
> Sources: attributes/type_system.md:176-203

### C-69f8ac

> Answer: Yes, as long as none of its variants is also marked `#[non_exhaustive]`; such an enum can be cast with `as`. If even one variant is non-exhaustive, casting an enum defined in another crate is an error (e.g. `EnumWithNonExhaustiveVariants::First as u8`).
> Sources: attributes/type_system.md:170-199

### C-771780

> Answer: Yes, if no variant is marked non-exhaustive: an enum that is `#[non_exhaustive]` as a whole can still be cast with `as`. If even one variant has `#[non_exhaustive]`, casting it in another crate is an error.
> Sources: attributes/type_system.md:170-200

### C-8a4e39

> Answer: It depends on the variants. An enum that only has `#[non_exhaustive]` on the enum itself can still be cast with `as`. If the enum has even one non-exhaustive variant, `as` casts are an error when the enum is defined in another crate. Inside the defining crate, `non_exhaustive` has no effect.
> Sources: attributes/type_system.md:171-203, attributes/type_system.md:21-22

### C-d41080

> Answer: It depends on the variants. If the enum is only marked `#[non_exhaustive]` at the enum level, `as` casts are allowed. If even one variant is itself marked `#[non_exhaustive]`, casting a value of that enum from another crate is an error. Inside the defining crate, `non_exhaustive` has no effect.
> Sources: attributes/type_system.md:171-200, attributes/type_system.md:21-22

