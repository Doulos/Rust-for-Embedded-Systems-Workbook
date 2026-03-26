# Rust Compiler and Linker Optimisations


## Part 1: Compilation Options

### Aims

We are going to explore the compilation effort options available in Rust and how they affect the generated code.

### Background

The Rust complier has different levels of optmisation that can make the code run faster or use less memory. In this particular part, we will explore the topic of idiom recognition and how it can be used to optmise code.

### Actions

#### 1.1 No optimisation compilation

- Move to the `Part_1/src` directory
- Examine the code in the `lib.rs` file:

```rust
#[unsafe(no_mangle)]
pub fn reverse_bytes_sw(value: u32) -> u32 {
    ((value & 0xFF000000) >> 24) |
    ((value & 0x00FF0000) >> 8)  |
    ((value & 0x0000FF00) << 8)  |
    ((value & 0x000000FF) << 24)
}
```

This code is implementing a function to reverse the bytes of a 32-bit unsigned integer.
In the great lines, we can observe the use of shifting, anding and oring operations. Let us look at the compiled version of this code.

- Let us start by installing a new target with the command:

```console
rustup target add thumbv7em-none-eabi
```

- Inside the `/src` directory execute the command:

```
rustc lib.rs -C opt-level=0 --emit asm --target thumbv7em-none-eabi
```

- Open the freshly compiled assembly file `lib.s` in your favorite text editor
- Search for the function `reverse_bytes_sw` in the assembly file

You should be able to find the function `reverse_bytes_sw` in the assembly file. It should contain a series of instructions that perform the byte reversal operation.
This compilation outcome is not optimised for the target architecture. In particular, the `REV` assembly instruction, is not being used.

#### 1.2 Optimised compilation

- Inside the `src` directory execute the command:

```
rustc lib.rs -C opt-level=3 --emit asm --target thumbv7em-none-eabi
```

- Open the freshly compiled assembly file `lib.s` in your favorite text editor
- Search for the function `reverse_bytes_sw` in the assembly file

You should be able to find the function `reverse_bytes_sw` in the assembly file. It should contain a single instruction that performs the byte reversal operation.
This compilation outcome is optimised for the target architecture. In particular, the `REV` instruction, is now being used. This is an example of how the Rust compiler can use inference to optimise the code. Reducing both the image size and the execution time.

#### 1.3 Selecting soft-linking for FPU usage

When using a hardware floating point unit, the compiler has one of two options when it comes to passing `f32` arguments to a function. The basic option is to use the default (AAPCS) core registers to provide a portable interface.

- Add the following code to the `lib.rs` file:

```rust
#[unsafe(no_mangle)]
pub fn single_precision_operation(left_operant: f32, right_operant: f32) -> f32 {
    left_operant + right_operant
}
```

- Compile the `lib.rs` file with the following command:

```
rustc lib.rs -C opt-level=1 -C target-cpu=cortex-m7 --emit asm --target thumbv7em-none-eabi
```

- Open the freshly compiled assembly file `lib.s` in your favorite text editor
- Search for the function `single_precision_operation` in the assembly file

You should be able to find the use of the `VMOV` instruction to load the `f32` arguments into the floating point registers before the `VADD.F32` instruction. The reverse operation is performed to move the result from the floating point register to the core register. This of course, is sub-optimal since it involves an extra instruction to move the data between the core and floating point registers.


#### 1.4 Selecting hard-linking for FPU usage

To improve performance, we can direct the compiler to use the floating point registers directly. This is done by selecting the target architecture `thumbv7em-none-eabihf`.

*Note*: Pay attention to the target architecture selection the name ends with `eabihf` this indicates that we want to use the floating point unit abi variation.

- Compile the `lib.rs` file with the following command:

```
rustc lib.rs -C opt-level=1 -C target-cpu=cortex-m7 --emit asm --target thumbv7em-none-eabihf
```

- Open the freshly compiled assembly file `lib.s` in your favorite text editor
- Search for the function `single_precision_operation` in the assembly file

You should be able to see the use of the `VADD.F32` instruction directly, thereby saving previously wasted core cycles.



## Part 2: Coding Hints and Tips

### Aims

We will now look at some coding hints and tips to avoid common embedded programming mistakes and improve performance.

### Background

Compilers are powerful tools that can optimise code for better performance. However, they are only tools and as such, they do make assumptions about the code they are compiling. These assumptions can lead to errors or sub-optimal performance if not used correctly.

### Actions


#### 2.1 Volatile memory accesses

- Add the following code to the `lib.rs` file inside the `/src` directory.

```rust
static mut VAR_X: u32 = 0x0;

#[unsafe(no_mangle)]
pub unsafe extern "C" fn dangerous_optimisation() {
    unsafe {
        VAR_X = 0;
        while VAR_X != 255 {}
    }
    loop {}
}
```

This code may look pointless since `VAR_X = 0`, one could expect that this would invariably create an infinite loop. Let us look at what the compiler thinks of it?

- Compile the code with the command:

```
rustc lib.rs -C opt-level=0  --emit asm --target thumbv7em-none-eabihf
```

- Open the `lib.s` file in your favorite text editor
- Search for the `dangerous_optimisation` function in the assembly file

You should be able to see a litteral translation of the Rust code. In particular, you will see the instruction `cmp r0, #255`. This instruction is the transcription of the Rust while loop test condition.

From this observation, we can determine that the compiler has indeed done a one-to-one translation of the original code. Let us now raise the optimisation level to `1` and see the outcome.

- Compile the code with the command:

```
rustc lib.rs -C opt-level=1  --emit asm --target thumbv7em-none-eabihf
```

- Open the `lib.s` file in your favorite text editor
- Search for the `dangerous_optimisation` function in the assembly file

This time if you look closely at the code you will see something along the lines of:

```asm
.LBB4_1:
  b   .LBB4_1
```

This assembly code implements an infinite loop! This is because the compiler has optmised away the while loop condition and replaced it with a branch instruction that always jumps to the same location.

You might be inclined to think: "That is a good thing!" but maybe no so... What if, the kind of memory associated with the static variable `VAR_X` is a value that changes outside of the control of the processor? Such as the data register of a peripheral. In this case assuming that it will always be set to `0` is not a good idea. Instead we need to clarify to the compiler that the variable `VAR_X` is volatile.

- Create a new function inside `lib.rs` with this code:

```rust
use core::ptr::{addr_of_mut, read_volatile, write_volatile};

#[unsafe(no_mangle)]
pub unsafe extern "C" fn safe_optimisation() {
    unsafe {
        write_volatile(addr_of_mut!(VAR_X) as *mut u32, 0);
        while read_volatile(addr_of_mut!(VAR_X) as *mut u32) != 255 {}
    }
    loop {}
}
```

- Compile the code with the command:

```
rustc lib.rs -C opt-level=1  --emit asm --target thumbv7em-none-eabihf
```

- Open the `lib.s` file in your favorite text editor
- Search for the `safe_optimisation` function in the assembly file

This time we are using volatile read and write. These functions guarantee that the compiler will not optimise the memory accesses. You should now once again find code that explicitly checks the value of `VAR_X` against `255` each time we iterate through the loop.

In conclusion, when accessing peripheral registers (not RAM), we need to indicate to the compiler that it should not try to optimise the accesses to avoid un-expected compilation results.

*Note* the `addr_of_mut!()` macro is used to safely obtain a raw pointer to the address of a static variable. This is required to accomodate Rust's strict borrowing rules.

#### 2.2 In-lining code

In-lining is a common method used by programmers to work on the performance/code size trade off curve. It can be used to improve performance by reducing the overhead of function calls.
Historically, programmers have used attributes to indicate to the compiler that a function should be in-lined. This can be done using the `#[inline]` attribute. We will now see what happens when we use this attribute.

- Add the following code to `lib.rs`:

```rust
#[unsafe(no_mangle)]
#[inline]
fn inc(x: u32) -> u32 {
    x + 1
}

#[unsafe(no_mangle)]
fn func_1(mut x: u32) -> u32 {
    x = inc(x);
    x = inc(x);
    x
}
```

- Compile the code with the command:

```console
rustc lib.rs -C opt-level=0  --emit asm --target thumbv7em-none-eabihf
```

- Open the `lib.s` file in your favorite text editor
- Search for the `func_1` function in the assembly file

You should be able to find two calls to `inc` with the instruction `bl inc`. That should be a surprise to you since, the `inc()` function was tagged with the in-line attribute. This in fact, reflects a common behaviour in modern compilers. These compilers will take liberties with regards to the used of in-line attributes. An alternative is to use the following attrubute: `#[inline(always)]`.

- Make the change to `#[inline(always)]` inside the `lib.rs` file and recompile the code
- Examine the results inside the `lib.s`

You should now be able to see that the `inc()` function is in-lined inside the `func_1()` function.

This demonstrate the need for hard constraints on the use of in-line attributes to coherse the compiler. Having said this, the compiler is perfectly able to find the right candidate for in-lining. If you wanted to prove this to yourself, you can try removing the `#[inline(always)]` attribute and recompiling the code but this time with a higher optmisation level. You will notice that the `inc()` function is in-lined automatically. This is of course because the `inc()` function is small and simple enough to be in-lined.


#### 2.3 Using complex operators

In hardware some operators are notoriously expensive. For example, the division and the multiply operators. Often-times these operator are not implemented in gates but instead they are software based implementation. In the case of the Arm v6-m architecture for instance, the division operation does not exist in hardware; For the multiply operation, it may be implemented in hardware in two different way: A real 32 bit hardware multiplier or an adder used repetitively over a number of CPU cycles.
From a programmer's perspective it is important to know how a specific we be implemented inside the core as it has a direct impact on timing, and power consumption. Let's see how the compiler will implement the divide operation based on its context.

- Add to the `lib.rs` file the following function:

```rust
#[unsafe(no_mangle)]
fn func_2(val_1: u32, val_2: u32) -> u32 {
    val_1 / val_2
}

#[unsafe(no_mangle)]
fn func_3(val_1: u32) -> u32 {
    val_1 / 4
}

#[unsafe(no_mangle)]
fn func_4(val_1: u32) -> u32 {
    val_1 / 9
}
```

- Compile the code with the command:

```console
rustc lib.rs -C opt-level=0  --emit asm --target thumbv7em-none-eabihf
```

- Open the `lib.s` file and examine the results.

- Search for the `func_2, func_3, func_4` functions and examine the results.

You should be able to see that `func_2` used a `udiv` instruction. However, `func_3` uses a shift instruction. Finally the function `func_4` uses a shift instruction combined with a multiply operation. For this last function the compiler uses a trick where a division is implemented as a multiplication by the reciprocal of the divisor.

- Which of these functions consumes the less power in your opinion?


#### 2.4 Variables' size

When writing code for a micro-controller, it is important to consider the size of the variables used. This is because the size of the variable determines the amount of memory that is used and the amount of time that is required to perform operations on the variable. For these reasons, seasoned software engineers will choose the smallest variable size that can accommodate the data.
Nevertheless, this reflex is not always the best choice; In particular when passing arguments to a function. This is because the hardware resources used for parameter passing are constrained by the procedure call standards. In the case of an Arm Cortex-M processor this procedure call standard is called the AAPCS and it defines that the first 4 arguments of a function are passed via core general purpose registers (r0, r1, r2, r3). Importantly, the means that regardless of the size of the variable being passed (byte, half-word, word), this variable will be passed to a 32 bit register. Let us see what will be the consequences of this with a simple example.

- Add the following functions to the `lib.rs` file:

```rust
#[unsafe(no_mangle)]
fn func_5(val_1: i32) -> i32 {
    val_1 * 2
}

#[unsafe(no_mangle)]
fn func_6(val_1: i16) -> i32 {
    (val_1 * 2) as i32
}
```

- Compile the `lib.rs` file with the following command:

```
rustc lib.rs -C opt-level=1  --emit asm --target thumbv7em-none-eabihf
```

- Open the `lib.s` file and examine the results.

- Search for the `func_5, func_6` functions and examine the results.

Looking at the two function, you should notice that `func_6` has and extra sign extend half-word instruction. This was added by the compiler specifically because we are passing in a 16 bits value but we are returning 32 bit value. From this observation we can determine that passing arguments that are of type smaller that the core registers' width might inadvertently create more assembly instructions than expected.


## Part 3: Linker Optimisations

### Aims

Provide a linker script file for a Cortex-M, Rust based project.

### Background

An essential step in creating an embedded Rust project is the creation of the linker script (also known as scatter file). The linker script will provide the required information for the placement of various code and data sections originating from the generated object files, into the system's memory.

Even though most of the time we can get away with just using the default linker script, this is particularly useful when we have multiple types of memory (maybe some are tightly coupled to the core and others are larger and maybe are cached). Having the ability to control the exact placement of code and data for your program will allow optimisations to take place and avoid accessing the data only via pointers to the specific memory addresses.

A basic liker script would look like this:

```
SECTIONS {
  . = 0x00000000;
  .code : {
    main.o (.text);
    rev.o (.text);
  }
}
```

The `SECTIONS` keyword specifies how the input sections from various object files are to be
merged into output sections. Additionally, the linker script provides memory placement information.

Within the `SECTIONS` block, the `.` represent the location counter, it can be initialised to the desired value.

The `.code` output section (user defined name) represents the location where the code is intended to be placed.
Consequently, the current configuration indicates that the instructions' sections (`.text`) parts for both `main.o` and `rev.o` should be located in this region placed the provided
address `0x00000000`.
If the program also contains data sections, we will then find an additional region to
reflect this aspect. This is shown here:

```
SECTIONS {
  . = 0x00000000;
  .code : {
    * (.text)
    * (.rodata);
  }
  . = 0x20000000;
  .global_RW : { * (.data); }
}
```

In this example, the `.data` sections are explicitly located at address `0x20000000` instead of being appended straight above the `.code` section.


**Output sections' filters**

Inside the output sections (`.code`, `.global_RW`) specific filters are used to select various parts from the objects being linked. As mentioned earlier `*(.text)` would mean: "instructions sections (`.text`) from all the files linked `*`".


**Linker optimisations**

At times however, the compiler/assembler might place instructions in sections with varying names. For instance `.text.my_name`. This happens in particular with the use of the compiler options `-ffunction-sections` and `-fdata-sections`.

These options are used to reduce the overall image size by enabling garbage collection. In this scenario, all functions are put in a section of their own (.text.my_function) allowing them to be selectively removed by the linker.

For this reason, it is advisable to use the following filter `*(.text*)` to the `.code` section as shown here:

```
SECTIONS {
  . = 0x00000000;
  .code : {
    * (.text)
    * (.text*)    /* new filter */
    * (.rodata);
  }
  . = 0x20000000;
  .global_RW : { * (.data); }
}
```

At times, the linker might try to be too clever for it's own good when it tries to perform garbage collection. As a result, any code that is not directly referenced runs the risk of being optimised out of the final image file. This is particularly true of the vector table of your project.
To prevent the linker from mistakenly removing that table from the final image file, we commonly guard this code with a `KEEP()` directive. This is done as follows:

```
SECTIONS {
  . = 0x00000000;
  .code : {
    KEEP(*(.my_vector_table))
    * (.text)
    * (.text*)    /* new filter */
    * (.rodata);
  }
  . = 0x20000000;
  .global_RW : { * (.data); }
}
```

In this example, the code section to be preserved is called `.my_vector_table` and would correspond to a matching attribute declaration above the selected Rust code section. Such a declaration would be as follows:

```rust
#[unsafe(link_section = ".my_vector_table")]
/* The Rust-based vector table goes here */
```


**Placement of output sections using regions**

The creation of a sophisticated linked script can be a fine art. The previous linker scripts examples set both the LMA (Load Memory Address) and VMA (Virtual Memory Address) to the same address and therefore cannot be relocated during runtime.

Pragmatically, it is a sensible idea to pre-partition (alias) the system memory based on the types of memory being used. Once done, it is possible to use this additional set of attributes to further segregate the code and data sections. This could be achieved as shown bellow.

```
MEMORY
{
  FLASH (rx) : ORIGIN = 0x00000000, LENGTH = 64K
  SRAM (rwx) : ORIGIN = 0x00400000, LENGTH = 64K
}


SECTIONS
{
  .code :
  {
    * (.text)
    * (.text*)
    * (.rodata*)
  } > FLASH
}
```

This example insures that the code and constants located inside your various object files will remain inside the FLASH. Both LMA amd VMA will be the same.

How about loading the section to FLASH but setting the virtual memory address to SRAM? We could use this syntax:

```
	.glob_RW :
	{
	    *(.data)
	    *(.data*)
	} > SRAM AT> FLASH
```

An advantage of using regions is that, since they have maximum sizes, the linker can issue an error when a region is not large enough to fit all the data.


**Specifying symbols in the linker script**

Symbols can be created on the fly within the SECTIONS by assigning values to them. Such symbols can be found inside the provided `link.x` file. Namely:

```
_code
_ro_data
_ecode
_glob_RW
_eglob_RW
_glob_ZI
_eglob_ZI
```

The `_code` symbol is placed at the beginning of the output data section (this is, the VMA address of `.code`). Similarly, the `_ecode` symbol is placed at the end of the `.code` section.

This feature becomes handy during scatter loading when the algorithm needs to know emplacements in the memory where the different regions exist. This
information, in time, can be used to perform an explicit relocation of given regions.

Now, we can access these symbols from our startup code. In this exercise, the scatter loading process can be seen inside the reset handler found within the provided `main.rs` file.

```Rust
unsafe extern "C" {
    // Start and end of the `.data` in SRAM at runtime
    static mut _glob_RW: u32;
    static mut _eglob_RW: u32;

    // Start and end of the `.bss` in SRAM
    static mut _glob_ZI: u32;
    static mut _eglob_ZI: u32;

    // Load address in flash for the data section
    static _sidata: u32;
}

/* more code */

//
// Copy the glob_RW segment initialisers from FLASH to SRAM.
//
let data_size = (addr_of!(_eglob_RW) as *const u32 as usize)
        .saturating_sub(addr_of!(_glob_RW) as *const u32 as usize);
if data_size > 0 {
    copy_nonoverlapping(
        &_sidata as *const u32,
        addr_of_mut!(_glob_RW) as *mut u32,
        data_size / core::mem::size_of::<u32>(),
    );
}
```

This code fragment shows how during initialisation, the Read-Write data section
held in the FLASH is moved to the SRAM.

Further, down the reset handler, a similar use of the `_glob_ZI` and `_eglob_ZI` symbols is being made. This time however, these symbols are being used to perform the zero-initialisation of the zero-initialised staticvariables declared inside the Rust code.

**Note:** We declare these variables as external. The linker will provide proper addresses for them. Symbols defined by the linker do not have any allocated memory, but rather reside at a specific memory address.


### Actions


#### 3.1 Memory layout definition

- Inside the `link.x` file, provide the definition of a memory region called `FLASH` set as 'read-only' and 'executable'. The start address of this section should be `0x00000000` and its size should be `256K`

- In addition, provide the definition of a memory region called `SRAM` set as 'read-write' and 'executable'. The start address for this region should be `0x20000000` and its size should be `16K`

- Complete the `SECTIONS` by adding a couple wild card statements to position the code `.text` and constants `.rodata` inside the FLASH region of memory

- Build the project with `cargo build`

- See if the symbols’ location match your linker script’s definition, using the following command:

```console
arm-none-eabi-nm -n target/thumbv6m-none-eabi/debug/app
```

*Note*: At this point in time ignore any potential anomalies related to the vector table's placement and focus on the various data sections' memory locations.


#### 3.2 Linker optimisations

- Open `.cargo/config.toml` and **uncomment** the `--no-gc-sections` flag to disable the linker's dead-section removal:

```toml
"-C", "link-arg=--no-gc-sections",
```

- Rebuild the project and disassemble the image into dump.s:

```console
arm-none-eabi-objdump -S target/thumbv6m-none-eabi/debug/app > dump.s
```

- Observe the presence of the `.code` section:

`Disassembly of section .code:`

- Observe the expected presence of `reverse_bytes_sw` and the unexpected presence of
`unused_reverse_bytes_sw`. 

This is because the linker has been instructed to keep all sections,
including those that are never referenced by any code path reachable from the entry point.

- If you are curious, you can run the following command and search the generated `main.s` assembly
file to confirm that `unused_reverse_bytes_sw` is also present at the compiler output level —
before any linker removal takes place:

`rustc ./src/main.rs -C opt-level=0 --emit asm --target thumbv6m-none-eabi`

- Dead code wastes flash memory on an embedded target. To remove it, re-open `.cargo/config.toml`
and comment out the `--no-gc-sections` flag, restoring the default behaviour:

```toml
# "-C", "link-arg=--no-gc-sections",
```

- Rebuild and disassemble again. You should now observe that unused_reverse_bytes_sw is gone from
the image. The linker achieves this because Rust compiles each function into its own ELF section
(e.g. `.text.unused_reverse_bytes_sw`). With `--gc-sections` active, the linker walks the
reference graph from the entry point (`_start`) and discards every section that is unreachable,
including our unused function.

> Note on LTO: Link Time Optimisation (lto = true in `Cargo.toml`) is a separate mechanism
that operates at the LLVM IR level before the linker runs. It enables whole-program optimisations
such as cross-crate inlining and constant propagation on functions that are used. It does
not remove unused functions marked `#[no_mangle]`, because the compiler treats those as
potentially callable from external code and preserves them. Dead-code removal for such functions
is solely the responsibility of `--gc-sections`.
