![](images/output-1.jpg)

<div style="page-break-after: always; break-after: page;"></div>

![](images/output-2.jpg)

<div style="page-break-after: always; break-after: page;"></div>

![](images/output-3.jpg)

<div style="page-break-after: always; break-after: page;"></div>

![](images/output-4.jpg)

<div style="page-break-after: always; break-after: page;"></div>

![](images/A4TitlePage.jpg)

<div style="page-break-after: always; break-after: page;"></div>

![](images/output-4.jpg)

<div style="page-break-after: always; break-after: page;"></div>

# Table of Content

[TOC]

<div style="page-break-after: always; break-after: page;"></div>


# Tool Chains


## Part 1: Embedded development environment setup


### Aims

Our overall goal is to create a free-standing Rust application. However, before we can get started with this task, we will need to set-up the Rust development environment for embedded targets.


### Background

A typical Rust installation is assuming that you are going to develop and execute code on a "big" processor, the likes of x86 or Aarch64. Additionally it is generally assumed that this application will be executing atop of a fully fledged operating system such as Linux, Microsoft-Windows, Apple-OSX and others.
As it happens, a free-standing application, as the name indicates, is free standing! In other words no OS are required to execute it. Additionally, free-standing applications generally run on micro-controllers or real-time processors instead of applications' processors.
For these reasons we will need to set-up our Rust development environment accordingly.


### Actions

#### 1.1 Installation

For practical reasons, we will assume you are already familiar with the generic Rust tool-chain install procedure and that you already have the basic x86 (or similar) Rust environment available on your computer. To check if this is indeed the case, you can issue the command:

```console
rustup show
```

This command will list the default host architecture as well as the currently installed tool-chains.

If the command isn't successful, you will have to install `rustup` on your computer by following the instructions found here:

`https://rust-lang.org/tools/install`

- Assuming you have rustup installed we will now insure that the tool-chain is up to date by issuing the command:

```console
rustup update
```

Next we will want to install the binary utilities required for various images and objects manipulation operations. In particular we will want to use the nm, size, objdump, readobj, objcopy.

- Strictly speaking, these listed utilities exist in the gnu world. For instance the disassembly utility `arm-none-eabi-objdump` can be used instead of the alternative `cargo objdump`. Nevertheless, for practical reasons, we will use those that are packaged with cargo. To install those, we will issue the following commands:

```console
cargo install cargo-binutils
rustup component add llvm-tools
```

- Next, you will need to install the ubiquitous embedded software development utilities:

```console
sudo apt-get install binutils-arm-none-eabi gcc-arm-none-eabi
```

- For good measure we will also install an alternative command to `readelf` called elf-info.

```console
cargo install elf-info
```


#### 1.2 Environment configuration

The Rust compiler needs to be configured for recompilation. Thankfully, with the Rust tool chain, it is simply a matter of adding target processors' architectures.

- We can visualise the list of target that can currently be supported by the Rust compiler with the command:

```console
rustc --print target-list | column
```

For following exercises, we will add both the Arm v6m and v7em. The v6m architecture is used by both Cortex-M0 and Cortex-M0+ based MCUs.

- For the v7em architecture we will want to add the support for hardware accelerated floating point operations. This specific architecture is used for Cortex-M4 and Cortex-M7 based micro-controllers.

```console
rustup target add thumbv6m-none-eabi thumbv7em-none-eabihf thumbv7m-none-eabi
```

This target triple notation indicates that:

1. We want to used the Thumb2 instruction set (only one available inside a Cortex-M)
2. We do not intend to rely on any operating system (bare-metal)
3. We want to use the embedded binary interface definition with added support of hardware based floating point units


## Part 2: Developing a free standing Rust application


### Aims

We want to de-couple from the operating system. Consequently, we will need to disable the automatic inclusion of the standard library through the `no_std` attribute. We will also have to specify our application's entry point and finally provide a panic mechanism.


### Background

A bare-metal application does not depend on any operating system features. This means that we can’t use threads, files, heap memory, the network, random numbers, standard output, or any other features requiring OS abstractions or specific hardware.
However, by default, all Rust crates link the standard library, which depends on the operating system. As a consequence, we are going to purposely disable these features such that our application will become free-standing.
The steps demonstrated here, are generally not required when using special purpose bare-metal runtime crates such as `cortex-m-rt` crate or `riscv-rt` or `esp-riscv-rt` and many others. Nevertheless, this is fundamental knowledge for low level Rust code development.


### Actions


#### 2.1 Creating a new Rust project

- Navigate to the `01_Tool-chains` directory

- Using the command line, create a new Rust project named `app`. Ensure it's an executable binary using the --bin flag.

```console
cargo new --bin app
```

After running the cargo command, cargo creates the following structure:

```console
app
├── Cargo.toml
└── src
    └── main.rs
```

A bin crate was created by default (i.e. not a library crate). At this point we could execute a `cargo build` or `cargo run` however, everything is being compiled to run on your computer as opposed to your target MCU.

The `Cargo.toml` contains the crate configuration, for example the crate name, the author, the semantic version number, and dependencies. The `src/main.rs` file contains the root module of our crate and our main function.


#### 2.2 The `no_std` attribute

As mentioned earlier, currently the crate implicitly links the standard library. We will need to prevent this from taking place by adding the `no_std` attribute.

The `#![no_std]` is a crate level attribute that indicates that the crate will link to the core crate instead of the std crate. The core crate is a subset of the std crate that makes zero assumptions about the system the program will run on. As such, it provides APIs for language primitives like floats, strings and slices, as well as APIs that expose processor features like atomic operations and SIMD instructions. However it lacks APIs for anything that involves heap memory allocations and I/O.

- Add the `#![no_std]` to the existing code inside the `main.rs` file. Your main file should now look like this:


```rust
#![no_std]

fn main() {
    println!("Hello, world!");
}
```

- Build the application with the command:

```console
cargo build --target thumbv6m-none-eabi
```

You should get an compilation error related to the use of the `println!()` macro. The reason for this error is that the `println!()` macro is part of the standard library, which we no longer included.

- At this point in time we don't intend to print anything. We will examine logging in a later exercise; As a result, we can simply **remove** the `println!()` statement from our code.

- Build the application with the command:

```console
cargo build --target thumbv6m-none-eabi
```

Now, the compiler is complaining about a missing panic handler (`#[panic_handler]`). We will discuss panic handlers in detail in the coming lectures. For now an easy way to understand the purpose of a panic handler is: The place where your application goes to die. This can happen for example, when we get an unsuccessful `unwrap()` call or an out of bounds array access.

In a `no_std` application we have a requirement to specify how, are we intending to deal with a panic? Indeed, there are many ways to go about it (breakpoint, loop, UART message, semihosted message, etc.).


#### 2.3 Panic implementation

Since we need to provide an implementation for our panic handler. We have a couple of alternative available to us:

1. Use an existing implementation from `crates.io`
2. Make our own from scratch

- Inside your web-browser, navigate to [https://crates.io](https://crates.io) and perform a search for `panic_impl`.

You will see numerous implementations available. A commonly used one, due to its simplicity is the `panic-halt` crate. This crate simply loops forever when a panic occurs. Other options are available such as `panic-abort`, `panic-semihosting`, `panic-probe`, `panic-itm` and many more.

For this exercise, we will do the hard work ourselves! As such we will create a `panic()` function preceded by the attribute `#[panic_handler]`. This function can only exist **once** inside your program.

The generalised signature of a panic handler function is : `fn(&PanicInfo) -> !`, where `PanicInfo` is a struct containing information about the location of the panic.

- Add the following code to your `main.rs` file:

```rust
use core::panic::PanicInfo;

#[panic_handler]
fn panic(_info: &PanicInfo) -> ! {
    loop {}
}
```

- Build the application with the command:

```console
cargo build --target thumbv6m-none-eabi
```

Stone the crows! A new error has surfaced... This time the compiler indicates that the `main()` function requires the use of the standard library. Indeed, the `main()` function isn't an anodyne function, it carries a lot of baggage with it. When you use it, your compiler and linker tool will provide a significant amount of decoration code to accommodate it (a run-time to call it).

Since the function `main()` is problematic for a standalone application, we will simply indicate to the compiler that we don't have a `main()` function as it understands it.

- To do so, we will add the attribute `#![no_main]` to our code as well as remove the `main()` function altogether.

We now need to provide the compiler with a function that will contain our code instead of the `main()` function.

#### 2.4 Defining the application's entry point

Every linked application requires an entry point. Entry points define where an application starts executing. Entry points can be defined in various ways; For instance, via linker scripts command or a linker command line argument. An alternative way to provide an explicit entry point is to create a function named `_start()` this is recognised as an entry point by the linker when other methods have not been specified.

For bare-metal applications it often the case that the reset handler is defined as the entry point of an application. However in this exercise we will purposely keep things simple and simply use the `_start()` function.


- Create a function called `_start()` inside your `main.rs` file as shown here:

```rust
#[unsafe(no_mangle)]
pub unsafe extern "C" fn _start() -> ! {
    loop {}
}
```

This requires a bit of clarification. The `unsafe extern "C"` indicates to the compiler that it should use the C calling conventions for this function instead of those defined by Rust (currently unstable). In other words this defines what registers are used for the function's arguments as well as some details about stack pointer alignment requirements that we do not need to know at this point.

The attribute `#[unsafe(no_mangle)]` indicates to the compiler that it should not use name mangling for the function's name in order to remain consistent with our required C interface and the linker's expected entry point's name.

Lastly, the "!" indicates that this function is never intended to return. This is a typical scenario for bare-metal applications.

#### 2.5 Final build for the standalone app

- Build the application with the command:

```console
cargo build --target thumbv6m-none-eabi
```

Huzzah! If all went according to plan, you should now be greeted with a compiler message indicating that the compilation was successful.

```console
> cargo build --target thumbv6m-none-eabi
Finished dev [unoptimized + debuginfo] target(s) in 0.00s
```

Given, this app doesn't do anything of any use besides setting the template for the development of free-standing applications (`no_std`). Nevertheless we will now be able to use something similar to this or even simpler to create our own bare-metal Rust programs.


#### 2.6 Did this really work?

To prove that this method is sound we could implement a simple program and disassemble it to check if indeed we generated something useful.

For this example to remain simple, we are going to program the Cortex-M0 SysTick timer, enable it and simply let it run.

- Modify your `main.rs` file with the following code:

```rust
#![no_std]
#![no_main]

use core::panic::PanicInfo;

const SYSTICK: u32 = 0xE000E010; // SysTick Base Address
const SYST_RVR: *mut u32 = (SYSTICK + 0x4) as *mut u32; // SysTick Reload Value Register
const SYST_CVR: *mut u32 = (SYSTICK + 0x8) as *mut u32; // SysTick Current Value Register
const SYST_CSR: *mut u32 = SYSTICK as *mut u32; // SysTick Control and Status Register

#[panic_handler]
fn panic(_info: &PanicInfo) -> ! {
    loop {}
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn _start() -> ! {

    // Disable SysTick timer and clear its current value
    unsafe {
        SYST_CSR.write_volatile(0);
        SYST_CVR.write_volatile(0);
    }

    // Set reload value for a 1 second delay assuming a 16MHz CPU clock
    const RELOAD_VALUE: u32 = 16_000_000 - 1;
    unsafe {
        SYST_RVR.write_volatile(RELOAD_VALUE);
    }

    // Enable SysTick timer with processor clock
    unsafe {
        SYST_CSR.write_volatile(0x5);
    }

    loop {
        // Poll the COUNTFLAG to check if SysTick has counted to 0 since the last read
        if unsafe { SYST_CSR.read_volatile() } & (1 << 16) != 0 {
            // SysTick has counted down to 0, indicating a 1-second delay
            // Here you could toggle an LED
        }
    }
}
```

- Build the application with the command:

```console
cargo build --target thumbv6m-none-eabi
```

- Examine the type of binary generated with the command:
```console
elf target/thumbv6m-none-eabi/debug/app header
```

This should tell you that this is an Arm executable in ELF format.

- You can now quickly check the image's content with:

```console
cargo objdump --bin app --target=thumbv6m-none-eabi -- --disassemble --source
```

This probably looks very cryptic to you if you are not familiar with assembly but the interleaved rust instructions should be a good source of guidance. This demonstration should prove that indeed we were able to create a free-standing application.


## Part 3: Image and object file manipulations


### Aims

Now that we have successfully built a free-standing application we may need to perform a number of operations typically related to embedded software development such as examining the content of our object files, along with some introspection tasks.

### Background

Unlike plain-vanilla software development, embedded software development requires the engineer to have a much deeper understanding of how the image was created, how much and which memory resources are being used. Additionally, it might also be necessary to reduce the size of an binary file and even translate it to other formats.


### Actions


#### 3.1 Analysing Section Sizes with `cargo size`

- To get a detailed view of how much space each section of your binary occupies, use the `cargo size` command as follows:

```sh
cargo size --bin app --target thumbv6m-none-eabi
```

This command provides a summary of the sizes of all sections within your binary. Take note of the sizes of the code, data and zero initialised (bss) sections. Understanding the distribution of space usage across different sections can help in identifying areas for optimization.

#### 3.2 Listing Symbols with `cargo nm`

- To delve deeper into the symbols within your binary, the following command can be used:

```sh
cargo nm --bin app --target thumbv6m-none-eabi
```

This command lists all symbols in the binary, demangling their names for better readability and sorting them alphabetically. Due to the simplicity of our code, you should only be able to see a single `_start` symbol.

- However, if we restructure our code, adding a `systick_init()` function (as shown bellow); and re-run the `build` and `nm` cargo sub-commands, you will now see symbols for the two functions:

```rust
#![no_std]
#![no_main]

use core::panic::PanicInfo;

const SYSTICK: u32 = 0xE000E010; // SysTick Base Address
const SYST_RVR: *mut u32 = (SYSTICK + 0x4) as *mut u32; // SysTick Reload Value Register
const SYST_CVR: *mut u32 = (SYSTICK + 0x8) as *mut u32; // SysTick Current Value Register
const SYST_CSR: *mut u32 = SYSTICK as *mut u32; // SysTick Control and Status Register

#[panic_handler]
fn panic(_info: &PanicInfo) -> ! {
    loop {}
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn _start() -> ! {
    systick_init();

    loop {
        // Poll the COUNTFLAG to check if SysTick has counted to 0 since the last read
        if unsafe { SYST_CSR.read_volatile() } & (1 << 16) != 0 {
            // SysTick has counted down to 0, indicating a 1-second delay
            // Here you could toggle an LED or perform some other operation
            // For this example, we'll just continue looping
        }
    }
}

#[unsafe(no_mangle)]
fn systick_init() {
    // Disable SysTick timer and clear its current value
    unsafe {
        SYST_CSR.write_volatile(0);
        SYST_CVR.write_volatile(0);
    }

    // Set reload value for a 1 second delay assuming a 48MHz CPU clock
    // The SysTick is a 24-bit timer, so the reload value must not exceed 0x00FFFFFF.
    const RELOAD_VALUE: u32 = 16_000_000 - 1; // Adjust the clock speed accordingly
    unsafe {
        SYST_RVR.write_volatile(RELOAD_VALUE);
    }

    // Enable SysTick timer with processor clock
    unsafe {
        SYST_CSR.write_volatile(0x5);
    }
}
```

**Note**: Observe how we are also directing to the compiler to avoid name mangling for the `systick_init()` function. If you are of an inquisitive disposition, you could remove this attribute to see the mangled version generated by the Rust compiler.

#### 3.3 Exploring Binary Sections with `cargo readobj`

- To get a comprehensive list of all sections in your binary, run:

```sh
cargo readobj --bin app --target thumbv6m-none-eabi  -- --sections
```

> A refresher on ELF linker sections
>
> - `.text` contains the program instructions
> - `.rodata` contains constant values like strings
> - `.data` contains statically allocated variables whose initial values are *not* zero
> - `.bss` also contains statically allocated variables whose initial values *are* zero

This command lists all of the sections fond inside the image file. Note the presence of the code section (.text). Take a note of the size of the `.rodata` section for a later comparison.

- We can modify the code to include a `static` variable and some dummy code accessing the data to prevent the compiler from optimising it away:

```rust
#![no_std]
#![no_main]

use core::panic::PanicInfo;

#[unsafe(no_mangle)]
pub static MY_DATA: u32 = 0xDEADBEEF;

const SYSTICK: u32 = 0xE000E010; // SysTick Base Address
const SYST_RVR: *mut u32 = (SYSTICK + 0x4) as *mut u32; // SysTick Reload Value Register
const SYST_CVR: *mut u32 = (SYSTICK + 0x8) as *mut u32; // SysTick Current Value Register
const SYST_CSR: *mut u32 = SYSTICK as *mut u32; // SysTick Control and Status Register

#[panic_handler]
fn panic(_info: &PanicInfo) -> ! {
    loop {}
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn _start() -> ! {

    unsafe {
        // Volatile read to ensure the data is considered used
        let _ = core::ptr::read_volatile(&MY_DATA as *const u32);
    }

    systick_init();

    loop {
        // Poll the COUNTFLAG to check if SysTick has counted to 0 since the last read
        if unsafe { SYST_CSR.read_volatile() } & (1 << 16) != 0 {
            // SysTick has counted down to 0, indicating a 1-second delay
            // Here you could toggle an LED or perform some other operation
            // For this example, we'll just continue looping
        }
    }
}

#[unsafe(no_mangle)]
fn systick_init() {
    // Disable SysTick timer and clear its current value
    unsafe {
        SYST_CSR.write_volatile(0);
        SYST_CVR.write_volatile(0);
    }

    // Set reload value for a 1 second delay assuming a 48MHz CPU clock
    // The SysTick is a 24-bit timer, so the reload value must not exceed 0x00FFFFFF.
    const RELOAD_VALUE: u32 = 16_000_000 - 1; // Adjust the clock speed accordingly
    unsafe {
        SYST_RVR.write_volatile(RELOAD_VALUE);
    }

    // Enable SysTick timer with processor clock
    unsafe {
        SYST_CSR.write_volatile(0x5);
    }
}
```

Re-build the executable and re-run the `readobj` sub-command. This time, you should find an additional section of the `.rodata` kind. Its size is 4 bytes greater that the previously recorded value; Corresponding to a `u32` value. Note how a static variable exists inside the image file; However the `const` are not visible. This is the substantive difference between a `static` and a `const` object in Rust.


#### 3.4 Disassembling Code with `cargo objdump`

- It would be interesting to see how is the `static` value is represented inside the image file. For this, we can disassemble the file with the following command:

```console
cargo objdump --bin app --target thumbv6m-none-eabi -- -s -j.rodata -t | less
```

This command disassembles the image file. See if you can find the section containing the static value MY_DATA. Can you correlate what you see in the disassembly with the original Rust code? Can you think of a way to change the section type from being a `.rodata` to a `.data` instead?


#### 3.5 Converting to Raw Binary Format with `cargo objcopy`

- For deploying on embedded systems, it's often necessary to have your program in a raw binary format. Achieve this conversion using `cargo objcopy`:

```console
cargo objcopy --bin app --target thumbv6m-none-eabi  -- -O binary app.bin
```

This command converts your ELF binary (`app`) into a raw binary format (`app.bin`). This is a crucial step for embedded systems when we consider factors like bootloader compatibility and memory layout.


#### 3.6 Reducing Binary Size with `cargo strip`

- To remove all symbols from your binary, thus reducing its size for deployment, use `cargo strip`:

```sh
cargo strip --bin app --target thumbv6m-none-eabi -- -o app_stripped
```

This creates a new binary (`app_stripped`) without any debug symbols. You can now compare the sizes of both the original `app` with the command: `ls -lt ./target/thumbv6m-none-eabi/debug/` with the size of the generated `app_stripped` file found in the current directory.


## Part 4: Executing embedded Rust code inside an emulated environment

### Aims

We now want to execute our program on a micro-controller. For this step we are going to use the very popular processor/system emulator QEMU. In this exercise we have settled on the NRF51 device from Nordic.
Before we can go ahead and load our application on a micro-controller we will need to place the vector table, code and data sections of our image files at very specific memory locations.

### Background

Having a free-standing application that compiles is certainly a step forward. Nevertheless, this in itself isn't sufficient to run our program. Some fundamental elements still need to be put in place. An embedded application requires a vector table, pointing to the reset and exception handlers, a linker script indicating the placements of each sections contained inside the image file.
Lastly, it would be ideal if we could get some information about our code's execution. This can be achieved through a mechanism called semi-hosting.


### Actions


#### 4.1 Getting a virtual hardware environment up and running

- To test if QEMU is already installed inside your environment you can issue the command:

```console
qemu-system-arm -M help
```

This will display all of the available emulated Arm machines. QEMU isn't limited to Arm processors and can be used to emulate many more architectures. For now however, we will limit ourselves to using Arm based MCUs.

- If you are not using the provided VM, you will have to install QEMU with your package manager. For instance with a UBUNTU/Debian operating system, use the command:

```console
sudo apt install qemu-system-arm
```

- Make sure the version you have installed is >= 8.2.94. If your package manager does not offer an up-to-date version, you can perform a compilation from sources. More information on installing QEMU from source can be found here:

```console
https://www.qemu.org/download/
```

Earlier in this exercise, we successfully compiled our free-standing application but you might have noted that we did not provide any linker scripts or even vector table definition. In other words the linker used default settings to generate our image.
This is unfortunately not sufficient for an application to run on hardware. As a result we will now add the last finishing touches to our project before we can run it inside the QEMU microbit emulator.


#### 4.2 Creating a minimal vector table

A minimal vector table in a cortex-m has a reset handler function inside of it. That reset handler is invoked automatically by the processor at boot time. To create this table, we will need to rely both on some Rust code and the linker script.

- Inside the existing `main.rs` file, add the following code by the end of the file.

```rust
// The reset vector, a pointer into the reset handler
#[unsafe(link_section = ".vector_table.reset_vector")]
#[unsafe(no_mangle)]
pub static RESET_VECTOR: unsafe extern "C" fn() -> ! = _start;
```

In this code, we are creating a function pointer `RESET_VECTOR` and assigning it the address of the `_start` function. Once done, we provide an explicit section name `.vector_table.reset_vector` for this static value. This will then be used inside of the linker script to manually assign a location for this static variable.

#### 4.3 Adding a linker script to the free-standing application

At the root of your project's directory (in the same directory as the `Cargo.toml` file) create a new file called `link.x`. Add the following code to this file:

```c
/* Memory layout of the NRF51 microcontroller */
/* 1K = 1 KiBi = 1024 bytes */
MEMORY
{
  FLASH : ORIGIN = 0x00000000, LENGTH = 256K
  RAM : ORIGIN = 0x20000000, LENGTH = 16K
}

/* The entry point is the reset handler */
ENTRY(_start);

EXTERN(RESET_VECTOR);

SECTIONS
{
  .vector_table ORIGIN(FLASH) :
  {
    /* First entry: initial Stack Pointer value */
    LONG(ORIGIN(RAM) + LENGTH(RAM));

    /* Second entry: reset vector */
    KEEP(*(.vector_table.reset_vector));
  } > FLASH

  .text :
  {
    *(.text .text.*);
  } > FLASH

  .rodata : ALIGN(4)
  {
    *(.rodata .rodata.*);

    . = ALIGN(4);
  } > FLASH

  .data : ALIGN(4)
  {
    . = ALIGN(4);
    *(.data .data.*);
    . = ALIGN(4); /* 4-byte align the end (VMA) of this section */
  } > RAM AT>FLASH

  /DISCARD/ :
  {
    *(.ARM.exidx .ARM.exidx.*);
  }
}

```

The description of a linker script goes beyond the scope of this exercise and will be discussed in later lectures. Nevertheless, for the sake of clarity we can see a `MEMORY` keyword, used to define the memory layout of our device according to the data book of that MCU.
The keyword `ENTRY` defines an explicit entry point for our application. In this case `_start`. Finally the Keyword SECTIONS defines the location of output sections, made up from input sections. In simpler words, the `SECTIONS` allows us to explicitly position code and data inside the image file and the memory during execution time.
In this particular case, the output section `.vector_table` will be located at 0x0 and its first element will be the top address of the RAM (the stack start address). More importantly, the second entry refers to the symbol we defined inside the Rust `main.rs` file: `.vector_table.reset_vector` and we are indicating that it will be placed straight after the stack pointer value; at the address 0x4.

#### 4.4 Providing the linker script to the Cargo build utility

Although, it is possible to provide information about the targeted device and the chosen linker script to Cargo, in practice it is cumbersome. For this reason we will create a helper file used by Cargo during the build process.
This file will provide the typical information needed for cross compiling a project.

- At the top of your project (next to the `src` directory) create a new directory called: `.cargo`

```console
mkdir .cargo
```

- Inside this directory, create a new file called: `config.toml` and copy the following code inside it:

```toml
[target.thumbv6m-none-eabi]
rustflags = ["-C", "link-arg=-Tlink.x"]

[build]
target = "thumbv6m-none-eabi"

```

This is it! We can now build and flash our application, we have all of that we need to do so. However, the result would not be very spectacular since nothing will be displayed.
In the next and last step of this exercise we are going to add our first (no_std) crate to our project to give us printing super powers. Once done, we should be able to run our program and witness it in all of its deserved glory.


#### 4.5 Enable semi-hosting in your applications

We will need to tell cargo about our new required dependencies. This is done inside the `Cargo.toml` file at the top of you project.

- Open the file and alter the file such that it looks like this:

```toml
name = "app"
version = "0.1.0"
edition = "2021"

[dependencies]
cortex-m-semihosting = "0.5.0"
```

This informs Cargo of the `cortex-m-semihosting` dependency.


#### 4.6 Using semi-hosting inside your program

Now that we have added the semi-hosting crate to our dependencies, we can use it inside our `main.rs` file.

- Include the following use clause inside your code.

```rust
use cortex_m_semihosting::hprintln;
```

With this in place, we can now call this function just like a `println!()` macro. Inside the main code loop add message like this:

```rust
hprintln!("Old school Blink!\n");
```

All in all, your program should look like this:

```rust
#![no_std]
#![no_main]

use core::panic::PanicInfo;
use cortex_m_semihosting::hprintln;

#[unsafe(no_mangle)]
pub static MY_DATA: u32 = 0xDEADBEEF;

const SYSTICK: u32 = 0xE000E010; // SysTick Base Address
const SYST_RVR: *mut u32 = (SYSTICK + 0x4) as *mut u32; // SysTick Reload Value Register
const SYST_CVR: *mut u32 = (SYSTICK + 0x8) as *mut u32; // SysTick Current Value Register
const SYST_CSR: *mut u32 = SYSTICK as *mut u32; // SysTick Control and Status Register

#[panic_handler]
fn panic(_info: &PanicInfo) -> ! {
    loop {}
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn _start() -> ! {

    hprintln!("Hello, world!");

    unsafe {
        // Volatile read to ensure the data is considered used
        let _ = core::ptr::read_volatile(&MY_DATA as *const u32);
    }

    systick_init();

    loop {
        // Poll the COUNTFLAG to check if SysTick has counted to 0 since the last RELOAD_VALUE
        if unsafe { SYST_CSR.read_volatile() } & (1 << 16) != 0 {
            // SysTick has counted down to 0, indicating a 1-second delay
            // Here you could toggle an LED or perform some other operation
            // For this example, we'll just continue looping
            hprintln!("Old school Blink!\n");
        }
    }
}

#[unsafe(no_mangle)]
fn systick_init() {
    // Disable SysTick timer and clear its current value
    unsafe {
        SYST_CSR.write_volatile(0);
        SYST_CVR.write_volatile(0);
    }

    // Set reload value for a 1 second delay assuming a 48MHz CPU clock
    // The SysTick is a 24-bit timer, so the reload value must not exceed 0x00FFFFFF.
    const RELOAD_VALUE: u32 = 16_000_000 - 1; // Adjust the clock speed accordingly
    unsafe {
        SYST_RVR.write_volatile(RELOAD_VALUE);
    }

    // Enable SysTick timer with processor clock
    unsafe {
        SYST_CSR.write_volatile(0x5);
    }
}

// The reset vector, a pointer into the reset handler
#[unsafe(link_section = ".vector_table.reset_vector")]
#[unsafe(no_mangle)]
pub static RESET_VECTOR: unsafe extern "C" fn() -> ! = _start;
```

We will now rebuild our free-standing app with the simple command:

```console
cargo build
```


#### 4.7 Launching the Application in QEMU

Invoke QEMU to simulate the microbit (NRF51 MCU) and execute your application with semihosting enabled for console output. Open a terminal and run the following command:

```console
qemu-system-arm \
          -cpu cortex-m0 \
          -machine microbit \
          -nographic \
          -kernel target/thumbv6m-none-eabi/debug/app \
          -semihosting-config enable=on,target=native
```

The `-semihosting` flag enables semihosting support, and `-nographic` disables graphical output, directing any semihosting output to the console. The `target=native` specifies that the semihosting operations should be directed to the native system on which QEMU is running. Essentially, it means that the semihosting calls made by the guest will be handled by the host as if they were originating from a native application on the host.

Following this command you should see the iconic "Hello World" message being printed via a semihosted call. This is followed by calls to the blinky message at one seconds intervals.
This demonstrates the use of the SysTick timer inside the MCU, as well as the ability to communicate via semihosting.

If you want to, you can try to use common monitor mode commands to control the virtual platform. To do so, toggle to the monitor mode by typing:

```console
Ctrl + a
c
```

At this point you will see the prompt `(qemu)` displayed. You can now try the commands:

```console
info registers
system_reset
```

#### 4.8 Terminating the QEMU application

When in console mode (qemu), you can type: `quit` to exit the qemu emulation.

#### 4.9 If you have time: Exiting QEMU from the Rust code

For a fun experiment, you could modify the existing Rust code to include a mechanism for exiting the application on a specific condition.
To this effect, the semihosting crate we have added to our project in an earlier step, has a module called `debug` that can be used to terminate a QEMU session.
You can find the documentation for this module here:

`https://docs.rs/cortex-m-semihosting/0.5.0/cortex_m_semihosting/debug/index.html`

Following the instructions found on this site and your existing knowledge:

1. Bring the `debug` module in scope inside your `main.rs` file
2. Add a counter variable inside your `_start` function to count the number times we have blinked
3. When the count has reached 10, you should use the successful exit code to exit the application
4. Rebuild and re-run the application
5. Verify the you see the expected behaviour


# Project Configuration and Hardware Platforms


## Part 1: Creating the base files and folders


### Aims

In this exercise we will look at creating a typical project with its supporting files. This time however, we are going to adopt a more pragmatic approach, relying on existing embedded crates to facilitate the process.


### Background

A typical embedded rust project will have a well defined directory structure and a mandatory set of files.
Besides the application itself, a number of files will be used to manage packages' dependencies as well as provide tool configuration.
The project itself will be a simple piece of code, configuring an internal peripheral called the SysTick timer. Using the polling method, we will create a delay function that we can then use to print semi-hosted messages at a defined time interval.
For added, fun we will merge an assembly project using a `build.rs` script and call assembly functions from our main Rust program. Lastly, we will use features to select implementation variations of out application at compile-time.

*The Systick Timer Basics*

In order to implement an accurate time keeping, the ARM's Cortex-M SysTick timer can be used. The SysTick timer is a 24-bit hardware counter, and is part of Cortex-M cores. It is documented by the [ARMv7M Architecture Reference Manual](https://developer.arm.com/documentation/ddi0403/ee/?lang=en). Looking at the documentation, it can be seen that SysTick has four registers:

- SYST_CSR - used to enable/disable systick
- SYST_RVR - an initial counter value
- SYST_CVR - a current counter value, decremented on each clock cycle
- SYST_CALIB - calibration register (RO) indicating how may ticks are needed to reach 10 ms


### Actions


#### 1.1 Base project's creation

- Navigate to the `Project-configuration` directory

- Create a bare bones' project with the command:

```console
cargo new systick_polling
```

You should now have the following directory structure on you disk:

```console
   ┌─ main.rs
┌─ src
├─ Cargo.toml
systick_polling
```

#### 1.2 Adding dependencies to `Cargo.toml`

- Inside the `[dependencies]` section add the general hardware support libraries:

```
cortex-m = "0.7.2"
cortex-m-rt  = "0.6.13"
```
- Next we will add a Hardware Abstraction Layer supporting the targeted MCU; In this case the nrf51

```
nrf51-hal = {version = "0.18.0", features = ["rt"]}
```

**Note**: The feature field of the `nrf51-hal` crate is set to "rt". This done to insure that the necessary runtime setup code related to this MCU is included. In particular the vector table's entries.

- As a last dependency, you will need to add a crate used to provide semi-hosting capabilities for printing user messages onto a console window with the following entry:

```
cortex-m-semihosting = "0.5.0"
```

#### 1.3 Completing the `config.toml` file

The `config.toml` file will contain information related to compilation in an embedded environment, such as target device, compiler and linker command line arguments.

- At the root of your project, create a directory called `.cargo`

`mkdir .cargo`

- Create a inside the `.cargo` directory, create a `config.toml` file

`touch .cargo/config.toml`

We will now edit the `config.toml` file to provide compiler and linker additional information such as the targeted processor architecture, optimisation levels and linker script location.

- Provide the `build` section to inform the compiler of the targeted CPU architecture as well as the architecture binary interface used. Add the following code at the top of the `config.toml` file

```toml
[build]
target = "thumbv6m-none-eabi"
```

- Provide the specific linker argument when compiling for the `thumbv6m` architecture

```toml
[target.thumbv6m-none-eabi]
rustflags = [ "-C", "link-arg=-Tlink.x", ]
```

- Provide the compilation option to be used when compiling for release

```toml
[profile.release]
opt-level = "z"  # Optimize for size
lto = true
```

Many more options can be specified in this configuration file. For now, however this will be sufficient to compile and link our embedded application.


#### 1.4 Creating a mini linker script

For this exercise we will be using the Nordic nRF51822 MCU. The documentation for this micro-controller can be found here:
[Technical reference manual](https://docs.nordicsemi.com/bundle/nRF51-Series/resource/nRF51822_PS_v3.4.pdf).

According to the documentation, we can see the memory map configuration indicating that the code section (inside FLASH) is placed at address 0x0. Similarly, the RAM section is placed at 0x20000000.
Furthermore, this chip has 16K of RAM and 128K of FLASH. From this information we can create a very simple linker script skeleton.

- At the root of your project, Create a file called `memory.x`

```console
touch memory.x
```

- Add the following memory description to the `memory.x` file

```C
MEMORY
{
FLASH : ORIGIN = 0x00000000, LENGTH = 128K
RAM : ORIGIN = 0x20000000, LENGTH = 16K
}
```


#### 1.5 Completing the declarations of the `main.rs` file

- Open the `main.rs` file and replace its existing content with:

```rust
fn main() -> ! {
  loop {}
}
```

We will now need to provide the crate wide attributes for this application. In our case the `#![no_std]` attribute, indicating that we do not rely on the Rust standard library. Additionally, the `#![no_main]` crate wide attribute, indicating to cargo that there isn't a standard `main()` function like the one we use in a standard (non bare-metal) applications.

At the top of the `main.rs` file, add the lines:

```rust
#![no_std]
#![no_main]
```

The next step in the creation of our application is the declarations of items we intend to use in this code.

- Declare the use of semi-hosting functionalities to help us print debug messages as well as optionally, cleanly terminate the execution of processor emulator.

```rust
use cortex_m_semihosting::hprintln;
use cortex_m_semihosting::debug::{self, EXIT_SUCCESS, EXIT_FAILURE};
use panic_semihosting as _;
```

**Note**: For this exercise we have decided to use a `panic!()` implementation the relies on semi-hosting. As a result when a panic occurs, a message will be displayed on the debugging console.

- We have seen in earlier exercises that an embedded Rust application does not have a regular `main()` function. The `main()` function isn't a function like all others. When the linker sees a `main()` function it the code, it creates additional code inside the image to provide a runtime environment. Unfortunately, this runtime environment assumes the existence of an underlying operating system. This of course will not be suitable for a bare-metal application. This part of the reason why we have used the `#![no_main]` crate attribute. Nevertheless, our application like any application requires an entry point. To create one, we will use an attribute macro provided by the `corte-m-rt` crate called: `#[entry]`. To this effect we first of all have to declare our intention to use it with the statement:

```rust
use cortex_m_rt::entry;
```

- In this exercise we intend to create a delay. We will do this in two different ways. One of which relies on the existence of a core peripheral called the SysTick timer. A 24 bit timer with a section of two clock sources. We will need to declare our intention to use it with the statement:

**Note**: An exhaustive list of available peripherals inside a cortex-m crate is available here: [cortex-m crate's peripherals](https://docs.rs/cortex-m/latest/cortex_m/peripheral/struct.Peripherals.html).

```
use cortex_m::{
    peripheral::{syst::SystClkSource, SYST},
};
```

- The last step in our use clause declarations is to declare the use of the MCU hardware abstraction level with a minimal set of useful items (the prelude):

```rust
use nrf51_hal::{
    prelude::*,
};
```


#### 1.6 Abstracting the system timer

The application, in this exercise, will make use of a core peripheral. However, we will not use **unsafe** register-level code but instead we will use an API provided by the `cortex-m` crate.
We will focus on the `SYST` peripheral described here: [Systick timer](https://docs.rs/cortex-m/latest/cortex_m/peripheral/struct.SYST.html).
Although we want to use the system timer, we will also want to specialise its use by turning it into a simple milliseconds delay generator. To do so, we are going to create a Rust struct containing the timer and we will then provide an access function that will create a delay.

- Create a Rust `struct` called `TickCounter` with a single field called `syst` of type SYST (the previously imported systick type)
- Create an `impl` block for the structure: `TickCounter`
- Inside the `impl` block create and `new()` associated function, taking two arguments:

```rust
mut syst: SYST
clocks: &SystClkSource
```

These two arguments are used to initialise the systick timer instance as we capture the timer for the core peripherals and provide a configuration value for its selected clock source.
In this example we decide to choose the core clock as the clock source instead of an external clock source (maybe not present in the MCU).

- Create a public `new()` associated function. This function, as expected, returns a value of type: `TickCounter`
- Inside the `new()` function, set the clock source for the `syst` systick timer mutable argument. To perform this step, pass: the `*clocks` value via the `set_clock_source()` method. For more info see: [Systick timer documentation](https://docs.rs/cortex-m/latest/cortex_m/peripheral/struct.SYST.html#method.set_clock_source).
- Return from the `new()` associated function, an instance of the `TickCounter` class containing the newly configured `syst` object.

```rust
TickCounter { syst }
```

You have now created a constructor for the timer that simply provides the clock configuration. We will now want to create an access function used to create a programmable delay.

- Create a public method for the `TickCounter` class, called `delay_ms` with the following arguments:

```rust
&mut self
time_ms: u32
```
The `time_ms` represents the number of milliseconds we want this delay function to take.

With the help of the crate's documentation, the implementation of the function itself is fairly trivial the steps are as follows:

1. Set the **reload** value of the timer (`self.syst`) to: `time_ms*(16000000/1000) -1` . This assumes a core clock of 16 MHz according to the nrf51 documentation.
2. **Clear** the current value of the timer (`self.syst`)
3. **Enable** the counter (`self.syst`)
4. Iterate in a loop until you detect that the value of the timer (`self.syst`) has **wrapped**. Here, you may want to print a message onto the console window at each iteration, to keep you informed such as:

```rust
hprintln!("Waiting for time")
```

5. **Disable** the timer (`self.sys`)
6. Return

This concludes the creation of the `TickCounter` `impl` block.


#### 1.7 Providing the `main()` function

Now that we have an specialised version of the SysTick timer, creating our application will be child's play.
We will have to capture the core peripherals, create a Systick timer instance and simply use its `delay_ms()` method.

- Inside the `main.rs` function, capture the core peripherals with the following statement:

```rust
  let core_periphs = cortex_m::Peripherals::take().unwrap();
```

**Note**: We use the `take()` method to take sole ownership of the core using a **singleton design pattern** favoured in embedded Rust.

- You now need to create an mutable instance called: `systick` of the previously created `TickCounter` structure type. This is done using the `new()` associated function with the following argument:

```rust
core_periphs.SYST
&syst::SystClkSource::Core
```

And "voila!" the timer is created and ready to be used. What we now need, is to call the `delay_ms()` method from the `systick` object.

- Call `delay_ms()` of the `systick` object with the argument value set to 1000 (for one second).
- Add a semi-hosted message using `hprintln!()` to indicate that the waiting time is over.
- Exit the main program's execution with the following code:

```rust
debug::exit(EXIT_SUCCESS);

loop {}
```


#### 1.8 Running the application

Now that the project is complete, we can compile and execute the application.

- Compile the project with:

```console
cargo build
```

- Execute the program on an nrf51 processor with the following command:

```console
qemu-system-arm \
   -cpu cortex-m0 \
   -machine microbit \
   -nographic \
   -kernel target/thumbv6m-none-eabi/debug/systick_polling \
   -semihosting-config enable=on,target=native
```

You should now be able to see the printed messages on the console window as well as notice a delay between those messages.


## Part 2: Creating a build.rs script


### Aims

We now want to bring some flexibility to out program by improving the compilation process with the use of a dedicated compilation script called: `build.rs`.

### Background

As mentioned earlier, some cortex-m processors are implemented without a systick timer. We can provide a crude alternative by implementing a delay function in assembly code that will rely on the known execution time of a given assembly instruction to create the desired delay.
To make the process more seamless, we will also provide a build script in charge of building the assembly file ahead of the Rust compilation stage.

### Actions

#### 2.1 Creating the assembly file

Although, knowing assembly is certainly a valuable skill for embedded software development, in this example, we will not ask you to create an assembly function yourself. Instead we will provide you with a simple assembly file for you to use.

- In the root of your project (where `Cargo.toml` is located), create a new assembly file called `delay_cycles.S`

```console
touch delay_cycles.S
```

- Edit this file and add the following code:

```asm
.section .text
.global delay_cycles

delay_cycles:
1:  // Inner loop
    sub r0, r0, #1     // Subtract 1 from r0
    bne 1b              // If r0 is not zero, branch to inner loop start
    bx lr               // Return from function
```

This simple assembly code takes the value of the input argument (stored in r0 according to the Arm AAPCS) and decrements it until we have reached the value 0.
This function has 3 single cycle instructions (approx). Given that the MCU has a 72MHz core clock, one clock period would correspond to 13.89ns therefore 3 instructions will take 41.67ns to execute.
From this information you can easily determine how many iterations are needed to reach a desired delay.

#### 2.2 Creating a build script

We now want to be able to assemble the assembly file ahead of the compilation and linkage whenever we execute the command `cargo build`.
This can be easily achieved by providing a `build.rs` script in the root of your project.
The `build.rs` file is a rust program that will execute some commands such as invoking the assembler tool.

- At the root of your project, create a file called `build.rs`

```console
touch build.rs
```

- Add the use declarations at the top of the file:

```rust
use std::env;
use std::path::PathBuf;
use std::process::Command;
```

These declaration will allow us to manipulate the environment and the file system directly from the Rust program.

- Add the `main()` function:

```rust
fn main() {
    // Get the directory where Cargo should place output artifacts
    let out_dir = env::var("OUT_DIR").unwrap();
    let out_path = PathBuf::from(out_dir);

    // Path to the delay_cycles.o file
    let delay_cycles_file = out_path.join("delay_cycles.o");

    // Assemble the ARM assembly file into an object file
    Command::new("arm-none-eabi-as")
        .args(["-mcpu=cortex-m0", "-o", delay_cycles_file.to_str().unwrap() , "delay_cycles.S"])
        .status()
        .expect("Failed to assemble ARM assembly file");

    // Tell Cargo to rerun the build script if `delay.s` changes
    println!("cargo:rerun-if-changed=delay_cycles.S");

    // Link the object file
    println!("cargo:rustc-link-arg={}", delay_cycles_file.to_str().unwrap());
}
```

Here is a brief description of the various code sections of this `main()` function:

1. *Retrieve Output Directory:*
   ```rust
   let out_dir = env::var("OUT_DIR").unwrap();
   let out_path = PathBuf::from(out_dir);
   ```
   - Retrieves the directory path where Cargo should place output artifacts using the `OUT_DIR` environment variable and converts it to a `PathBuf`.

2. *Define Object File Path:*
   ```rust
   let delay_cycles_file = out_path.join("delay_cycles.o");
   ```
   - Constructs the full path for the `delay_cycles.o` file by joining the output directory path with the filename.

3. *Assemble ARM Assembly File:*
   ```rust
   Command::new("arm-none-eabi-as")
       .args(["-mcpu=cortex-m0", "-o", delay_cycles_file.to_str().unwrap(), "delay_cycles.S"])
       .status()
       .expect("Failed to assemble ARM assembly file");
   ```
   - Executes the `arm-none-eabi-as` command to assemble the `delay_cycles.S` ARM assembly file into an object file (`delay_cycles.o`).
   - Specifies the target CPU (`cortex-m0`) and output file path.
   - Checks for successful execution and reports an error if the command fails.

4. *Specify Build Script Re-run Condition:*

   ```rust
   println!("cargo:rerun-if-changed=delay_cycles.S");
   ```
   - Informs Cargo to rerun the build script if the `delay_cycles.S` file changes. This ensures that the object file is rebuilt whenever the source assembly file is modified.

5. *Link Object File:*
   ```rust
   println!("cargo:rustc-link-arg={}", delay_cycles_file.to_str().unwrap());
   ```
   - Instructs Cargo to pass the path of the generated object file (`delay_cycles.o`) to the Rust compiler for linking.

#### 2.3 Replacing the systick delay with the assembly version

This next step will consist in commenting out (**not removing**) the statements used to create the systick based delay and replacing them with an instructions' cycles based one.

- Inside the `main()` function, comment out the line:

```
systick.delay_ms(1000);
```

- Inside the `main()` function, bellow the commented `systick.delay_ms(1000);` statement, add these replacements:

```rust
hprintln!("Waiting for cycles");

unsafe {
    delay_cycles(24000000); // Delay for 1 second
}
```

- At the top of the file, bellow the `no_std` and `no_main` crate attributes declarations, add the following extern declaration:

```rust
unsafe extern "C" {
    fn delay_cycles(ms: u32);
}
```

**Note**: This `extern` declaration tells the compiler that a `delay_cycles()` exists and it will be provided later by the linker. Additionally the compiler is told that it should use the C application binary interface for this function.

We are now ready to try this new implementation that this time relies on counting instructions to create a delay.

- Ensure that you are currently in the **root** of your project (where `Cargo.toml` is located)

- Compile the code with:

```console
cargo build
```

- Assuming you did not encounter errors (you can ignore the systick related warnings), you can now execute the code with the command:

```console
qemu-system-arm \
   -cpu cortex-m0 \
   -machine microbit \
   -nographic \
   -kernel target/thumbv6m-none-eabi/debug/systick_polling \
   -semihosting-config enable=on,target=native
```

This should print on the console window a waiting message followed by a "done" message.

**Note**: You might notice that the delay between the two messages isn't exactly one second. This is entirely expectable since emulators are generally functionally accurate but not timing accurate. In other words, on a powerful computer the emulated assembly code will execute quicker than on the real hardware.


## Part 3: Using features for conditional compilation


### Aims

We will now demonstrate the use of conditional compilation in Rust.


### Background

Some Cortex-M processors variations do not implement the SysTick timer. Consequently, since we now have two distinct solutions for implementing a delay. It would be interesting to create features, allowing us to select one implementation or another at compile time.
This can be achieved with a combination of the Rust features and the `cfg` macro.


### Actions


#### 3.1 Modifying the `Cargo.toml` file

- Add a `[features]` section to the `Cargo.toml` file
- Add an individual feature to the feature section as follows:

```toml
[features]
systick = []
```

#### 3.2 Adding the conditional compilation attributes

- Remove the comments added in the previous steps to recover the systick timer delay abilities and add a configuration attribute to make the compilation of such statement conditional to the selection of the `systick` feature

```rust
#[cfg(feature = "systick")]
systick.delay_ms(1000);
```

- Add the configuration attribute to the unsafe block of code such that it will only get compiled when the `systick` feature **isn't** selected

```rust
#[cfg(not(feature = "systick"))]
unsafe {
    hprintln!("Waiting for cycles");
    delay_cycles(24000000); // Delay for 1 second
}
```

We now have two blocks of code that are mutually exclusive. Ideally we could have restructured the code such that any code (including definition) related to the systick timer, was defined as conditional. However pragmatically, it isn't necessary since this dead code will end up optimised out by the compiler in release mode.


#### 3.2 Testing conditional compilation

We can now perform two separate compilation and execution runs to prove ourselves that the right code gets compiled inside our image file.

- Compile the code with the command:

```console
cargo build
```

- Run the code with:

```
qemu-system-arm \
     -cpu cortex-m0 \
     -machine microbit \
     -nographic \
     -kernel target/thumbv6m-none-eabi/debug/project_management \
     -semihosting-config enable=on,target=native
```

You should see that the application relies on the cycle counting method.

- Compile the code with the command:

```console
cargo build --features systick
```
- Run the code with:

```
qemu-system-arm \
     -cpu cortex-m0 \
     -machine microbit \
     -nographic \
     -kernel target/thumbv6m-none-eabi/debug/project_management \
     -semihosting-config enable=on,target=native
```

​	You should now see that the application relies on the systick timing method. This concludes the main part of this exercise on project managements.


#### If you have time: Adding your own panic handler

In earlier steps of this exercise, we defined inside the `Cargo.toml` file the following dependency:

```toml
panic-semihosting = "0.6.0"
```

This indicated that we wanted to be able to print semi-hosted messages in case of a fault. Incidently, inside the `main.rs` file we proceeded by indicating that we did not want to provide our own version of the `panic()` function and instead use the default one provided by the `panic-semihosting` crate.
This was accomplished by the statement:

```rust
use panic_semihosting as _;
```

We will now create our own reporting function invoked when the program panics at run-time.

- Comment out the following statement:

```rust
use panic_semihosting as _;
```

- Remove the following statement from the `main()` function:

```rust
debug::exit(EXIT_SUCCESS);
```

- Add the following code after the `main()` function

```rust
// Optional: Custom panic handler if more control is needed
#[panic_handler]
fn panic(info: &core::panic::PanicInfo) -> ! {
    hprintln!("Custom Panic: {:?}", info);
    debug::exit(EXIT_SUCCESS);
    loop {}
}
```

- Next we will cause a `panic!` by adding this code before the infinite loop of the `main()` function:

```rust
panic!("All your bases are ours!");
```

You can now recompile and re-run the application. This time however, once the "done" message has been displayed, a panic is explicitly generated and a custom message will be displayed before the application terminates.


#### If you have time: Crating a custom runner

Up until now we have used explicit commands to execute a compilation and the execution of the code. Although these repetitions have a pedagogical dimension to them, these operations can seem repetitive over time.
For this reason, we can decide to simplify the process by creating a runner command. This way by executing `cargo run` the project will be compiled and executed in sequence.

- Modify the [target.thumbv6-none-eabi] section of the `.cargo/config.toml` file to be as such:

```toml
[target.thumbv6m-none-eabi]
rustflags = [ "-C", "link-arg=-Tlink.x", ]
runner = 'qemu-system-arm -cpu cortex-m0 -machine microbit -nographic -semihosting-config enable=on,target=native -kernel'
```

- You can now test this new functionality with:

```console
cargo clean
cargo run --features systick
```

This should now conveniently compile and execute out program in a single command. The same method could be used to compile and flash the program onto the target board using the relevant flashing utility.


# Embedded Software Development

## Part 1: Finding Available Resources

### Aims

We will start by finding our way through the plethora of resources available for embedded software development.


### Background

When starting with embedded Rust, it is easy to get overwhelmed by the amount of documentation and code resources available. In this exercise we will navigate our way through the typical sources required for creating an embedded Rust project.
For this exercise we intend to use the [blue-pill](https://stm32-base.org/boards/STM32F103C8T6-Blue-Pill) development board. This board features an STM32F103 MCU with a  Cortex-M3 and typical peripherals. Noticeably, the development board itself has next to nothing else on it.

*TL;DR (not)*

Feel free to **skip** this sub-section and move to the Actions section **if you are already familiar** with the basics of programming an MCU in particular the memory map and GPIO aspects.

Right, let's delve into the memory and registers of the STM32F103 microcontroller, drawing upon the provided sources, to set the stage for your bare-metal embedded software development, particularly focusing on the GPIO peripheral.

**Introduction to Memory and Registers**

A microcontroller (MCU) is essentially a compact computer featuring a CPU, RAM for temporary data storage, Flash memory to hold the firmware code, and various pins for interaction with the outside world. These pins are often connected to internal components called peripherals.

The STM32F10xxx microcontrollers, including the STM32F103, are based on the Arm Cortex-M3 core. Like other MCUs, they organise their internal resources within a 32-bit address space. Within this address space, different regions are mapped to various components of the MCU. For example, the internal Flash memory, where your program instructions reside, is mapped to a specific address range, typically starting around `0x08000000`. The embedded SRAM, used for variable storage and the program stack, starts at address `0x20000000`.

Crucially for embedded programming, the MCU's peripherals – such as General-Purpose Input/Output (GPIO) ports, timers, communication interfaces like UART, SPI, I2C, USB, or CAN – are also mapped into this 32-bit address space. These peripheral memory regions are essentially collections of 32-bit **registers**.

Each register is a specific 4-byte memory location at a particular address within the peripheral's region. By writing values to these registers, your firmware code can control the behaviour and configuration of the corresponding peripheral circuitry. Conversely, reading from these registers allows your code to obtain data or the current state of the peripheral. This concept of interacting with hardware by reading and writing to memory addresses is known as **memory-mapped peripherals**.

**STM32F10xxx Memory Layout**

While a full memory map diagram isn't provided in the sources, we understand that the addressable memory space is divided into main blocks. The Flash memory, SRAM, and various peripheral registers each occupy specific ranges within this space. The [STM32F10xxx reference manual (RM0008)](https://www.st.com/resource/en/reference_manual/rm0008-stm32f101xx-stm32f102xx-stm32f103xx-stm32f105xx-and-stm32f107xx-advanced-armbased-32bit-mcus-stmicroelectronics.pdf) provides boundary addresses for many peripherals.

For instance, the Rust code snippet you provided specifically gives the base address for the GPIOC controller as `0x4001_1000`. This address marks the beginning of the memory region allocated to the GPIOC peripheral, where all its control, configuration, and data registers are located.

**The GPIOC Controller Memory Region**

The General-Purpose I/O (GPIO) peripherals on the STM32F10xxx, like GPIOC, are essential for controlling the state of the physical pins that stick out of the MCU package. Each GPIO port, such as GPIO Port C (GPIOC), has a dedicated set of memory-mapped registers. These registers allow you to configure each individual pin (e.g., PC0, PC1, ..., PC15) for various purposes, such as digital input, digital output (either push-pull or open-drain), analogue input, or to connect it to an internal peripheral's function (alternate function).

The GPIOC controller's memory region, starting at `0x4001_1000`, contains the specific registers needed to control the pins of Port C.

**GPIO Registers and Pin Configuration (Focus on GPIOC and PC13)**

Each GPIO port (GPIOx, where x can be A, B, C, etc.) has a standard set of registers:

- **`GPIOx_CRL` (Port configuration register low)**: Configures pins 0 through 7 of the port.
- **`GPIOx_CRH` (Port configuration register high)**: Configures pins 8 through 15 of the port.
- **`GPIOx_IDR` (Port input data register)**: Contains the current digital input values of the pins. These bits are read-only.
- **`GPIOx_ODR` (Port output data register)**: Contains the current digital output values set by software for pins configured as output. These bits can be read and written.
- **`GPIOx_BSRR` (Port bit set/reset register)**: Allows atomic (single-operation) setting or clearing of individual bits in the `GPIOx_ODR`. This is useful to avoid issues that could arise from read-modify-write operations being interrupted.
- **`GPIOx_BRR` (Port bit reset register)**: Another register for clearing bits in the `GPIOx_ODR`, often used in conjunction with BSRR or instead of the BR section of BSRR.
- **`GPIOx_LCKR` (Port configuration lock register)**: Allows locking the configuration of the pins to prevent accidental changes.

To configure a specific pin, like PC13, you need to modify the relevant configuration register. Since PC13 is pin 13 (greater than 7), its configuration is controlled by the `GPIOC_CRH` register. Each pin's configuration uses 4 bits within the `CRL` or `CRH` register. For PC13 (pin 13), these 4 bits are located at bit positions 20 through 23 within the `CRH` register.

After a reset, the I/O ports are typically configured in Input Floating mode. To use PC13 to drive an LED, we need to configure it as an output. LEDs are often connected between the pin and the positive supply voltage (VDD), meaning the pin needs to be driven low to turn the LED on (active low). This setup requires an **open-drain output** configuration. The STMicroelectronics RM0008 document indicates that the configuration bits (`CNF[1:0]` and `MODE[1:0]`) within the `CRH` register control both the output mode (e.g., 2MHz or 50MHz speed) and the output configuration (push-pull or open-drain). This, in practice means that we will have to write a specific 4-bit pattern (combining `CNF` and `MODE`) to bits 20-23 of `GPIOC_CRH` that corresponds to this mode.

Furthermore, STM32 MCUs require that the clock for a peripheral, like GPIOC, must be enabled via the Reset and Clock Control (RCC) unit before its registers can be accessed.

### Actions

#### 1.1 Finding a board project template

Often, starting a project from a provided template is the path of least resistance. Always bearing in mind that the quality of open source projects varies widely. Projects' templates usually provide you with a mostly configured environment and device, ready to be customised, compiled and debugged. A first place to turn to is `github` under the tag: [cargo-generate](https://github.com/topics/cargo-generate).

- Browse through the list of projects to get a feel for what is available.

You should eventually find a few templates of relevance. For instance:

1. [https://github.com/mendelt/bluepill-template](https://github.com/mendelt/bluepill-template) (board specific)

Alternatively, you can use your favourite search engine and look for:

```rust cargo template stm32```

You should be able to find a project like this one:

1. [https://github.com/burrbull/stm32-template/](https://github.com/burrbull/stm32-template/) (MCU specific)

Once you have established that you have found the ideal template for your current needs it is possible (not **now though**) to execute a command like:

```console
cargo generate --git https://github.com/burrbull/stm32-template/
```

This command would trigger an interactive installation process allowing you to customise your given project.

In situation were you cannot find a template project for your given board or your given MCU. You could alternatively use an MCU agnostic project's template such as:

```console
cargo generate \
    --git https://github.com/knurling-rs/app-template \
    --branch main \
    --name app
```

This will allow you to create a project based on Arm Cortex-M micro-controllers, leaving you to customise the missing information required for your specific MCU, such as the memory map definition.


#### 1.2 Finding a HAL crate

Unfortunately, at times, it is not possible to find a desirable project template.  Consequently you would have to create a blank project from nothing with the `cargo new ` command. Luckily, it is still possible to proceed fairly seamlessly with the rest of your development provided you can find the right startup crates such as the run-times crates.

Once again, go to the [crates.io](https://crates.io/) web-site you can search for keywords such as:

```console
cortex-m-rt
risc-v-rt
mips-rt
```

These crates hold the minimal code structure to bring an MCU to life such as basic linker scripts, entry point attributes, reset handler, scatter-loading and memory initialisation functions, vector tables, default exception handlers.

In addition to the run-time crate, you will generally want two other crates:

1. The core crate for instance the `cortex-m` or the `risc-v`,  crates defining core peripherals such as the system timer, the debug hardware, the core registers, memory protection unit, interrupt controller, cache controller (if available), assembly intrinsics and more.

2. The MCU crate defining peripherals that exist outside of the core macrocell such as UARTs, DMA, I²C controllers, SPI controllers, GPIO controllers, clock managers, and many more.

- Search [crates.io](https://crates.io/)   for the term `stm32` or the term `stm32f1xx`

You should be able to see numerous crates for STMicroelectronics cores some of these crate are PAC crates, some of them are HAL crates. For instance you should find this HAL crate:

https://crates.io/crates/stm32f1xx-hal

**Note**: HAL crates are themselves build on top of automatically generated PAC crates. They are in effect an abstraction of what the PAC provides.

Reading through the home page documentation and evaluating the popularity of the crate would normally give you a feel for how good the crate is.

#### 1.3 Finding more information about a given crate

Once you found the crate you want to use, the next step will be to get documentation for it and even example code if possible. Once again, your mileage may vary depending on how well supported the open-source crate is.

Your first choice for documentation source should be:

`http://docs.rs/YOUR_CRATE_NAME_GOES_HERE`

i.e:

`https://docs.rs/stm32f1xx-hal/`

This documentation was auto generated from the comments placed inside the source code of the crate.

- Browse down the `stm32f1xx-hal` documentation page to find out what type of boiler-plate code is required to get started with one of these MCU.

In our case here is what the documentation tells us we need before we can make use of the various peripherals found inside a STM32F103 MCU:

```rust
// Get access to the device specific peripherals from the peripheral access crate
let dp = pac::Peripherals::take().unwrap();

// Take ownership over the raw flash and rcc devices and convert them into the corresponding
// HAL structs
let mut flash = dp.FLASH.constrain();
let mut rcc = dp.RCC.constrain();

// Freeze the configuration of all the clocks in the system and store the frozen frequencies in
// `clocks`
let clocks = rcc.cfgr.sysclk(8.MHz()).freeze(&mut flash.acr);

// Prepare the alternate function I/O registers
let mut afio = dp.AFIO.constrain();
```

Do not feel to overwhelmed by this code. This information will vary, depending on the MCU and also depending on the vendor. Some crates are simpler to use than others just like with other HALs from other programming languages.

From this web-page it is then possible to navigate to different parts of the code to determine which methods and data types can be used.

Nevertheless, looking though auto-generated documentation can be daunting at times. A better option is to find code examples that can then be customised to fit your needs. These examples can generally be found inside the github repository for the chosen HAL. The address of the repository can be found on the right hand side of the [crates.io](crates.io)  pages. For instance, if you are looking at this page:

[https://crates.io/crates/stm32f1xx-hal](https://crates.io/crates/stm32f1xx-hal)

On the right hand side, there is a link to the **Repository** :

[https://github.com/stm32-rs/stm32f1xx-hal](https://github.com/stm32-rs/stm32f1xx-hal)

Generally you will find the documentation of the crate and if this is a well created crate, the author will have also provided an examples directory. In our case the directory his found here:

[https://github.com/stm32-rs/stm32f1xx-hal/tree/master/examples](https://github.com/stm32-rs/stm32f1xx-hal/tree/master/examples)

- Take a look at the `blinky.rs` example

We will come back to the code in a later part of this exercise, for now however, see if you can make sense of what is happening in the great lines. You will want to largely ignore the boiler plate code at the very beginning since, it is only there to accommodate the specific quirks of this specific MCU.

## Part 2: Unsafe Rust Code

### Aims

We will first focus on understanding how an unsafe Rust application will typically look like.

### Background

In some circumstances a PAC or a HAL might not be publicly available to you. It could be that you are using either a very new or a very old MCU or simply that this MCU was created by your own company as an Application Specific Integrated Circuit  and is not intended to be sold as an off-the-shelf component. In any of these scenarios, you would have to create your own low level code from scratch. That first layer is based on unsafe Rust code.

### Actions

At this point you can ignore all of the **[TODO X.X]** messages found inside the code.

#### 2.1 Understanding an unsafe Rust implementation

For the sake of this exercise, we are going to start with some, somewhat, un-realistic assumptions. Let us assume therefore, that we are working on a project that will light up an LED after a predefined amount of time on the Blue-pill board. As is, this project is already written and working; However, it does not make use of a core HAL and/or PAC. In other words all accesses to the core components are done through unsafe `read_volatile()` and `write_volatile()` calls to memory mapped registers.

- Open the `src/main.rs` file

Here's a high-level description of the code structure, broken down into various code blocks:

1. Module and Library Imports

```rust
#![no_main]
#![no_std]

use cortex_m_rt::entry;
use panic_halt as _;
use stm32f1xx_hal::prelude::*;
```

*Note*: The `#![no_main]` and `#![no_std]` attributes indicate that this is a bare-metal application without the standard library and without the usual main entry point.

*Note*: The `cortex_m_rt` crate provides the `entry` attribute for the `main()` function. `panic_halt` is used for handling panics, and `stm32f1xx_hal::prelude::*` brings HAL prelude into scope. Strictly speaking, we are not using parts of the HAL explicitly inside the rest of the code. This declaration is only here to satisfy some dependency requirements imposed by the `cortex-m-rt` run-time crate. In fact, another way to do this would be to use the statement: `use stm32f1xx_hal as _;`.

2. Structure Definitions

*SysTick Structure*

```rust
#[repr(C)]
pub struct SysTick {
    pub csr: u32,
    pub rvr: u32,
    pub cvr: u32,
    pub calib: u32,
}
```

*Note*: `SysTick` represents the memory layout of the internal system timer registers.

*Port Configuration Structure*

```rust
#[repr(C)]
#[allow(non_snake_case)]
struct PortConfiguration {
    pub GPIOx_CRL: u32,
    pub GPIOx_CRH: u32,
    pub GPIOx_IDR: u32,
    pub GPIOx_ODR: u32,
    pub GPIOx_BSRR: u32,
    pub GPIOx_BRR: u32,
    pub GPIOx_LCKR: u32,
}
```

*Note*: `PortConfiguration` represents the memory layout of the GPIO port configuration registers.

3. Constant Definitions

```rust
const SYSTEM_TIMER_BASE_ADDRESS: u32 = 0xE000_E010;
const SYSTICK_COUNT_FLAG: u32 = 1 << 16;
const PORT_C_BASE_ADDRESS: u32 = 0x4001_1000;
const RCC_APB2ENR_ADDRESS: u32 = 0x4002_1000 + 0x18;
```

*Note*: The constants define base addresses for SysTick, GPIO Port C, and RCC (clock control) registers, and a flag for the SysTick count.

4. Main Function

*Entry Point*

```rust
#[entry]
fn main() -> ! {
```

*Note*: The `#[entry]` attribute marks the `main` function as the entry point for the application.

*SysTick Configuration*

```rust
    // Position the SysTick structure at the address of the systick timer
    // by casting a constant address into a mutable reference to a SysTick struct
    let systick = unsafe { &mut *(SYSTEM_TIMER_BASE_ADDRESS as *mut SysTick) };

    // Reload Value Register set to 0x00FFFFFF
    // when timer starts or reaches 0, it automatically sets it back to this value
    unsafe { core::ptr::write_volatile(&mut systick.rvr, 0x00FFFFFF) };

    // Timer Control and Status Register set so:
    // - Timer uses processor clock
    // - No exception is raised when value reaches zero
    // - Counter is enabled
    unsafe { core::ptr::write_volatile(&mut systick.csr, 0b000000000000000_0_0000000000000_101) };
```

*Note*: The following steps are required to initialise the system timer:


1. Maps the `SysTick` struct to the hardware registers.

2. Sets the reload value.

3. Configures the control and status register to enable the timer using the processor clock, without raising exceptions.

*GPIO Configuration*

```rust
    // GPIO operations
    let port_c_sfr = unsafe { &mut *(PORT_C_BASE_ADDRESS as *mut PortConfiguration) };

    // Enables IO port C clock, disable many others that are probably already disabled.
    unsafe { core::ptr::write_volatile(RCC_APB2ENR_ADDRESS as *mut u32, 1 << 4) };

    // Port Configuration Register High for Port C:
    // everything is floating input, except pin PC13 which is open drain output.
    unsafe {
        core::ptr::write_volatile(
            &mut port_c_sfr.GPIOx_CRH,
            0b0100_0100_0110_0100_0100_0100_0100_0100,
        )
    };

    // Turn the LED on
    unsafe {
        core::ptr::write_volatile(
            &mut port_c_sfr.GPIOx_ODR,
            0b0000000000000000_0000000000000000,
        )
    };
```

*Note*: The following steps are required for the GPIO initialisation:

1. Maps the `PortConfiguration` structure to the GPIO port C hardware registers.

2. Enables the clock for GPIO port C.

3. Configures GPIO port C high register to set all pins to floating input except PC13, which is set to open drain output.

4. Sets the output data register to turn the LED on.

*Main Loop*

```rust
 // Wait until the terminal count flag is raised
 while unsafe { (core::ptr::read_volatile(&mut systick.csr) & SYSTICK_COUNT_FLAG) == 0 } {}

 // Turn the LED off
 unsafe {
     core::ptr::write_volatile(
         &mut port_c_sfr.GPIOx_ODR,
         0b0000000000000000_0010000000000000,
     )
 };

 panic!();
}
```

*Note*: Main Loop's execution steps:

1. Waits for the SysTick count flag to be raised.

2. Turns the LED off.

3. Enters a panic state, halting the program.

#### 2.2 Executing the code on the blue-pill

Running a bare-metal program on a physical board is deeply satisfying for software engineers. Nevertheless, development boards have a few short-comings in the context of a training class.

Besides the potential manufacturing faults, hardware boards have limited accessibility they generally require the use of both a separate debug adapter such as STLink or J-Link as well as interfacing software such as OpenOCD.

Additionally, reading output or internal state messages requires supplementary hardware to communicate with your computer. Lastly, The board themselves have a limited set of capabilities. Typically an LED and a push button (if lucky).

For this reason, in the context of a training class, using a virtual board provide a pragmatic solution to all of the previously listed limitation.

For now, we will use an open-source application called [PICSimLab](https://github.com/lcgamboa/picsimlab). This program, simulates the behaviour of various boards and allows the user to customise input and output hardware peripherals such as sensors, buttons, displays, serial terminals and more.

- Save the all files that were modified and run the script: `./run_me.sh`. This script will compile the code, create a flash image file, load it onto the virtual board and finally, light up the LED after the programmed delay.

*Note*: You need to make sure at this point that the PicSimLab application isn't waiting for a GDB connection. This mode of operation will be used when we will be looking at interactive debug. For now, check the bottom left of the application and see if you see the message "Running..." and "Debug: Off".

![picsimlab_running](images/picsimlab_running.png)

If instead you see the message a different configuration such as: "Waiting for GDB..." and/or "Debug:1234" you will need to reconfigure QEMU in this manner:

![picsimlab_QEMU_options_no_GDB](images/picsimlab_QEMU_options_no_GDB.png)

**Blink and you'll miss it!**

Pay attention to the virtual board! At this point in time you should be able to see the top LED on the board starting lit up and then after a **very short** time, turning itself off.

f*Note*: If the LED turns itself off too fast, it is because the virtual board is executing the code at a high speed. You can reduce this speed of execution by setting the Option: "Qemu CPU MIPS" to "Auto". This option is located to the left of the blue-pill board's image on the main window.

*Note*: The reset button on the board is not very reliable. To re-run your program simply close the application and execute the `./run_me.sh` script again.

## Part 3: Creating an abstraction layer

### Aims

We will now modify this project such that we will provide a use a higher level of abstraction for the SysTick timer peripheral of the Arm Cortex-M micro-controller.

### Background

Ideally, we want to write safe Rust code. However as we have seen in the earlier parts of this exercise, memory mapped register accesses are intrinsically unsafe. A fair compromise is to develop an abstraction layer that performs these unsafe operations for the user and publicise a safe version of these access methods.
Of course, extra care must me taken when creating such an abstraction since the code is only as safe as you can guarantee it to be. Nonetheless, this abstraction will allow other programmers to access hardware in a safe and convenient fashion.

### Actions



#### 3.1 Creating a library crate

- Create a `src/lib.rs` file to define the library and the `systick` module:

```rust
// src/lib.rs
#![no_std]
pub mod systick;
```

#### 3.2 Crating the `systick` module

These actions relate to the the code sections entitled **[TODO 3.2]**.

- Create the `src/systick.rs` file.

- Copy the following code inside the newly created file and using the original code found inside the `src/main.rs` file, **complete the code** to define the `SysTick` structure and its associated methods:

```rust
// src/systick.rs
use core::ptr::{read_volatile, write_volatile};

// [TODO 3.2] Define the SysTick public struct

impl SysTick {
    // SysTick registers start at 0xE000_E010.
    const SYSTEM_TIMER_BASE_ADDRESS: u32 = 0xE000_E010;

    // Returns a mutable reference to the SysTick registers.
    // We use an unsafe block to cast the base address to a mutable reference.
    pub fn new() -> &'static mut SysTick {
        unsafe { &mut *(Self::SYSTEM_TIMER_BASE_ADDRESS as *mut Self) }
    }

    // Reads the current value of the SysTick counter.
    pub fn get_current_value(&self) -> u32 {
        unsafe { read_volatile(&self.cvr) }
    }

    // Sets the reload value for the SysTick timer.
    pub fn set_reload_value(&mut self, value: u32) {
		// [TODO 3.2] Load the value argument into the rvr register of the SysTick struct]
    }

    // Enables the SysTick timer with a specific configuration:
    // - Uses the processor clock.
    // - Disables the interrupt on reaching zero.
    // - Starts the counter.
    pub fn enable(&mut self) {
        // [TODO 3.2] Set the CSR to enable the timer with the processor clock and no exception
    }

    // Returns true if the terminal count is reached
    pub fn terminal_count(&self) -> bool {
        // [TODO 3.2] Read the count flag of the CSR and return `true` if it is set
    }
}
```

#### 3.3 Modify `main.rs` File

These actions relate to the the code sections entitled **[TODO 3.3]**.

- Refactor `main.rs` to use the `SysTick` abstraction layer and reorganise the main loop:

```rust
// src/main.rs

#![no_main]
#![no_std]

use panic_halt as _;
use cortex_m_rt::entry;
use stm32f1xx_hal::prelude::*;

// [TODO 3.3] Add the use clause to access the SysTick structure

// [TODO 4.1] Add the stm32f1xx_hal::pac crate use clause

// [TODO 4.2] Add the stm32f1xx_hal::serial::Config use clause

// [TODO 4.2] Add the stm32f1xx_hal::serial::Serial use clause

// [TODO 4.2] Add the core::fmt::Write use clause

// [TODO 4.3] Add the stm32f1xx_hal::{i2c::{BlockingI2c, DutyCycle, Mode,} use clause

// [TODO 4.3] Create a struct named Coeffs with the fields ac5, ac6, mc, md; All of type i16

// [TODO 4.3] Add the address constants of the BMP180 sensor (see workbook)

#[repr(C)]
#[allow(non_snake_case)]
struct PortConfiguration {
   pub GPIOx_CRL: u32,
   pub GPIOx_CRH: u32,
   pub GPIOx_IDR: u32,
   pub GPIOx_ODR: u32,
   pub GPIOx_BSRR: u32,
   pub GPIOx_BRR: u32,
   pub GPIOx_LCKR: u32,
}

const SYSTEM_TIMER_BASE_ADDRESS: u32 = 0xE000_E010;
const SYSTICK_COUNT_FLAG: u32 = 1 << 16;
const PORT_C_BASE_ADDRESS: u32 = 0x4001_1000;
const RCC_APB2ENR_ADDRESS: u32 = 0x4002_1000 + 0x18;

#[entry]
fn main() -> ! {

    // [TODO 3.3] Create an instance of the SysTick type using the new() associated function


    // [TODO 3.3] Set systick reload value to 0x00FFFFFF


    // [TODO 3.3] Enable the systick timer


    // GPIO operations

    // [TODO 4.1] Get access to the device specific peripherals from the peripheral access crate

    // [TODO 4.1] Acquire the GPIOC peripheral

    // [TODO 4.1] Configure gpio C pin 13 as a push-pull output. The `crh` register is passed to the function
    // in order to configure the port. For pins 0-7, crl should be passed instead.

    // [TODO 4.2] Following the example code inside the  UART documentation (https://docs.rs/stm32f1xx-hal/latest/stm32f1xx_hal/serial/index.html), create the following variable:
    // flash, rcc, clocks, afio, gpioa, pin_tx, pin_rx, serial

    // [TODO 4.3] Using the same method used by the earlier GPIOC and GPIOA configurations, call the split() method
    // on GPIOB in order to export it from the PAC level to the HAL level.

    // [TODO 4.3] Acquire gpiob, PB6 and PB7 for I2C1, assigning them to scl and sda

    // [TODO 4.3] Create an instance of the Coeffs struct called calib_coeffs with default values set to 0

    // [TODO 4.3] Capture the I2C1 instance

    // [TODO 4.3] Read Device ID as Sanity Check

    // [TODO 4.3] Add and *complete* the following code (see workbook)

    let port_c_sfr = unsafe { &mut *(PORT_C_BASE_ADDRESS as *mut PortConfiguration) };

    // Enables IO port C clock, disable many other that are probably already disabled.
    unsafe { core::ptr::write_volatile(RCC_APB2ENR_ADDRESS as *mut u32, 1 << 4) };

    // Port Configuration Register High for Port C
    // everything is floating input, except pin PC13 which is open drain output
    unsafe {
        core::ptr::write_volatile(
            &mut port_c_sfr.GPIOx_CRH,
            0b0100_0100_0110_0100_0100_0100_0100_0100,
        )
    };

    // loop {

    // Turn the LED on
    unsafe {
        core::ptr::write_volatile(
            &mut port_c_sfr.GPIOx_ODR,
            0b0000000000000000_0000000000000000,
        )
    };

    // [TODO 4.2] Say hello using the writeln!() macro

    // [TODO 4.3] Kick off Temperature Measurement by writing 0x2E in register 0xF4

    // [TODO 3.3] Wait until the terminal count flag from the systick timer is raised


    // Turn the LED off
    unsafe {
        core::ptr::write_volatile(
            &mut port_c_sfr.GPIOx_ODR,
            0b0000000000000000_0010000000000000,
        )
    };
    // [TODO 4.2] Say hello using the writeln!() macro

    // [TODO 4.3] Kick off Temperature Measurement by writing 0x2E in register 0xF4

    // }
    panic!();
}
```

- Make doubly sure that you have removed the `SysTick` structure from `main.rs` before proceeding  since it should now reside inside the `systick.rs` file.

#### 3.4 Executing the code

- Run a `cargo check` to check if there are any errors in the code
- Re-run the `./run_me.sh` command. This should yield the same outcome as the previous part of this exercise. In other words a wink!

This demonstrates how an abstraction layer can be user created. This is generally intended to prevent the user from having to write unsafe code herself/himself The same method could be used to create a peripheral abstraction for the GPIO and any of the other core or MCU peripherals.

## Part 4: Using an Existing HAL

### Aims

We have seen that it is possible to avoid using unsafe code directly by creating our own abstraction. This is in fact what the SVD2rust program does in an automated fashion. This time however we want to push this abstraction one step up and use existing Hardware Abstraction Layer crates based on the `embedded_hal` crate.

### Background

Using a HAL has two main benefits namely standardisation and simplification of the code. Today, most modern embedded HAL crates follow a de-facto implementation defined as traits inside the embedded_hal crate. This crate simplifies the creation use and portability of driver code. Nevertheless, using HALs as a main disadvantage namely using someone-else's code. This difficulty is compounded when the documentation is lacking. We will see that with a little curiosity and and an inquisitive nature we can go a long way.

### Actions

#### 4.1 Replacing the unsafe GPIO code with HAL based code

These instructions relate to the **[TODO 4.1]** code sections inside the project files.

- Add the `cortex-m` crate to the list of dependencies inside `cargo.toml`

- Add the `stm32f1xx_hal::pac` crate use clause to the `src/main.rs`
- Remove all of the previous GPIO related code

We now need to capture the STM32f1xx device peripherals from the SVD2Rust generated PAC safely in your application.

The PAC uses a singleton pattern to ensure exclusive access to device peripherals. The `take()` method returns an `Option`—yielding `Some` on the first call and `None` on any subsequent call. This guarantees that only one instance exists, promoting safe, controlled access. For more details, see the [SVD2Rust documentation](https://docs.rs/svd2rust/latest/svd2rust/#peripheral-api).

- In your `main()` function, insert the following code:

```rust
let dp = pac::Peripherals::take().unwrap();
```

The peripheral used for the LED is GPIOC pin 13. As a reult, we will now need to configure the pin 13 as a push-pull output. Before we can proceed, we will need to take a look at the HAL's documentation for the GPIO found here [STM32f1xx GPIO documentation](https://docs.rs/stm32f1xx-hal/latest/stm32f1xx_hal/gpio/index.html).

The first point to notice is the requirement for the use of the `split()` method. This strange method is used to export the pins defined inside the underlaying PAC into a representation used inside the HAL. This provides a structure with two control registers (`crl` and `crh`) used to access bundles (high/low) of pins.

In our current application, the pin 13 of GPIOC is contained within the `crh` (high) bundle.

The second point of note is related to the conversion function applied to the pin to configure it into a push-pull output. Looking at the [pin 13 documentation](https://docs.rs/stm32f1xx-hal/latest/stm32f1xx_hal/gpio/gpioa/type.PA13.html) we can find a method called `into_push_pull_output()` that will do exactly what we need.

- Add the following code to configure pin 13:

```rust
let mut gpioc = dp.GPIOC.split();
let mut led = gpioc.pc13.into_push_pull_output(&mut gpioc.crh);
```

If we take a look at the [Pin type documentation](https://docs.rs/stm32f1xx-hal/latest/stm32f1xx_hal/gpio/struct.Pin.html), we can see that it implements the `OutputPin` trait. This trait, is a standard trait from the  [embedded-hal crate](https://docs.rs/embedded-hal/latest/embedded_hal/digital/trait.OutputPin.html). Inside this trait we find the definitions for `set_high()`, `ste_low()`, `set_state()` methods.

- With this in mind, inside the `main()` function create the code to provide a blinky functionality, first setting the LED high (`set_high()`), then wait, then low (`set_low()`), then wait again all of this encapsulated inside an infinite loop.

- Execute a `cargo check` to see if your code is correct, if so, e  xecute the `./run_me` script to see if your code runs as expected.

### Only if you have time

#### 4.2 Using the UART HAL

These instructions relate to the **[TODO 4.2]** code sections inside the project files.

There are multiple ways to output messages from a bare-metal application. One of the historically popular amongst those, is to use a UART and a serial terminal. we will now attempt to use the USART1 peripheral inside the `stm32f1xx_hal` crate to output simple messages.

![blue_pill](images/blue_pill.png)

- Inside the `src/main.rs` file, add the required use clauses for the:
  -  stm32f1xx_hal::serial::Config
  - stm32f1xx_hal::serial::Serial
  - core::fmt::Write

Looking at the [crate's documentation](https://docs.rs/stm32f1xx-hal/latest/stm32f1xx_hal/serial/index.html) we can get a fair idea of the steps required to create a UART instance in our own code.

- Following the example code inside the [UART documentation](https://docs.rs/stm32f1xx-hal/latest/stm32f1xx_hal/serial/index.html), create the following variable:

  - flash
  - rcc
  - clocks
  - afio
  - gpioa
  - pin_tx
  - pin_rx
  - serial **<- Pay attention to the notes bellow**!

  **Important information**: The word length used inside the UART example is set to 9 (`.wordlength_9bits()`) . In our case however, it **must be set** to 8 (`.wordlength_8bits()`).

  **Important information**: Besides the listed variables' definition, **Do not** use the remaining part of the example code.

  You can see in the provided example how some components are created from the `split()`, `constraint()` and `freeze()` methods. These methods are HAL specific but for clarity they are explained bellow:

- **split():**

  - Breaks a combined peripheral (e.g., a GPIO port) from the PAC, into its individual pins or components accessible by the HAL code as structures. It allows you to configure and manage each pin separately, ensuring that each one is owned and used safely.

- **constrain():**

  - Subset of the `split()` method, Transforms raw PAC peripheral registers (e.g., FLASH, RCC, AFIO) into safe, high-level HAL abstractions whilst restricting their use at the HAL level. This enforces Rust’s safety model by preventing unsafe, concurrent access.

- **freeze():**

  - Finalises the clock configuration set up via the RCC abstraction. Freezing locks in the clock settings for the MCU, ensuring stable and predictable operation.

At this point, you should have all of what you need to send messages with your newly created UART object. We will however use the `writeln!()` macro to do so. This macro is similar to the `println!()` in its uses however, it redirects the Strings onto the serial terminal. Note that the `writeln!()` macro returns an `Option` type. As a consequence, you should append the method `unwrap()` to it.

- Write a hello message after the LED being set high
- Write as goodbye message after the LED being set low
- Check your code with `cargo check` and execute the command `./run_me.sh`

This will stat the virtual board as before however this time we will need to display the UART output. To do this, select the menu: `Modules->Spare Parts`

![spare_parts](images/spare_parts.png)

#### 4.3 Having some fun with I²C

We will now want to add some functionality to the exiting program such that when we light up the LED, we also take a sample of the temperature value provided by an I²C sensor. When the LED is turned off we will print that calculated temperature value on the serial terminal using the previously configured UART1.

Navigate to the code sections inside the `main.rs` file marked as **[TODO 4.3]** and compete the following the subsequent (in order of appearance in the code) guidelines:

- Add the `stm32f1xx_hal::{i2c::{BlockingI2c, DutyCycle, Mode,}` use clause

- Create a structure named `Coeffs`, representing the I²C sensor with the fields `ac5`, `ac6`, `mc`, `md` all of type `i16`

- Add the address constants of the BMP180 sensor as follows:

  ```rust
  const BMP180_ADDR: u8 = 0x77;
  const REG_ID_ADDR: u8 = 0xD0;
  const AC5_MSB_ADDR: u8 = 0xB2;
  const AC6_MSB_ADDR: u8 = 0xB4;
  const MC_MSB_ADDR: u8 = 0xBC;
  const MD_MSB_ADDR: u8 = 0xBE;
  const CTRL_MEAS_ADDR: u8 = 0xF4;
  const MEAS_OUT_LSB_ADDR: u8 = 0xF7;
  const MEAS_OUT_MSB_ADDR: u8 = 0xF6;
  ```


We are now moving the the `main()` function part of the code.

- Using the same method used previously for the `GPIOC` and `GPIOA`configurations, call the `split()` method on `GPIOB` in order to export this `Peripheral` structure from the PAC level into a HAL level `Parts` structure

*Note*: The created mutable variable should be called: `gpiob`

- Acquire `gpiob`, `pb6` and `pb7` pins assigning them to the `scl` and `sda` variables respectively, as described here:

```rust
let scl = gpiob.pb6.into_alternate_open_drain(&mut gpiob.crl);
let sda = gpiob.pb7.into_alternate_open_drain(&mut gpiob.crl);
```

*Note*: As seen in the diagram bellow, the I²C1 device has its clock and data signals exported onto PB6 and PB7 pins. Both are set as open drain pins according to the data ook.

![blue_pill](images/blue_pill.png)

- Create an instance of the `Coeffs` structure called `calib_coeffs` with default values set to `0`. This structure will be use later on in the code to retrieve the content of the I²C temperature sensor

- Capture the I²C1 instance with the following mutable variable's definition:

```rust
let mut i2c = BlockingI2c::i2c1(
    dp.I2C1,
    (scl, sda),
    &mut afio.mapr,
    Mode::Fast {
        frequency: 400.kHz(),
        duty_cycle: DutyCycle::Ratio16to9,
   },
   clocks,
   1000,
   10,
   1000,
   1000,
);
```

*Note*: In the context of this training class, you are not expected to know all of the intricate details of this, or that individual peripheral. For this reason we provide you the configuration code for this specific I²C device. If you are curious, you can have a look at the [documentation](https://docs.rs/stm32f1xx-hal/0.10.0/stm32f1xx_hal/i2c/blocking/struct.BlockingI2c.html) for the `i2c1` associated functions.

Now that we have a basic setup for an I²C interface we can write a simple piece of code to scan the bus and find-out devices currently on it. A common way to scan an I²C bus in embedded Rust is to iterate over the valid I²C address range and attempt a transaction (usually a write of a dummy payload) to each address. If the transaction succeeds (i.e. returns `Ok`), it indicates that a device is present at that address; if it fails (returns an error), no device responded.

- Add this code after the i2c variable declaration in your code:

```rust
writeln!(serial, "Starting I2C Scan").unwrap();

// I2C addresses are tipically 7 bits long, 0..127
for address in 0..=127 {
    match i2c.write(address, &[1]) {
        Ok(_) => {
           write!(serial, "Found device at address {:#04X?}\n", address).unwrap();
        }
        Err(_) => {}
    }
}
```

We will now need to access the content of the BMP180 device such that we can eventually be able to calculate the the current temperature. We will start with a quick sanity check.

- Read Device ID as Sanity Check with the following code:

```rust
let mut rx_buffer: [u8; 2] = [0; 2];

i2c.write_read(BMP180_ADDR, &[REG_ID_ADDR], &mut rx_buffer).unwrap();

if rx_buffer[0] == 0x55 {
    writeln!(serial, "Device ID is {}\r", rx_buffer[0]).unwrap();
} else {
    writeln!(serial, "Device ID Cannot be Detected\r").unwrap();
}
```

*Note*: The BMP180 I²C sensor has the Device ID: 0x55.

- Add and **complete** the following code:

```rust
// Read Calibration Coefficients
let mut rx_word: i16;

// Read AC5
i2c.write_read(BMP180_ADDR, &[AC5_MSB_ADDR], &mut rx_buffer).unwrap();
rx_word = ((rx_buffer[0] as i16) << 8) | rx_buffer[1] as i16;
writeln!(serial, "AC5 = {} \r", rx_word).unwrap();
calib_coeffs.ac5 = rx_word;

// Read AC6
i2c.write_read(BMP180_ADDR, &[AC6_MSB_ADDR], &mut rx_buffer).unwrap();
rx_word = ((rx_buffer[0] as i16) << 8) | rx_buffer[1] as i16;
writeln!(serial, "AC6 = {} \r", rx_word).unwrap();
calib_coeffs.ac6 = rx_word;

// [TODO 4.3] Read the MC value from the I2C device and assign
// the value to the mc field of the calib_coeffs variable

// [TODO 4.3] Read the MD value from the I2C device and assign
// the value to the md field of the calib_coeffs variable
```

For this last step, we will take a look at the main program's loop. We will start with a temperature reading request, followed by two measurement readings. The first reading will be for the most significant byte (MSB) and then the least significant byte (LSB). Lastly, we will apply a calculation provided by the sensor's documentation in order to get the final temperature value.

- After the LED being lit up, kick off Temperature Measurement by writing `0x2E` in register `MEAS` at the address:`CTRL_MEAS_ADDR` using the following code:

```rust
i2c.write(BMP180_ADDR, &[CTRL_MEAS_ADDR, 0x2E]).unwrap();
```

- After the LED has been turned off, perform the MSB and LSB read operations by adding and **completing** this code:

```rust
// Read Measurement MSB for the MSB part of the data
i2c.write(BMP180_ADDR, &[MEAS_OUT_MSB_ADDR]).unwrap();
i2c.read(BMP180_ADDR, &mut rx_buffer).unwrap();
rx_word = (rx_buffer[0] as i16) << 8;

// [TODO 4.3] Read Measurement for the LSB part of the data at the MEAS_OUT_LSB_ADDR address


rx_word |= rx_buffer[0] as i16;

// Calculate Temperature According to Datasheet Formulas
let x1 = (rx_word as i32 - calib_coeffs.ac6 as i32) * (calib_coeffs.ac5 as i32) >> 15;
let x2 = ((calib_coeffs.mc as i32) << 11) / (x1 + calib_coeffs.md as i32);
let b5 = x1 + x2;
let t = ((b5 + 8) >> 4) / 10;

// Print Temperature Value
writeln!(serial, "Temperature = {:} \r", t).unwrap();
```

- Run a `cargo check` to find any syntax error and then execute the `./run_me.sh` script to see the execution of your newly improved program

You should now have a program that uses your own abstraction for the SysTick timer and uses predefined HALs for accessing the UART, GPIOs and the I²C components.  This concludes this exercise on embedded software development using various abstraction layers.


# Debugging Rust Code

## Part 1: Semi-hosting and panics


### Aims

In this exercise we will experience the use of the technique known as semi-hosting as a way to output messages from out application.

### Background

Semi-hosting is a mechanism that lets code  running on an ARM Cortex-M (or other ARM) device make standard I/O calls through the debug connection, rather than through typical hardware peripherals (like UART).

### Actions

#### 1.1 Basic Semi-hosted calls

*Note*: Those steps are related to the [TODO 1.1] sections in the code.

1. Navigate to the `Part_1` directory.
2. Search the http://crates.io website for the keyword `semihosting`. You should find a crate called: `cortex-m-semihosting`.
3. Select this crate's web-page; From there, find the instructions on how to install this crate.
4. Inside the dependencies sections of the `Cargo.toml` file, add the cortex-m semi-hosting crate following the instructions found in the previous step.
5. Inside the `src/main.rs` file add a use clause to include the `dbg`, `debug` and `hprintln` macros from the `cortex_m_semihosting` crate.
6. Inside the `for` loop within the `main()` function, add a call to the `dbg!()` to print the value of the `iteration` variable.
7. Using the `hprintln!()` macro and the existing variables `user` and `quote`, generate the semi-hosted message: "Ferris says: Life moves pretty fast." 
9. Save the all files and run the script: `./run_me.sh`. This script will compile the code, create a flash image file, load it onto the virtual board and finally display the semi-hosted messages originating from the virtual board.

*Note(1):* You need to ensure that the "Qemu CPU MIPS" option seen is the diagram bellow is set to "Auto" this will make your virtual board run at a speed that is more manageable for human interactions.

*Note*(2): You need to make sure at this point that the PicSimLab application isn't waiting for a GDB connection and/or not configured for semi-hosting. For now, check the bottom left of the application and see if you see the message "Running...".

![picsimlab_running](images/picsimlab_running.png)

If instead you see the message "Waiting for GDB..." or you do not see semi-hosted messages on the `LogWatch` window, you will need to reconfigure QEMU in this manner:

 ![picsimlab_QEMU_options_no_GDB](images/picsimlab_QEMU_options_no_GDB.png)

At this point in time you should be able to see in the terminal window created on the previous step, messages printed via the `dbg!()` and `hprintln!()` macros.

#### 1.2 Panicking in style!

*Note*: Those steps are related to the [TODO 1.2] sections in the code.

At  this point in time, when the program panics, it will simply enter an infinite loop as provided by the `panic_halt` crate. We now want to be able to create a more sophisticated panic function that prints some helpful message and neatly terminate the execution of the emulator.

1. Comment out the use clause related to the `panic_halt` crate.
2. Create a use clause that declares the existence of the `PanicInfo` data type: 

`use core::panic::PanicInfo;`

3. Create a custom panic handler function that prints a generic panic message then terminates the execution in a controlled way. To do so you will have to use the following code snippet:

```rust
#[panic_handler]
fn panic(info: &PanicInfo) -> ! {

    //[TODO] Print (hprintln!) a panic message to the host console, Use `info` variable inside the message

    // Tell QEMU to exit
    debug::exit(debug::EXIT_FAILURE);

    // If the debugger didn't exit for some reason, just spin forever
    loop {}
}
```

4. Trigger a panic!!! Using the `panic!()` macro,  just before the `main()` function infinite loop statement. Note that the `panic!()` macro expects a string slice as an argument.
5. Save all of the modified files and run the `./run_me.sh` script. 

You should now see the execution of the program as seen before however, this time you should get a panic message at the end (Segmentation Fault) to the PicSimLab program indicating the origin of the panic inside your program as well as the string literal used inside the `panic!()` call.

**If you have time**
In this exercise we opted to create a custom implementation of the `panic` function. There is a more pragmatic option that consists in using the `panic-semihosting` crate.

1. Replace the exiting implementation of the custom `panic` function with the use of the `panic` macro provided by the `panic-semihosting` crate. 

## Part 2: Interactive debug

### Aims

In this hands-on, we will spend some time with the GNU Debugger to learn basic operations as well as more advanced debugging techniques to tackle programs' faults.

### Background

GDB (the GNU Debugger) is often used to inspect and control an embedded Rust program running on a micro-controller. You can load the compiled firmware onto real hardware or an emulator, then set breakpoints, step through code, inspect variables, and collect back-traces. In the Rust embedded workflow, GDB commonly works in tandem with tools like OpenOCD or probe-rs to interface with the target device. In this particular case however we will be able to skip over the use of OpenOCD since the QEMU emulator already provides a GDB server.

### Action

#### 2.1 Pausing program's execution

GDB offers different types of breakpoints. The two main types are the software breakpoint and the hardware breakpoint. Software breakpoints can only be used on code running from RAM memory where hardware breakpoints can be located anywhere in executable memory.
Nevertheless, hardware breakpoints are limited in numbers. These hardware breakpoints are typically used in flash regions of your program's memory.

1. Navigate to the `Part_2` directory.
2. Examine the provided code inside the file `src/main.rs` 

This file is complete and does not require any alterations at this point in time.

3. Execute the script `./run_me.sh` This script will compile the code, load it inside the emulator, start a logger window as well as a GDB session.
4. Make sure that there aren't any compilation error messages inside the terminal window (scroll-up if needed).

*Note* : You need to make sure that the PicSimLab application is in **GDB waiting mode**. This can be confirmed by looking at the message on the bottom left of the application. It should state: "Waiting for GDB..."

![Picsimlab_waiting_for_GDB](images/Picsimlab_waiting_for_GDB.png)

If this message isn't present, you will need to click on the "Config QEMU" button inside the main window. Once done, you will now need to select (tick) the option "Wait for GDB (-S)" option inside the "Config Qemu" window. Check if the semi-hosting is enabled too. Finally click the "Ok" button to return to the main window (board).

![PicSimLab_QEMU_option_Waiting_for_GDB](images/PicSimLab_QEMU_option_Waiting_for_GDB.png)

If all went well, you should now see two teminal windows, one entitled "LogWatch" the other "GDB".

![GDB_Start](images/GDB_Start.png)

5. Inside the GDB window, a GDB session has started. However, we will need to connect it to the GDB server. If we had an harware board, that server would be provided by OpenOCD on a specific TCP port. In this current case the GDB server is dirtectly provided by QEMU (vitual board). To connect to the board enter the command: `target remote :1234` on the GDB prompt.

![](images/GDB_target_remote.png)

5. Now that the connection is established we will need to set-up a few breakpoints. Here we can simply use the command: `break FUNCTION_NAME`.

Set a breakpoint for the main function with:

`break main`

Repeat this action for the functions: `cause_hardfault`, `dummy_function`, and `HardFault`.

7. Confirm that all breakpoints are in place by issuing the command: `info breakpoint`. This should list the existing breakpoints along with their instructions' memory address. Breakpoints can be removed from this list by using the `delete` command followed by the breakpoint's number.

#### 2.2 Stepping through the code

1. Start the program's execution with the `continue` command. This will take you to the first breakpoint inside the program. Namely the `main()` function.
2. Enter the main function by typing: `step`

![GDB_continue](images/GDB_continue.png)

3. Execute the `step` command again to enter the `hprintln!()` macro.
4. Oops! We should not have done this... finish the currently executing function with the command: `finish`. 
5. Move the next Rust statement (`dummy_function(9);`) by executing the `next` command.
6. Your execution prompt should now be on the `dummy_function(9);` statement, enter the function with the command `step`.

#### 2.3 Examining the code

1. Print the value of the input argument `arg` with the command `print arg`. This should provide you with the value 9.
2. Print the content of the core's registers by executing the command: `info registers`. You should be able to see that the value of `r0` is set to nine. This is in accordance with the Arm procedure call standard. The first four arguments of a function will be saved in r0 to r3.

![info_registers](images/info_registers.png)

3. Execute the `let x = arg + 1976;` statement with the `step` command.
4. Find out the address on the stack of the variable `x` with the command: `print &x`.
5. Set a watchpoint on the variable x with the command: `watch x`; Thereby insuring that the program's execution will pause as soon as `x` is accessed.
6. Run the program until the next breakpoint or watchpoint with the command: `continue`. This should cause the program to stop on the next line where x is being updated.
7. If you wanted to know what are the local variables visible in the current scope, you can execute the command: `info locals`. This will help you when setting watchpoints inside your code.

#### 2.4 Debugging an exception

1. Move the function call `cause_hardfault` by executing the `continue` command.
2. Once there, enter the body of the function with a `step` command.
3. This should now get you to the statement `asm::udf()`. This is a function that will eventually cause an undef instruction to be executed. Enter the `asm::udf()` function with the `step` commnand.
4. Now that we are inside the `udf()` function, lets proceed one assembly instruction at a time with the command: `stepi`.
5. If you scroll-up the GDB window, you should see and assembly code section. Each time we execute `stepi` we will move by one instruction. Execute `stepi` until the `bl` instruction gets executed.
6. After the excution of the `bl` branch instruction you should now be reaching an `udf` instruction.
7. Enter the command: `disassemble` to print the assembly code you are currently executing and take note of the address of the `udf` instruction inside the program's memory.
8. Ready? this is going to hurt a little... Execute `stepi` once more to cause an undefined instruction fault.
9. We are now inside the `HardFault()` handler. Once again we can execute `info registers` to get a look at the values of the core's registers. Alternatively, we could single out individual registers with a command such as: `print $sp`. However, this isn't of much use to us since what we need to know, is the processor's context at the time of the exception to have a chance of understanding why are we here?
10. Put a breakpoint on the line of the `loop {}` statement inside the `HardFault` handler. You can do that with the command: `break main.rs:LINE_NUMBER`.
11. Continue the program's execution until you are all the way to the `loop {}` statement. You can now examine the exception frame dump inside the `LogWatch` terminal. If you pay attention to the stack saved value of PC (also called the RETURN_VALUE), this will indicate where is the program is coming from. In our case, the undefined instruction. At last! we have found our trouble maker.

#### 2.5 Custom macro creation

1. Basic macros can be crated using the `define` command, enter the following script:

```console
define dis
disassemble $arg0
end
```
2. Execute the newly created script with the command: `dis` followed by the address found inside PC (RETURN_ADDRESS) in the previous step. This should take you straight to the part of the code that caused the fault.

## Part 3: Profiling


### Aims

We are going to look at how we can get metrics from our code's execution in order to perform to basic profiling.

### Background

Cortex-M processors include several built-in (core) peripherals to help with debugging and profiling. One of these is the Data Watchpoint and Trace (DWT) peripheral. It features a cycle counter that increments on every clock cycle, and you can access its count through the 32-bit `CYCCNT` register in the `DWT`.

### Actions

#### 3.1 Capturing the Debug Control Block and the Data Watchpoint and Trace Unit

*Note*: Those steps are related to the [TODO 3.1] sections in the code.

The debug logic is logically grouped inside a `DCB`. This Block needs to be enabled before we can use the various features of the DWT unit.

1. Navigate the `Part_3` directory and open the `src/main.rs` file.
2. Get access to the core peripherals from the `cortex-m crate` with the statement:

```rust
let cp = cortex_m::Peripherals::take().unwrap();
```

3. Capture both the Debug Control Block and the Data Watchpoint and Trace unit with the two statements:

```rust
let mut dcb = cp.DCB;
let mut dwt = cp.DWT;
```

#### 3.2 Enabling the DCB and the DWT.

*Note*: Those steps are related to the [TODO 3.2] sections in the code.

1. Go to the following web-page and find-out the function needed to **enable** the DCB:

```console
https://docs.rs/cortex-m/0.7.7/cortex_m/peripheral/struct.DCB.html
```

2. Enable the DCB inside the code.
3. Go to the following web-page and find-out the function needed to **enable** the cycle counter element from the DWT.

```console
https://docs.rs/cortex-m/0.7.7/cortex_m/peripheral/struct.DWT.html
```
4. Enable the cycle counter inside the code.

#### 3.3 Profiling individual functions

*Note*: Those steps are related to the [TODO 3.3] sections in the code.

A simple way to establish how much relative time does it take for functions to execute we can sample the value of the cycle counter as we enter the function and again as we leave it. By subtracting those two values we will get an information about the execution time of a function.

1. Locate the function `do_task_a()` inside the `main.rs` file. 
2. At the start of the function, create a variable that holds a sample of the value of the `DWT::cycle_count()`.
3. At the end of the same function subtract the the original cycle count value form the current `DWT::cycle_count()` value.
4. Return the result of that subtraction.
5. Perform the steps 1 to 4 for the `do_task_b()` function.

### 3.4 Running the code and making sense of the results

1. Save all the files and execute the command: `./run_me.sh`.

*Note*: The PicSimLab application should be in "**Running...**" mode and NOT in "Waiting for GDB..." mode. If it is currently in "Waiting for GDB..." mode, disable "Wait for GDB (-)" option inside the "Config Qemu" window.

2. Observe the printed results inside the `LogWatch` window.

This should give a cycle count for the execution of both functions. However you may notice that those numbers of cycles does not seem to correlate with and expected number of CPU cycles.
Why could this be the case? Well, this is the nature of instruction set simuilators and or emulators. These virtual models are notoriously non-cycle accurate and for good reasons too. Cycle accuracy comes at a huge expense in processing time; Meaning that we could not reasonable expect to run complex software on a cycle accurate model as it would take too long to simulate. Consequently, those models are functionally accurate and cycle approximate.
Of course, if you repeated the same experience on a real blue-pill hardware board, this time, you would get the real values giving us the outcome we were looking for.



# Mixing Rust with C




## Part 1: Manual implementation of Foreign Functions' Interfaces: Rust calling C



### Aims

In this exercise we will demonstrate the use of the Rust's Foreign Functions' Interfaces. In the initial part of this exercise we will use manual means to call C functions from the Rust code.

### Background

Rust as a well defined FFI used to interface with other programming language supporting a C ABI. In this exercise we are going to attempt to call C cryptographic functions from a Rust program in a manual way.

The C code is already provided to you inside the `Part_1/c_project/src` directory. This project features multiple functions; The function that we will make use of inside the Rust project are:

```C
void lfsr_xor_encrypt(uint8_t *data, uint32_t len);
void lfsr_xor_decrypt(uint8_t *data, uint32_t len);
```

Without going into too much details, these functions perform a trivial encryption based on a linear feedback register and an XORing operation. Of course, you could imagine that in a realistic scenario, these function could be part of a more sophisticated cryptography C library that you intend to use inside your Rust code.

The `Part_1/rust_project` directory is where we will edit our files. This project was pre-created for you from the `cortex-m-quickstart` template crate.

The `memory.x` and the `Cargo.toml` and `.cargo/config.toml` file were all tuned specifically to accommodate our selected MCU target.
Most of these operations were demonstrated in previous exercises hence, we are not asking you to repeat them here.


### Actions


#### 1.1 Compiling a C static library

Before we can look at the Rust project, you will need to create a C library from the provided C code.

- Navigate to the `Mixing_Rust_with_C/Part_1/c_project/src` directory
- Compile the C files with the command:

`arm-none-eabi-gcc -c -Wall -Wextra -std=c99 -O2 -nostdlib -mcpu=cortex-m3 -mthumb api.c -o api.o`

- Create an archive for the generated object file with the command:

`arm-none-eabi-ar rcs libapi.a *.o`

- We can run a sanity check to ensure that the functions we intend to call from Rust are indeed inside this library file by executing the command:

`arm-none-eabi-nm libapi.a`

You should be able to see the following list of symbols:

```asm
00000000 T lfsr_init
00000004 T lfsr_next
00000094 T lfsr_xor_decrypt
00000050 T lfsr_xor_encrypt
00000020 T lfsr_xor_transform
```

All those symbols refer to code sections (T) and the two functions we intend to use inside the Rust code are visible.

- For clarity, we will now move the generated library file `libapi.a` into its dedicated directory. You can run the command:

`mv libapi.a ../lib/`

You should now have the following file structure inside the `c_project` directory:

```plaintext
    ┌─ libapi.a
 ┌─ lib
 │  ┌─ api.h
 │  ├─ api.c
 │  ├─ api.o
 ├─ src
 c_project
```

#### 1.2 Adding supporting `use` declarations to the Rust file

The Rust `main.rs` file used for this exercise is located inside the directory:

`Part_1/rust_project/src`. The file is structured along 3 main sections:

1. Use clause declarations
2. MCU and peripherals initialisation
3. Calls to the cryptography functions from the C library

You will be required to use C-like types for the C function declarations. These types are part of the standard `core::ffi` module. From this module we will only need the types:

- c_uchar
- c_uint

- Inside the use clause section of the `main.rs`, add the use clauses to make those types visible to the rest of the code.

#### 1.3 Declaring the existence of extern functions for the Rust compiler

Inside the `main.rs` we will make of use of two C functions in the coming steps. However these functions are unknown to the compiler. As a result we will need to inform the compiler of their existence and allow it to create place holders inside the generated object files. These place holders will eventually be bound to the real C function during link time when we will provide the `api` library binary.

This step is performed through the use of an `extern` declaration. Extern declarations will contain the prototypes of the C functions we intend to call inside the Rust code.

The two C functions that we are going to use are:

```c
void lfsr_xor_encrypt(uint8_t *data, uint32_t len);
void lfsr_xor_decrypt(uint8_t *data, uint32_t len);
```

The `data` argument represents an array of ASCII characters and the `len` argument represents the raw length of `data`. As a reminder in the Arm ABI definition, and C `char` type is an unsigned 8 bits value, and an `unsigned int` is a 32 bit unsigned integer.

*Note(1)*: The general form of a Rust extern declaration looks like this:

```rust
unsafe extern "C" {
    fn sample_function(a: i32, b: i32) -> i32;
}
```

*Note(2)*: The `data` argument used inside the C functions' prototype is a pointer to values that can be modified. This means that `data` inside the Rust code will have to be defined as a mutable pointer. The general form of a mutable pointer definition is:

```rust
my_variable: *mut some_type
```

- Based on this description, declare both `lfsr_xor_encrypt()` and `lfsr_xor_decrypt()` as extern functions inside the `main.rs` file.


#### 1.4 Making calls into the C library

In the last part of the code we find the following statements:

```rust
let mut message: String<14> = String::try_from("clear messages").unwrap();

// Flushing the UART buffers (ignore)
write!(serial, "UART Initialisation\n\r").unwrap();

writeln!(serial, "Original message: {}.\r", message).unwrap();
```

This is simply used to display initial messages before we start encrypting its content. You should use similar code later on, when you will want to display the encrypted text and the deciphered text.

You will now need to make calls into the C library using the extern functions previously declared. You might have noticed inside the previous code snippet, the use of a specialised `String<T>` type coming from the `Heapless` crate. This type is used to create the original `message` variable.

We will use the same variable throughout the code however, to be able to use this variable as an argument for the two C functions, we will have to provide some conversions. Indeed, instead of simply using `message`, the first argument for both functions `lfsr_xor_encrypt` and `lfsr_xor_decrypt` will have to use the following syntax:

```rust
message.as_bytes_mut().as_mut_ptr()
```

This will ensure type's and mutability's kind compatibility.

- Make the two calls to encrypt the message and then decypher the message whilst printing the value of message to show that the operation is being carried-out adequately.

#### 1.5 Sanity check

The procedure is almost over. Nevertheless, at this stage it would be important to check if the code compiles and if indeed, we can see the rust binary making calls to the C library functions.

- Build your Rust code (inside the `rust_project` directory) with the command: `cargo build`. This should build without errors.

- We are going to disassemble the generated binary to find-out if calls are made to the C functions. Execute the following command:

```console
cargo objdump --target=thumbv7m-none-eabi -- --disassemble-all --no-show-raw-insn --source > file.dis
```

- You can now edit the file `file.dis` and search for the two function calls to the C library. You do not need to pay attention to the disassembly code at this point, only to the fact that the calls are visible inside the file.

Nevertheless, although the calls can be seen in the binary, this would not work because the C library implementing those functions has not been linked with the rest of the project. We will have to fix this in the next few steps.

####  1.6 Declaring a static library to link against

The Rust compiler will need to be informed about the C library containing those extern functions (api) defined in earlier steps. This is done via an attribute declared directly above the extern declaration inside the Rust source file.

- Declare the missing attribute following this example:

```rust
#[link(name = "api")]
unsafe extern "C" {
    /* your extern functions go here */
}
```

#### 1.7 Making the C library visible to the Rust project

The rust linker will have to know where the library containing the C functions is located such that this library can be linked with the rest of the generated Rust object created by the rust compiler.

There are at least a couple of ways of achieving this. The pragmatic option is to copy the C library file to the default location where the Rust linker looks for dependencies. In our case, this directory would be: `rust_project/target/thumbv7m-none-eabi/debug/deps`. Although this is a practical solution, it isn't very scalable and would require a lot of error prone operations if the process had to be repeated multiple times throughout compilations' iterations.

Another method is to use a build script. Rust's build scripts are used to handle various tasks that are necessary during the build process but cannot be accomplished using Rust's standard build system alone. These tasks might include generating code, linking to external libraries, setting up environment-specific configurations, and more.

Build scripts are enabled by creating a `build.rs` file in the root of your crate. The `cortex-m-quickstart` template that was used to generate this project, provides us with a default `build.rs` script.

In the great lines here is how the default build script is configured:

```rust
use std::env;
use std::fs::File;
use std::io::Write;
use std::path::PathBuf;

fn main() {
    // Put `memory.x` in our output directory and ensure it's
    // on the linker search path.
    let out = &PathBuf::from(env::var_os("OUT_DIR").unwrap());
    File::create(out.join("memory.x"))
        .unwrap()
        .write_all(include_bytes!("memory.x"))
        .unwrap();
    println!("cargo:rustc-link-search={}", out.display());

    // By default, Cargo will re-run a build script whenever
    // any file in the project changes. By specifying `memory.x`
    // here, we ensure the build script is only re-run when
    // `memory.x` is changed.
    println!("cargo:rerun-if-changed=memory.x");

    // Specify linker arguments.

    // `--nmagic` is required if memory section addresses are not aligned to 0x10000,
    // for example the FLASH and RAM sections in your `memory.x`.
    // See https://github.com/rust-embedded/cortex-m-quickstart/pull/95
    println!("cargo:rustc-link-arg=--nmagic");

    // Set the linker script to the one provided by cortex-m-rt.
    println!("cargo:rustc-link-arg=-Tlink.x");
}
```

1. **Imports**:
    ```rust
    use std::env;
    use std::fs::File;
    use std::io::Write;
    use std::path::PathBuf;
    ```
    These imports bring in necessary modules from the Rust standard library for handling environment variables, file operations, and path manipulations.

2. **Main Function**:
    ```rust
    fn main() {
    ```
    The entry point of the build script.

3. **Copy `memory.x` to Output Directory**:
    ```rust
    let out = &PathBuf::from(env::var_os("OUT_DIR").unwrap());
    File::create(out.join("memory.x"))
        .unwrap()
        .write_all(include_bytes!("memory.x"))
        .unwrap();
    ```
    - `env::var_os("OUT_DIR")`: Retrieves the output directory path set by Cargo.
    - `File::create(out.join("memory.x"))`: Creates a new file named `memory.x` in the output directory.
    - `write_all(include_bytes!("memory.x"))`: Writes the content of the `memory.x` file from the project's root directory to the newly created file in the output directory.

4. **Add Output Directory to Linker Search Path**:
    ```rust
    println!("cargo:rustc-link-search={}", out.display());
    ```
    - `println!("cargo:rustc-link-search={}", out.display())`: Instructs Cargo to add the output directory to the linker search path.

5. **Rebuild Conditions**:
    ```rust
    println!("cargo:rerun-if-changed=memory.x");
    ```
    - `println!("cargo:rerun-if-changed=memory.x")`: Ensures the build script is only re-run if `memory.x` changes. This prevents unnecessary rebuilds.

6. **Linker Arguments**:
    ```rust
    println!("cargo:rustc-link-arg=--nmagic");
    println!("cargo:rustc-link-arg=-Tlink.x");
    ```
    - `println!("cargo:rustc-link-arg=--nmagic")`: Adds the `--nmagic` flag to the linker arguments. This flag is required if memory section addresses are not aligned to 0x10000, which is often the case in embedded projects.
    - `println!("cargo:rustc-link-arg=-Tlink.x")`: Specifies the linker script to use. `-Tlink.x` tells the linker to use the `link.x` script provided by `cortex-m-rt`.

#### 1.8 Providing the `build.rs` script

The provided boiler plate build script inside your current project directory must be renamed from `_build.rs` to `build.rs`.
Now that the build script has been made visible to the cargo tool, you will need to add further search paths to include the C library. Inside the linker search path (see section (4.) of the earlier 1.7 step) append the following statement:

`println!("cargo:rustc-link-search=native=../c_project/lib")`

This adds an additional search path for native libraries.

This directory location is where you were instructed to move the previously generated C library in an earlier step.

#### 1.9 Building and execution

- Once again, build your Rust code (inside the `rust_project` directory) with the command: `cargo build`. This should build without errors.

You should now have a binary ELF file inside the `rust_project/target/thumbv7m-none-eabi/debug` directory named `rust_decypher`. This file needs to be converted into a raw binary format understandable by the hardware.

- Inside the `rust_project` directory, execute the command:

```console
arm-none-eabi-objcopy -O binary target/thumbv7m-none-eabi/debug/rust-decypher rust-decypher.bin
```

- Invoke the **PICSimLab** program

- Ensure that you have selected the `Board->Blue Pill` board

- Load the default board demo with the `File->Load Board Demo` sub-menu

*Note*: You may need to change the `Qemu CPU MIPS` option on the Blue Pill board main window form `No Limit` to `Auto` to get a more realistic execution speed.

- You can now load this binary file inside the device by selecting the `File->Load bin` sub-menu and selecting the previously generated `rust_decypher.bin` file that should be located at the top of your project's directory structure.

![file_load_bin](images/file_load_bin.png)

*Note(1)*: Depending on the circumstances, you may also need to make visible the `Spare parts` window. This is done via the `Modules->Spare parts` sub-menu.

*Note(2)*: **In case of a nasty crash** of the PICSimLab tool and an inability to restart the tool adequately, it is recommended to kill the dead processes and clear the tool cache with those two commands:

```
pkill -9 -f "picsimlab" 2>/dev/null
rm -rf ~/.picsimlab
```

At this point, if all went well you should be able to see the original message printed on the UART terminal window along with the encrypted version and finally the deciphered message, identical to the original message.

This conclude this FFI demonstration where we manually called C function inside a C library from the Rust code.


## Part 2: Automated implementation of Foreign Functions' Interfaces: Rust calling C

### Aims

In the following part we will look at automating the process of integrating C libraries inside a Rust project using bindgen.

### Background

For large translation tasks we will need to automate the process using the bindgen application. In this laboratory, we are going to automatically create FFI bindings for an open-source low level hardware library called `LibOpenCM3`. This library supports various targets such as STM32, Toshiba TX03, Atmel SAM3U, NXP LPC1000, EFM32 and others. You can find the documentation at the following address:

[http://libopencm3.org/](http://libopencm3.org/)

In order to save time the library has already been cloned for you inside the laboratory directory `Part_2/c_project/libopencm3`. We will however, have to build it for our target MCU before we can link it with our Rust application.

Additionally, we will have to create a wrapper, listing all the C header files that we intend to process via `bindgen`. This will result in the automatic generation of the Rust code APIs for the C library.


### Actions

#### 2.1 Build the LibOpenCM3

- Navigate to the `Part_2` directory

- Inside the directory `Part_2/c_project/libopencm3` build the stm32f1xx library with the command:

`make TARGETS='stm32/f1'`

This should create a set of object files in the directory: `Part_2/c_project/libopencm3/lib/stm32/f1` and most importantly this will also create a new library file called: `libopencm3_stm32f1.a` inside the directory: `Part_2/c_project/libopencm3/lib`. This is the C library file the Rust linker will link against.


#### 2.2 Adding a `bindgen` build dependency to `Cargo.toml`

The bindgen tool requires the addition of an entry inside the project's `Cargo.toml` file.

- Open the `Cargo.toml` file found at the root of the Rust project
- Add the following entry to the file:

```toml
[build-dependencies]
bindgen = "0.69.4"
```

#### 2.3 Creating a wrapper header file

As mentioned in introduction, the bindgen tool requires information about which header files to process from the C library. In this project, the C library header files are located inside this directory: `Part_2/c_project/libopencm3/include`. As it happens, this library caters for multiple processors as a result, selecting the relevant files is somewhat challenging and generally a trials and errors process.
In order to make this laboratory feasible in the limited time available, we will provide you with the list of files required by an STM32F1xx based project.

Here is the list of header files that will need to be processed by bindgen:

```C
"cheaders/libopencm3/cm3/assert.h"
"cheaders/libopencm3/cm3/common.h"
"cheaders/libopencm3/cm3/cortex.h"
"cheaders/libopencm3/cm3/doc-cm3.h"
"cheaders/libopencm3/cm3/dwt.h"
"cheaders/libopencm3/cm3/fpb.h"
"cheaders/libopencm3/cm3/itm.h"
"cheaders/libopencm3/cm3/memorymap.h"
"cheaders/libopencm3/cm3/mpu.h"
"cheaders/libopencm3/cm3/nvic.h"
"cheaders/libopencm3/cm3/scb.h"
"cheaders/libopencm3/cm3/scs.h"
"cheaders/libopencm3/cm3/sync.h"
"cheaders/libopencm3/cm3/systick.h"
"cheaders/libopencm3/cm3/tpiu.h"
"cheaders/libopencm3/cm3/vector.h"

"cheaders/libopencm3/stm32/f1/adc.h"
"cheaders/libopencm3/stm32/f1/bkp.h"
"cheaders/libopencm3/stm32/f1/crc.h"
"cheaders/libopencm3/stm32/f1/dac.h"
"cheaders/libopencm3/stm32/f1/dma.h"
"cheaders/libopencm3/stm32/f1/doc-stm32f1.h"
"cheaders/libopencm3/stm32/f1/exti.h"
"cheaders/libopencm3/stm32/f1/flash.h"
"cheaders/libopencm3/stm32/f1/gpio.h"
"cheaders/libopencm3/stm32/f1/i2c.h"
"cheaders/libopencm3/stm32/f1/iwdg.h"
"cheaders/libopencm3/stm32/f1/memorymap.h"
"cheaders/libopencm3/stm32/f1/nvic.h"
"cheaders/libopencm3/stm32/f1/pwr.h"
"cheaders/libopencm3/stm32/f1/rcc.h"
"cheaders/libopencm3/stm32/f1/rtc.h"
"cheaders/libopencm3/stm32/f1/spi.h"
"cheaders/libopencm3/stm32/f1/timer.h"
"cheaders/libopencm3/stm32/f1/usart.h"

"cheaders/libopencm3/dispatch/nvic.h"

"cheaders/libopencmsis/core_cm3.h"
"cheaders/libopencmsis/stm32/f1/irqhandlers.h"
```

- At the root of the **Rust** project, create a file called: `wrapper.h` and include the files listed above to this file; i.e.

```c
#include "cheaders/libopencm3/cm3/assert.h"
#include "cheaders/libopencm3/cm3/common.h"
#include "cheaders/libopencm3/cm3/cortex.h"
// Add the remaining includes...
```

*Note*: Pay **attention** to the `#include` in front of each header files

#### 2.4 Creating a build script

We will now need to create a `build.rs` script file in the root of the rust project. Just like in earlier laboratories, this script will help the custom build process.
In this specific case, we will be generating Rust FFI bindings at compile time for the header files listed in `wrapper.h`. The resulting bindings will be written to `$OUT_DIR/bindings.rs` where `$OUT_DIR` is chosen by cargo.

A default build script is provided in the bindgen documentation ( https://rust-lang.github.io/rust-bindgen/tutorial-3.html ). We will have to further customise it to fit our requirements. Here is the modified version that we will use:

```rust
//! This build script copies the `memory.x` file from the crate root into
//! a directory where the linker can always find it at build time.
//! For many projects this is optional, as the linker always searches the
//! project root directory -- wherever `Cargo.toml` is. However, if you
//! are using a workspace or have a more complicated build setup, this
//! build script becomes required. Additionally, by requesting that
//! Cargo re-run the build script whenever `memory.x` is changed,
//! updating `memory.x` ensures a rebuild of the application with the
//! new memory settings.

use std::env;
use std::fs::File;
use std::io::Write;
use std::path::PathBuf;

fn main() {
    // Put `memory.x` in our output directory and ensure it's
    // on the linker search path.
    let out = &PathBuf::from(env::var_os("OUT_DIR").unwrap());
    File::create(out.join("memory.x"))
        .unwrap()
        .write_all(include_bytes!("memory.x"))
        .unwrap();
    println!("cargo:rustc-link-search={}", out.display());
    println!("cargo:rustc-link-lib=static=opencm3_stm32f1");

    // By default, Cargo will re-run a build script whenever
    // any file in the project changes. By specifying `memory.x`
    // here, we ensure the build script is only re-run when
    // `memory.x` is changed.
    println!("cargo:rerun-if-changed=memory.x");

    // Tell cargo to invalidate the built crate whenever the wrapper changes
    println!("cargo:rerun-if-changed=wrapper.h");

    // The bindgen::Builder is the main entry point
    // to bindgen, and lets you build up options for
    // the resulting bindings.
    let bindings = bindgen::Builder::default()
        // The input header we would like to generate
        // bindings for.
        .header("wrapper.h")
        .clang_arg("-I./cheaders")
        .clang_arg("-DSTM32F1")
        .use_core()
        .ctypes_prefix("cty")
        // Tell cargo to invalidate the built crate whenever any of the
        // included header files changed.
        .parse_callbacks(Box::new(bindgen::CargoCallbacks::new()))
        // Finish the builder and generate the bindings.
        .generate()
        // Unwrap the Result and panic on failure.
        .expect("Unable to generate bindings");

    // Write the bindings to the $OUT_DIR/bindings.rs file.
    let out_path = PathBuf::from(env::var("OUT_DIR").unwrap());
    bindings
        .write_to_file(out_path.join("bindings.rs"))
        .expect("Couldn't write bindings!");
}
```

We have already seen some of the parts of this script in earlier laboratories. This time however a few additions are worth noting:

```rust
println!("cargo:rustc-link-lib=static=opencm3_stm32f1");
```

This statement is used to indicate the name of the C library we manually placed inside the `rust_project/target/debug/deps` directory in an earlier step.

The next section indicates the name of the wrapper file to be used.
Additionally, we provide to the clang tool (used by bindgen), the location of the C library's header files and some defines required by the LibOpenCM3 C library:

```rust
.header("wrapper.h")
.clang_arg("-Icheaders")
.clang_arg("-DSTM32F1")
```
Finally, notice the use of `use_core()` and `ctypes_prefix("cty")` methods used when creating the bindings handle. These methods are needed since we need to generate [no_std] compatible bindings.

- Copy the provided script from the workbook and create a file `build.rs` at the root of the rust project (where the `Cargo.toml` file is located) with this content.

- Add the library path for the recently build LibOpenCM3 C library by adding the following statement:

```rust
println!("cargo:rustc-link-search=native=../c_project/libopencm3/lib/");
```

The bindgen setup is almost done. In the next two steps, we will modify the `main.rs` file of our project to include the generated bindings.


#### 2.5 Including the generated bindings inside the main.rs file

- Open the `rust_project/src/main.rs`
- After the use clauses code section, add the following statement:

```rust
include!(concat!(env!("OUT_DIR"), "/bindings.rs"));
```

This will ensure that the generated bindings are visible to the code inside `main.rs`, thereby allowing us to call these C library functions.

Additionally you will need to declare a few crate wide attributes to avoid warnings related to naming style violations (due to the C functions' name).

- Add the following statements at the top of the `main.rs` file.

```rust
#![allow(non_upper_case_globals)]
#![allow(non_camel_case_types)]
#![allow(non_snake_case)]
```

#### 2.6 Calling the C functions from the Rust code

We are now ready to make calls inside the C library using the generated (soon to be..) bindings.
for this laboratory we will want to access the board's GPIOC and alternatively set and clear the pin 13. This is of course, the venerable blinky test.

The C library API is documented here:

[`http://libopencm3.org/docs/latest/stm32f1/html/group__gpio__file.html`](http://libopencm3.org/docs/latest/stm32f1/html/group__gpio__file.html)

- Inside unsafe blocks, use `gpio_set()` and `gpio_clear()` to implement the blink application.

**Note**: The `main.rs` file provide the constants: `GPIOC` and `GPIO_PIN_13` to be used as arguments to the calls.

#### 2.7 Compile and run

- You can now compile the code with the command `cargo build`. This in turn will call the `build.rs` script that will generate the bindings before performing the compile and link operations.

- If all went well you should now have an ELF file generated. Inside the `rust_project` directory, execute the command:

```console
arm-none-eabi-objcopy -O binary target/thumbv7m-none-eabi/debug/stm32f1xxgpio_FFI stm32f1xxgpio_FFI.bin
```

- Repeat the process described in part 1.9 in order to invoke the **PICSimLab** program

- You can now load this binary file inside the device by selecting the `File->Load bin` sub-menu and selecting the previously generated `stm32f1xxgpio_FFI.bin` file that should be located at the top of your project's directory structure. With some luck, you should now be able to see a flashing LED on the bluepill board.

## Part 3: Manual implementation of Foreign Functions' Interfaces: C calling Rust

### Aims

We will now turn our attention to the opposite operation; In other words, manually calling Rust functions from the C code.

### Background

In this exercise we are going to attempt to call a Rust device driver functions from a C program in a manual way.
The C code contains the `main()` function and uses the LibOpenCM3 library that we introduced earlier. On the Rust side we will make use of an existing LCD driver library.

Calling Rust code from C can be a somewhat challenging since some of the existing Rust constructs do not find a correspondence in the C world. For this reason, we will create a simpler API that will then be invoked from the C world.

### Actions

#### 3.1 Creating a Rust library project

The `rust_project` directory is where we will edit our Rust files. This project was pre-created for you, with the crate template: `cortex-m-quickstart`.

The `memory.x` and the `Cargo.toml` and `.cargo/config.toml` file were all tuned specifically to accommodate the selected MCU target.
Most of these operations were demonstrated in previous exercises hence, we are not asking you to repeat them here.

The generic project created is a binary crate project. However, in this laboratory we intend to create a library instead; As a result we are going to change the default source file.


- Inside the `Part_3/rust_project/src` directory, delete the `main.rs` file
- Inside the same directory, create a new file called `lib.rs`

- At the top of the `lib.rs` file will need the common crate attributes found in embedded project:

```rust
#![no_std]
#![no_main]
```

- Next you will need to provide the use clause declarations. For some of them, we have already used them in earlier laboratories. However, two new crates are also found there. These new crates will be used to drive an ssd1306 LCD screen.

```rust
use panic_halt as _;
use core::slice;

use stm32f1xx_hal::{
    i2c::{BlockingI2c, DutyCycle, Mode},
    prelude::*,
    stm32,
};

use embedded_graphics::{
    image::{Image, ImageRaw},
    pixelcolor::BinaryColor,
    prelude::*,
};

use ssd1306::{prelude::*, I2CDisplayInterface, Ssd1306};
```

- For readability, create a constant `MAX_STR_LEN` of `usize` type, set to 512.

Lastly, the function that will be our display driver is as follows:

```rust
fn display_icon(input_ptr: *const u8, len: usize) {

    let mut data: &'static [u8] = &[0xFF; MAX_STR_LEN];

    unsafe {
        //Ensuring the pointer is not null and the length is within bounds
        if input_ptr.is_null() || len > MAX_STR_LEN {
            // data remains unchaged
        } else {
            data = slice::from_raw_parts(input_ptr, len);
        }
    }

    let dp = stm32::Peripherals::take().unwrap();

    let mut flash = dp.FLASH.constrain();

    let rcc = dp.RCC.constrain();

    let clocks = rcc.cfgr.freeze(&mut flash.acr);

    let mut afio = dp.AFIO.constrain();

    let mut gpiob = dp.GPIOB.split();

    let scl = gpiob.pb8.into_alternate_open_drain(&mut gpiob.crh);
    let sda = gpiob.pb9.into_alternate_open_drain(&mut gpiob.crh);

    let i2c = BlockingI2c::i2c1(
        dp.I2C1,
        (scl, sda),
        &mut afio.mapr,
        Mode::Fast {
            frequency: 400_000.Hz(),
            duty_cycle: DutyCycle::Ratio2to1,
        },
        clocks,
        1000,
        10,
        1000,
        1000,
    );

    let interface = I2CDisplayInterface::new(i2c);
    let mut display = Ssd1306::new(interface, DisplaySize128x64, DisplayRotation::Rotate0)
        .into_buffered_graphics_mode();
    display.init().unwrap();

    let raw: ImageRaw<BinaryColor> = ImageRaw::new(data, 64);

    let im = Image::new(&raw, Point::new(32, 0));

    im.draw(&mut display).unwrap();

    display.flush().unwrap();
}
```

- Copy this function inside the library file
- You will now need to declare this function as a `pub unsafe extern "C"` function to ensure the Rust compiler will use an ABI compatible with the one expected by the C linker.
- Additionally, you will have to indicate to the compiler that it should not mangle the `display_icon()` function. This is done by defining this attribute `#[unsafe(no_mangle)]` before the function's definition.

The aim of this exercise is primarily to learn how FFI works in Rust. As a consequence we will not spend time explaining the details of the implementation of the `display_icon()` function. However it is worth spending time looking at the types used for the arguments of this function.

From the C side we intent to send a raw image as an array of 512 bytes. For this reason, the compatible types chosen on the Rust side are a raw pointer to `u8` values: `*const u8`. For the length argument an unsigned 32 bits value is expected. As a result, we can use a `usize` type on the Rust side.

#### 3.2 Changing the project to a library crate

The default `Cargo.toml` file generated from the project's template is designed for a basic binary crate. In this exercise we intend to create a Rust library; As a result we need to create a library section inside the `Cargo.toml` file.
This library will have to be qualified as being of a static type.

- Add the following section to the existing `Cargo.toml` file of the Rust project

```toml
[lib]
name = "my_rust_lib"
crate-type = ["staticlib"]
```

#### 3.3 Adding the necessary crates for the SSD1306 support

Inside the `lib.rs` file created earlier we have defined two use clauses providing the required driver code for the display. Specifically:

```rust
use embedded_graphics::{
    image::{Image, ImageRaw},
    pixelcolor::BinaryColor,
    prelude::*,
};

use ssd1306::{prelude::*, I2CDisplayInterface, Ssd1306};
```

These two crates need to be added to the `Cargo.toml` file.

- Add the two new crates to the existing list of dependencies as such:

```toml
embedded-graphics = "0.8.1"
ssd1306 = "0.8.4"
```

#### 3.4 Building the Rust library

We have now reached the point when we can generate the Rust library before we can refer to it from the C code.

- Build the project with the command:

`cargo build --release`

The generated library will be placed here: `Part_3/rust_project/target/thumbv7m-none-eabi/release/libmy_rust_lib.a`

- Move the library file to the C project's directory with the following command (from the top of the Rust's project directory structure):

`cp target/thumbv7m-none-eabi/release/libmy_rust_lib.a ../c_project/external/lib/`


####  3.5 Creating a C header file for the Rust FFI

The C project was created from the LibOpenCM3 project template in the same way described in earlier laboratories.
The first step in making calls to Rust functions from the C side is to create a C header file containing all of the Rust functions' declaration using a C interface.
As we saw earlier, the Rust function that we intend to use from the C side has the following declaration:

```rust
fn display_icon(input_ptr: *const u8, len: usize)
```

In summary, we intend to pass to this Rust function an array of bytes from the C side, representing a Raw image. To transpose the raw Rust pointer we can simply use a:

```c
const unsigned char *
```

Similarly, we also send an information about the length information (in bytes). This is a Rust `usize` value. In the Arm ABI definition, a `usize`  value corresponds to an unsigned 32 bit value. As a result it is befitting to use the C type:

```c
unsigned int
```

- Navigate to the directory: `Part_3/c_project/external/include`
- Create a header file named:

`my_rust-lib.h`

- Place the following function declaration inside of it:

```c
#ifndef MYLIBRARY_H_
#define MYLIBRARY_H_

void display_icon(const unsigned char *data, unsigned int len);

#endif // MYLIBRARY_H_
```

#### 3.6 Making use of the Rust driver from C

It is now time to reap the benefits from our prior setup steps. We are going to call into the Rust library from the main C file. The provided C file is in essence initialising various peripherals (GPIO, RCC, I2C) and simply blinking an LED to show signs of life.

We are going to augment this application by sending an image to a Rust library function.

- Open the file:

`Part_3/c_project/my-project/my-project.c`

- Include the header file for the Rust library:

```c
#include "../external/include/my_rust_lib.h"
```

- Inside the C file you will find a code section that defines a data array called `static_data`. Immediately after this, you will need to make a call to the `display_icon()` function implemented inside the Rust library. The first argument of the function should be the data array, the second argument should be the size (in bytes) of the array passed (hint: use `sizeof()`).

#### 3.7 Building the C application

The last steps remaining for this laboratory are to make and execute the application. However, for the curious minded, it might be worth casting a eye on the make files of the C project to see how the Rust library is being added to the C project.

- Open the file:

`Part_3/c_project/my-project/Makefile`

Note the definitions related to the locations of both the library file and the include file containing the headers.

```c
# External library paths
EXTERNAL_LIB_PATH = ../external/lib
EXTERNAL_INCLUDE_PATH = ../external/include
```

Furthermore, Note the addition of the library file itself. This will be required by the C linker.

```c
# Adds the library path and the library itself to linker flags
LDLIBS += -lmy_rust_lib -static
```
Now that we have a better understanding about the build process for the C project, we can now proceed with it.

- Inside the directory `Part_3/c_project/my-project` execute the command

`make V=1`

This should show all of the details of the commands used to build and link the application. The make process creates both an ELF file and a binary file for us.

- Load the `blink_led.bin` file inside the PICSimLab board using the same procedure as before.

You should be able to see both an image on the screen (driven by the Rust library) and the led flashing (driven by the C library). You might need to press the board's **reset button** before you can display the graphic onto the LCD display.

## If you have time

## Part 4: Automated implementation of Foreign Functions' Interfaces: C calling Rust

### Aims

Lastly, we will now look at automating the creations of Rust software interfaces to facilitate its integration within a C code base.

### Background


In a previous exercise we have seen how to explicitly define Rust code along with a C wrapper to bridge a C application with a Rust library.

This is a viable option for relatively short code. In a situation where we have to deal with a complex and extensive Rust library, we will want to automate this process. This can be done with a tool called [cbindgen](https://github.com/mozilla/cbindgen/blob/master/docs.md).

The process is relatively straight forward if we have correctly defined the dependencies and located the right files in the right locations. For this reason, this laboratory is going to be mainly centred around configuring projects.

In very much the same way as earlier exercises we are going to make use of an actual C project template for the libOpenCM3 vendor agnostic C hardware abstraction layer. This library was downloaded and compiled for you using these steps:

1. git clone --recurse-submodules https://github.com/libopencm3/libopencm3-template.git c_project
2. cd c_project
3. `make -C libopencm3 TARGETS='stm32/f1'`

Unfortunately, the automatically generated C project template is generic, we will have to replace the Makefile with a different one to bring in the Rust library. This will be done in one of the later steps.

On the Rust side the project was created with the crate template: `cortex-m-quickstart`.

The `memory.x` and the `Cargo.toml` and `.cargo/config.toml` file were all tuned specifically to accommodate are selected MCU target. Most of these operations were demonstrated in previous exercises hence, we are not asking you to repeat them here.

The objective of this exercise will be to use a logging function belonging to a Rust library from the C code.


### Actions

#### 4.1 Adding the cbindgen dependencies to Cargo.toml

As mentioned, for the sake of expediency, the current `Cargo.toml` file has already been updated with the required dependencies for the `STM32f103`.

We will now add the specific dependencies related to the use of `cbindgen`.

- Inside the `rust_project` directory open the `Cargo.toml` file.
- Inside the `Cargo.toml` file, add the following dependency to facilitate the use of C-like types:

```toml
cty = "0.2.2"
```

- Bellow the `[dependencies]` section, add a new section required for the build process (controlled by the build.rs script). This spcifies the need for the cbindgen tool.

```toml
[build-dependencies]
cbindgen = "0.26.0"
```

#### 4.2 Adding the library definition to the  Cargo.toml

The default project's type is a binary executable. In our case we want to create a library instead of an executable. For this reason, we will need to modify the `Cargo.toml` file in order to clarify this requirement.

- Add the following section bellow the `[package section]`

```toml
[lib]
name = "logger"
crate-type = ["staticlib"]
```
This concludes the list of changes needed for the `Cargo.toml` file. We should now be able to compile a rust library, using c-like types where needed and use cbindgen during the build step to automatically generate C bindings for us.

#### 4.3 Creating a Rust library file

Currently, the default Rust code generated by the cortex-m-quickstart template is a basic `main.rs` file. This main file is of no use to us since we intend to create our own library. As a result we will have to remove this file and replace it with our own.

- Navigate to the `Part_4/rust_project/src` directory
- Remove the `main.rs` file
- Create a new file called: `lib.rs`

####  4.4 Putting together the library code

We now have a clean slate for our rust library. All that we need to do at this point in time, is to provide some functionality.

This Rust library is intended to be called from C via the FFI. It uses the `no_std` attribute, interacts with hardware peripherals, and includes a function that can be called from C to report a configuration structure.

**Crate wide attributes**

We first will indicate that the Rust code does not use the standard library, which is typical for embedded systems. Instead, it relies on the `core` library.

- Add the following code:

```rust
#![no_std]
```


**Imports and Dependencies**

Next we will imports necessary modules and traits:
  - `core::fmt::Write` and `core::panic::PanicInfo` for formatting and panic handling.
  - `stm32f1xx_hal` for hardware abstraction layer (HAL) specific to STM32F1 microcontrollers, including peripheral access (`pac`), prelude traits (`prelude::*`), and serial communication (`serial`).

- Add the following code:

```rust
use core::fmt::Write;
use core::panic::PanicInfo;

use stm32f1xx_hal::{
    pac,
    prelude::*,
    serial,
};
```

**Panic Handler**

We now need to define a panic handler required in `no_std` environments. When a panic occurs, it enters an infinite loop. This is essential for handling unexpected errors in embedded systems where there is no standard output for panic messages.

- Add the following code:

```rust
#[panic_handler]
fn panic(_info: &PanicInfo) -> ! {
    loop {}
}
```

**Define the data structure**

Next step, define a `TuneConfig` structure representing the configuration for some operation, with fields for `pulse_width` and `duration`
The attribute:`#[repr(C)]` ensures the Rust struct has a C-compatible memory layout, which is crucial for interoperability with C.

- Add the following code:

```rust
#[repr(C)]
pub struct TuneConfig {
    pub pulse_width: u16,
    pub duration: u8,
}
```

**Create the `display_config` Function**

The `display_config()` function initialises the hardware peripherals and writes the configuration values to a serial output (UART). The general structure of this function will provide these steps:

1. **Peripheral Access**: Obtains access to device-specific peripherals.
2. **HAL Structs**: Converts raw peripherals into higher-level HAL structs.
3. **Clock Configuration**: Configures the system clock.
4. **GPIO Configuration**: Prepares GPIO pins for UART communication.
5. **Serial Setup**: Sets up the USART (Universal Synchronous/Asynchronous Receiver-Transmitter) for serial communication.
6. **Writing to UART**: Sends the configuration data (pulse width and duration) over UART.

- Add the following code to the library `lib.rs`:

```rust
fn display_config(config: &TuneConfig) {
    // Get access to the device specific peripherals from the peripheral access crate
    let dp = pac::Peripherals::take().unwrap();

    // Take ownership over the raw flash and rcc devices and convert them into the corresponding
    // HAL structs
    let mut flash = dp.FLASH.constrain();
    let rcc = dp.RCC.constrain();
    let mut afio = dp.AFIO.constrain();

    // Freeze the configuration of all the clocks in the system and store the frozen frequencies in
    // `clocks`
    let clocks = rcc.cfgr.sysclk(8.MHz()).freeze(&mut flash.acr);

    // Prepare the GPIOA peripheral, PA9 and PA10 for USART1
    let mut gpioa = dp.GPIOA.split();
    let pin_tx = gpioa.pa9.into_alternate_push_pull(&mut gpioa.crh);
    let pin_rx = gpioa.pa10;

    // Set up the usart device. Take ownership over the USART register and tx/rx pins. The rest of
    // the registers are used to enable and configure the device.
    let mut serial = serial::Serial::new(
        dp.USART1,
        (pin_tx, pin_rx),
        &mut afio.mapr,
        serial::Config::default()
            .baudrate(9600.bps())
            .wordlength_8bits()
            .parity_none(),
        &clocks,
    );

    writeln!(serial, "Pulse width: {}\r", config.pulse_width).unwrap();
    writeln!(serial, "Duration: {}\r", config.duration).unwrap();
}
```

**Create the FFI Function `report`**

We finally need to provides a function that can be called from C to report the configuration. The different parts of this function's implementation are as follows:

1. **`#[unsafe(no_mangle)]`**: Ensures the function name is not altered by Rust's name mangling, making it accessible from C
2. **`pub unsafe extern "C"`**: Specifies the function uses the C calling convention, which is necessary for interoperability with C code
3. **Null Check**: Checks if the pointer is null before dereferencing
4. **Unsafe Block**: Dereferences the raw pointer to a Rust reference safely. In this code, the `unsafe` block is required because dereferencing a raw pointer can lead to undefined behavior if not handled correctly.
5. **Calls `display_config`**: Uses the dereferenced configuration to display the values via UART.

- Add the following code to the library file:

```rust
#[unsafe(no_mangle)]
pub unsafe extern "C" fn report(config: *const TuneConfig) {
    if config.is_null() {
        return;
    }

    unsafe {
        display_config(&*config);
    }
}
```

#### 4.5 Build script alterations

We need to modify the `build.rs` to include the build commands as part of the build process. Once again, the existing build script is generic and designed for building a binary crate instead of a library crate. In theory, we could go through the original script lines by lines and make alterations. Pragmatically, this will be a very error prone operation with limited learning outcome. For this reason we will replace the entire file content with new content tuned for compiling a library and generating C bindings.

- Open the existing `build.rs` file
- Clear the exiting content.
- Add the following code:

```rust
use std::env;
use std::path::PathBuf;

fn main() {
    // Get the crate directory
    let crate_dir = env::var("CARGO_MANIFEST_DIR").unwrap();

    // Configure cbindgen to generate C bindings
    let mut config: cbindgen::Config = Default::default();
    config.language = cbindgen::Language::C;

    // Generate the bindings and write them to the crate directory (root of the project)
    let bindings_path = PathBuf::from(crate_dir.clone()).join("bindings.h");

    if let Err(e) = cbindgen::Builder::new()
        .with_crate(crate_dir)
        .with_config(config)
        .generate()
        .map(|bindings| bindings.write_to_file(&bindings_path))
    {
        panic!("Unable to generate bindings: {:?}", e);
    }

    // Ensure the build script is re-run if any of these files change
    println!("cargo:rerun-if-changed=build.rs");
    println!("cargo:rerun-if-changed=src/lib.rs");
}
```

- You can now save the file before moving to the build process.

#### 4.6 Building the library

We are going to execute the build process to generate both the library file and the C bindings file.

- Run the command:

`cargo build --release`

You should now be able to observe the creation of two new files:

`Part_4/rust_project/bindings.h`

`Part_4/rust_project/target/thumbv7m-none-eabi/release/liblogger.a`

The bindings.h file was generated by bindgen and represents the code that we would have had to generate by hand as seen in the previous exercise.

These two file need to be made available to the C program.

#### 4.7 Moving the generated files to the C project's directory

Inside the C project we have dedicated directories for external libraries and include files. We will now provide the missing files for the C project before we can alter the Makefile.

- Execute the copy commands from the Rust project's root directory:

`cp target/thumbv7m-none-eabi/release/liblogger.a ../c_project/external/lib/`

`cp bindings.h ../c_project/external/include/`

#### 4.8 Updating the C project's Makefile

The provided Makefile is designed for a general purpose C project. We will have to alter it such that we can include the Rust library into the build process.

Once more, in principle, we could surgically remove and replace individual lines inside the Makefile but for the sake of keeping this exercise engaging and less error prone, you will be asked to replace the existing content with a provided content.

Although this workshop isn't about learning how to create Makefiles, it is worth understanding the basics of this file.

1. The `DEVICE` variable specifies the targeted MCU. in our case an `stm32f103c6`
2. The `EXTERNAL_LIB_PATH` indicates the directory of the compiled Rust library
3. The `EXTERNAL_INCLUDE_PATH` indicates the directory of the generated `bindings.h` file
4. The `INCLUDES` variable aggregates all of the include paths required for compilation
5. The `LDLIBS` provide the explicit name of the Rust library (logger)

With these information in mind replace the content of the existing `Part_4/c_project/my-project/Makefile` file with this code:

```
PROJECT = blink_led
BUILD_DIR = bin

CFILES = my-project.c

DEVICE=stm32f103c6
OOCD_FILE = board/stm32f1.cfg

# External library paths
EXTERNAL_LIB_PATH = ../external/lib
EXTERNAL_INCLUDE_PATH = ../external/include

# Include path for the external library
INCLUDES += -I$(EXTERNAL_INCLUDE_PATH)

# Library path and the library itself to linker flags
LDLIBS += -llogger -static

# Makefile secret sauce (do not change)
VPATH += $(SHARED_DIR)
INCLUDES += $(patsubst %,-I%, . $(SHARED_DIR))
OPENCM3_DIR=../libopencm3

include $(OPENCM3_DIR)/mk/genlink-config.mk
include ../rules.mk
include $(OPENCM3_DIR)/mk/genlink-rules.mk
```

#### 4.9 Fine tuning the rules.mk file

Unfortunately, once again the rules.mk file defining global makefiles settings isn't perfect for our application. It will need to be fine-tuned to allow the use of the imported Rust library along with some linker flags tuning. This will cater for the latest versions of the GNU linker's requirements.

These changes are fairly minimal in number but highly significant in their outcome. Once again, in an effort to reduce potential typos or mistakes you will be asked to replace the existing code with the provided one. Nevertheless, it might be interesting for you, to diff the content of the original file with the new content. You should see that the changes are mainly related to the definitions of the `TGT_LDFLAGS` variable. In particular the ordering of the flags used in the command line as well as some small tuning such as:

```
TGT_LDFLAGS += -z noexecstack
```

Used to avoid warning messages related to the executability of the stack region.

Feel free to decide if you want to execute the diff command to see those variations.

- Open the `Part_4/c_project/rules.mk`

**Note**: In Makefiles, the **TAB character has a crucial syntactic role**: it indicates command lines that should be executed for a given target. Specifically, any command line associated with a target must begin with a **TAB character** (not spaces).  For example:

```
target: dependencies
<TAB> command
```

- Replace the existing code with the following code:

```
# This version of rules.mk expects the following to be defined before
# inclusion..
### REQUIRED ###
# OPENCM3_DIR - duh
# PROJECT - will be the basename of the output elf, eg usb-gadget0-stm32f4disco
# CFILES - basenames only, eg main.c blah.c
# CXXFILES - same for C++ files. Must have cxx suffix!
# DEVICE - the full device name, eg stm32f405ret6
#  _or_
# LDSCRIPT - full path, eg ../../examples/stm32/f4/stm32f4-discovery/stm32f4-discovery.ld
# OPENCM3_LIB - the basename, eg: opencm3_stm32f4
# OPENCM3_DEFS - the target define eg: -DSTM32F4
# ARCH_FLAGS - eg, -mthumb -mcpu=cortex-m4 -mfloat-abi=hard -mfpu=fpv4-sp-d16
#    (ie, the full set of cpu arch flags, _none_ are defined in this file)
#
### OPTIONAL ###
# INCLUDES - fully formed -I paths, if you want extra, eg -I../shared
# BUILD_DIR - defaults to bin, should set this if you are building multiarch
# OPT - full -O flag, defaults to -Os
# CSTD - defaults -std=c99
# CXXSTD - no default.
# OOCD_INTERFACE - eg stlink-v2
# OOCD_TARGET - eg stm32f4x
#    both only used if you u         se the "make flash" target.
# OOCD_FILE - eg my.openocd.cfg
#    This overrides interface/target above, and is used as just -f FILE
### TODO/FIXME/notes ###
# No support for stylecheck.
# No support for BMP/texane/random flash methods, no plans either
# No support for magicall y finding the library.
# C++ hasn't been actually tested with this..... sorry bout that. ;)
# Second expansion/secondary not set, add this if you need them.

BUILD_DIR ?= bin
OPT ?= -Os
CSTD ?= -std=c99

# Be silent per default, but 'make V=1' will show all compiler calls.
# If you're in  sane, V=99 will print out all sorts of things.
V?=0
ifeq ($(V),0)
Q	:= @
NULL	:= 2>/dev/null
endif

# Tool paths.
PREFIX	?= arm-none-eabi-
CC	= $(PREFIX)gcc
CXX	= $(PREFIX)g++
LD	= $(PREFIX)gcc
OBJCOPY	= $(PREFIX)objcopy
OBJDUMP	= $(PREFIX)objdump
OOCD	?= openocd

OPENCM3_INC = $(OPENCM3_DIR)/include

# Inclusion of library header files
INCLUDES += $(patsubst %,-I%, . $(OPENCM3_INC) )

OBJS = $(CFILES:%.c=$(BUILD_DIR)/%.o)
OBJS += $(CXXFILES:%.cxx=$(BUILD_DIR)/%.o)
OBJS += $(AFILES:%.S=$(BUILD_DIR)/%.o)
GENERATED_BINS = $(PROJECT).elf $(PROJECT).bin $(PROJECT).map $(PROJECT).list $(PROJECT).lss

TGT_CPPFLAGS += -MD
TGT_CPPFLAGS += -Wall -Wundef $(INCLUDES)
TGT_CPPFLAGS += $(INCLUDES) $(OPENCM3_DEFS)

TGT_CFLAGS += $(OPT) $(CSTD) -ggdb3
TGT_CFLAGS += $(ARCH_FLAGS)
TGT_CFLAGS += -fno-common
TGT_CFLAGS += -ffunction-sections -fdata-sections
TGT_CFLAGS += -Wextra -Wshadow -Wno-unused-variable -Wimplicit-function-declaration
TGT_CFLAGS += -Wredundant-decls -Wstrict-prototypes -Wmissing-prototypes

TGT_CXXFLAGS += $(OPT) $(CXXSTD) -ggdb3
TGT_CXXFLAGS += $(ARCH_FLAGS)
TGT_CXXFLAGS += -fno-common
TGT_CXXFLAGS += -ffunction-sections -fdata-sections
TGT_CXXFLAGS += -Wextra -Wshadow -Wredundant-decls  -Weffc++

TGT_ASFLAGS += $(OPT) $(ARCH_FLAGS) -ggdb3

TGT_LDFLAGS += -T$(LDSCRIPT) -nostartfiles
TGT_LDFLAGS += $(ARCH_FLAGS)
TGT_LDFLAGS += -specs=nano.specs
TGT_LDFLAGS += -z noexecstack
TGT_LDFLAGS += -Wl,--gc-sections
TGT_LDFLAGS += -L$(OPENCM3_DIR)/lib -L$(EXTERNAL_LIB_PATH)
# OPTIONAL
#TGT_LDFLAGS += -Wl,-Map=$(PROJECT).map
ifeq ($(V),99)
TGT_LDFLAGS += -Wl,--print-gc-sections
endif

# Linker script generator fills this in for us.
ifeq (,$(DEVICE))
LDLIBS += -l$(OPENCM3_LIB)
endif
# nosys is only in newer gcc-arm-embedded...
#LDLIBS += -specs=nosys.specs
LDLIBS += -Wl,--start-group -lc -lgcc -lnosys -Wl,--end-group

# Burn in legacy hell fortran modula pascal yacc idontevenwat
.SUFFIXES:
.SUFFIXES: .c .S .h .o .cxx .elf .bin .list .lss

# Bad make, never *ever* try to get a file out of source control by yourself.
%: %,v
%: RCS/%,v
%: RCS/%
%: s.%
%: SCCS/s.%

all: $(PROJECT).elf $(PROJECT).bin
flash: $(PROJECT).flash

# error if not using linker script generator
ifeq (,$(DEVICE))
$(LDSCRIPT):
ifeq (,$(wildcard $(LDSCRIPT)))
    $(error Unable to find specified linker script: $(LDSCRIPT))
endif
else
# if linker script generator was used, make sure it's cleaned.
GENERATED_BINS += $(LDSCRIPT)
endif

print-%: ; @echo $*=$($*)

# Need a special rule to have a bin dir
$(BUILD_DIR)/%.o: %.c
	@printf "  CC\t$<\n"
	@mkdir -p $(dir $@)
	$(Q)$(CC) $(TGT_CFLAGS) $(CFLAGS) $(TGT_CPPFLAGS) $(CPPFLAGS) -o $@ -c $<

$(BUILD_DIR)/%.o: %.cxx
	@printf "  CXX\t$<\n"
	@mkdir -p $(dir $@)
	$(Q)$(CXX) $(TGT_CXXFLAGS) $(CXXFLAGS) $(TGT_CPPFLAGS) $(CPPFLAGS) -o $@ -c $<

$(BUILD_DIR)/%.o: %.S
	@printf "  AS\t$<\n"
	@mkdir -p $(dir $@)
	$(Q)$(CC) $(TGT_ASFLAGS) $(ASFLAGS) $(TGT_CPPFLAGS) $(CPPFLAGS) -o $@ -c $<

$(PROJECT).elf: $(OBJS) $(LDSCRIPT) $(LIBDEPS)
	@printf "  LD\t$@\n"
	$(Q)$(LD) $(TGT_LDFLAGS) $(OBJS) $(LDLIBS) -o $@

%.bin: %.elf
	@printf "  OBJCOPY\t$@\n"
	$(Q)$(OBJCOPY) -O binary  $< $@

%.lss: %.elf
	$(OBJDUMP) -h -S $< > $@

%.list: %.elf
	$(OBJDUMP) -S $< > $@

%.flash: %.elf
	@printf "  FLASH\t$<\n"
ifeq (,$(OOCD_FILE))
	$(Q)(echo "halt; program $(realpath $(*).elf) verify reset" | nc -4 localhost 4444 2>/dev/null) || \
		$(OOCD) -f interface/$(OOCD_INTERFACE).cfg \
		-f target/$(OOCD_TARGET).cfg \
		-c "program $(realpath $(*).elf) verify reset exit" \
		$(NULL)
else
	$(Q)(echo "halt; program $(realpath $(*).elf) verify reset" | nc -4 localhost 4444 2>/dev/null) || \
		$(OOCD) -f $(OOCD_FILE) \
		-c "program $(realpath $(*).elf) verify reset exit" \
		$(NULL)
endif

clean:
	rm -rf $(BUILD_DIR) $(GENERATED_BINS)

.PHONY: all clean flash
-include $(OBJS:.o=.d)
```

#### 4.10 Creating a main.c file

The existing default `main()` function is located in `Part_4\c_project\my-project\my-project.c`. When examining it you should see that this is rather basic implementation of an un-inspiring byte reversal algorithm. We are going to spice this up by creating a blinky application with some extra logging capabilities!

The blinking part will be fully implemented in C using the clock controller and the GPIOs while, the logging will be done in the Rust world using the UART.

- Open the `c_project\my-project\my-project.c` file
- Replace the existing code with the following code:

```c
#include <libopencm3/stm32/rcc.h>
#include <libopencm3/stm32/gpio.h>

// [TODO] Include the library for the Rust drivers

void init_clocks(void);
void init_io(void);
int main(void);

void init_clocks(void) {
  // internal oscillator (HSI) at 48MHz
  rcc_clock_setup_pll(&rcc_hsi_configs[RCC_CLOCK_HSI_48MHZ]);
  // set ABP1 divider to 2 to achieve 24MHz (must be <36MHz)
  rcc_set_ppre1(RCC_CFGR_PPRE1_HCLK_DIV2);
}

void init_io(void) {
  //Enable GPIO C for LED on PC13
  rcc_periph_clock_enable(RCC_GPIOC);
  //Set PC13 as output
  gpio_set_mode(GPIOC, GPIO_MODE_OUTPUT_2_MHZ, GPIO_CNF_OUTPUT_PUSHPULL, GPIO13);
}

int main() {
  init_clocks();
  init_io();

// [TODO] define a variable of type TuneConfig and set its content to arbitrary values

// [TODO] Call the report Rust library function with the address of the variable previoulsy created as a single argument

  while (true) {
    //gpio_toggle(GPIOC, GPIO13);
    gpio_clear(GPIOC, GPIO13);
    for (unsigned int i=0; i<166666666; i++) { __asm__("mov r0, r0"); }
    gpio_set(GPIOC, GPIO13);
    for (unsigned int i=0; i<166666666; i++) { __asm__("mov r0, r0"); }
  }

  return 0;
}
```

This should be all that we need to do for this blinky application. Although we will not go into the details of the C code, it is fairly self explanatory. In this code the pin 13 (Board's LED) will be blinking.


#### 4.11 Adding calls into the Rust library

You might have noticed in the provided blinky code we have a few code sections marked with a  [TODO] label. These are the places where we are going to have to add code to call into the Rust library

- Add the include statement to include the bindings header file:

```c
#include "../external/include/bindings.h"
```

- Add the code to define a variable of type `TuneConfig` and set its content to arbitrary values

```c
TuneConfig my_conf;
my_conf.pulse_width = 1000;
my_conf.duration = 5;
```

- Add a call to the report Rust library function with the address of the variable previously created as a single argument

```c
report(&my_conf);
```

This completes the creation of the C file. We can now build the C application.


#### 4.12 Building the C application

- Inside the `c_project/my-project` directory, invoke the command:

`make V=1`

This should make the project and output information about the commands executed. The result of that command will be two files:

`blink_led.bin`
`blink_led.elf`

The ELF file would be useful if we intended to run a debug session. In this case however we only want to execute the code on the development board.

- Just like before, load the `bin` file inside the PICSimLab virtual Blue Pill board

You should now be able to  witness the message printed on the UART serial terminal via the Rust library. Note also that the LED is blinking as expected.

This demonstrates that we can successfully link a Rust library with a C project and make FFI calls from the C world. All of this with the help of cbindgen to generate the C bindings automatically based on the existing Rust code.


# Memory Management

## Part 1: Experiencing stack overflows

### Aims

In this exercise we will look at the dangers of stack overflows in an application. 

### Background

Although the Rust language is an intrinsically memory safe language, it cannot cater for the hardware limitations of a system. In other words, stack resources are finite and due to the dynamic nature of stack allocation, a Rust compiler cannot foresee how much stack would be needed at run-time. Practically, this means that it is possible to write rust code that will crash due to a stack overflow.

In this example we will study the implementation of a recursive function that allocates large arrays on the stack each time it is called. This function looks as such:

```rust
fn factorial(n: u32) -> u32 {
    // Allocate and initialize two kilobytes of stack memory to provoke stack overflow
    let use_stack: [u8; 2048] = [0xAA; 2048];

    match n {
        0 | 1 => 1,
        _ => n * factorial(n - 1),
    }
}
```

The `use_stack` variable is filled with a different content each time the function is recursively called. As a reminder, the stack region, starts at the top of the RAM region defined inside the `memory.x` file and grows down in the address range as new values are added to it.

We can create an artificial `DATA` as a mutable static value and place it in the `.data` section of the memory. In the lectures we have seen that traditionally, the `.data` section is placed in RAM, just above the code sections (`.text`).

Ideally, the stack will never grow far enough to get to the location of the `DATA` value inside the memory. 

Well, you might have already guessed what we are about to do? Yes indeed, we are going to make this happen and as a result, we will overwrite valid values inside the `DATA` array with values from the stack.

The static DATA array is defined as:

```rust
const PATTERN: u32 = 0xdeadbeef;

// initialize some RAM to a known 2K byte pattern
#[used]
#[unsafe(link_section = ".data")]
static mut DATA: [u32; 512] = [PATTERN; 512];
```

Two attributes are used to insure that the data does not get optimised away and is placed where we want it to be in memory. This way, our example will always behave as we want it to, post compile/link operations.

Lastly, for good measure, we are going to add to stack overflow check in the code to help us debug it. Inside the previously shown `factorial()` function, we will have the following additional code:

```rust
if unsafe { DATA.last() } != Some (&PATTERN) {
    // DATA never gets updated so this code should never execute
    loop {}
}
```

Here we are checking that, at no point during the execution of the code, the last value of the static DATA array gets changed form `0xdeadbeef`.


### Actions

#### 1.1 Run with a working application

- Take a look at the `Part_1/src/main.rs` file to familiarise yourself with the code

*Note*: Pay attention to the factorial function call from within the `main()` function. It is currently set to 5. This means that for now, from a quick back of an envelope calculation we can determine that we should not get an overflow: (20KB[MEMORY] - 2KB[DATA] - >10KB[STACK]).

- Build the application with:

```
cargo build
```

For this exercise, we will need a processor with an MPU such as the STM32F405RGT6, used on the NetDuino Plus 2 board.

- Start the processor emulator:

```console
qemu-system-arm \
    -cpu cortex-m4 \
    -machine netduinoplus2 \
    -nographic \
    -kernel target/thumbv7em-none-eabihf/debug/factorial-stack-overflow \
    -s \
    -S \
    -semihosting-config enable=on
```

*Note*: The details of the command line are:

**qemu-system-arm**

This is the QEMU executable for simulating ARM-based systems.

**cpu cortex-m4**

Specifies the CPU model to emulate. Here, it's set to "cortex-m4".

**machine netduinoplus2**

Defines the virtual hardware model to use. The "netduinoplus2" is a specific type of development board that QEMU can emulate.

**nographic**

Runs QEMU without a graphical interface, using the console instead for input and output. This is typical for embedded systems simulation where no display output is needed.

**kernel target/thumbv7em-none-eabihf/debug/factorial-stack-overflow**

Specifies the path to the binary to be executed on the emulated machine.

**s**

Shorthand for -gdb tcp::1234, which starts a GDB server on TCP port 1234. This allows you to connect a GDB debugger to this QEMU instance for debugging the firmware.

**S**

Stops the CPU at startup and waits for a debugger to connect before beginning execution. This is useful for debugging from the very start of the firmware's execution.

**semihosting-config enable=on**

Enables semihosting operations. Semihosting is a mechanism for ARM Cortex-M processors to communicate I/O operations (like printf or file access) to the host machine (the computer running QEMU). 

- Inside a different terminal window, invoke GDB with:

```
gdb-multiarch target/thumbv7em-none-eabihf/debug/factorial-stack-overflow
```

- Inside GDB, connect to the board:

```console
target extended-remote localhost:1234
```

*Note*: At this point in time, the program should be inside the reset handler. The code you can see at point is of no relevance.

- Set a breakpoint on the line where the `loop {}` statement is located within the `main()` function. This is in essence, the end of the program.

```console
break main.rs:lineNumber
```

- Run the program with the command:

```console
continue
```

*Note*: You should see that the executable hit the infinite loop statement, bellow the call to factorial. This tells us that the factorial call worked without any issues. 

- You can now close the QEMU emulator by pressing the keys `Ctrl+a` to get to the (qemu) prompt then type `quit` and press `enter`. On the gdb side, just type `quit` and press `enter` to leave the debugger.

#### 1.2 Breaking things

We have seen that the application works as expected in the previous step. We will now alter the argument of the `factorial()` calls from 5 to 9.

Once again, a quick finger in the wind estimate tells us that the stack should collide with the data array (20KB[MEMORY] - 2KB[DATA] - >18KB[STACK]).

- Edit the `/src/main.rs` file and change the line `let result = factorial(5)` to `let result = factorial(9)`
- Build the application with:

```
cargo build
```

- Examine the content of memory used by the mutable static DATA array with the command:

```console
arm-none-eabi-objdump -s --section .data target/thumbv7em-none-eabihf/debug/factorial-stack-overflow
```

- Take note of the start and end address of this array content. This will be important when we will want to check for a stack overflow at run-time.

- Start the processor emulator:

```console
qemu-system-arm \
    -cpu cortex-m4 \
    -machine netduinoplus2 \
    -nographic \
    -kernel target/thumbv7em-none-eabihf/debug/factorial-stack-overflow \
    -s \
    -S \
    -semihosting-config enable=on
```

- Invoke GDB with:

```
gdb-multiarch target/thumbv7em-none-eabihf/debug/factorial-stack-overflow
```

- Inside GDB, connect to the board:

```console
target extended-remote localhost:1234
```

- Set a breakpoint on the line where the `loop {}` statement is located within the `factorial()` function. If our program was working properly, this line should never be reached! 

```console
break main.rs:lineNumber
```

- Run the program with the command:

```console
continue
```

*Note*: You see that the executable is stuck in the infinite loop part of the factorial function. Since the value of DATA is never changed post initialisation, that loop statement should never be reached! This happens because the value of the last element of the DATA array has been overwritten by the stack.

- Press `Ctrl+c` to get out of the infinite loop

- Examine the content of memory with the command: 

```console
x/1024x 0x20000000
```

```
...
0x20000650   0xdeadbeef  0xdeadbeef  0xdeadbeef  0xdeadbeef
0x20000660   0xdeadbeef  0xdeadbeef  0xdeadbeef  0xdeadbeef
0x20000670   0xdeadbeef  0xdeadbeef  0x200007fc  0x08000534
0x20000680   0x20000ed8  0x08000538  0x200006b0  0x08000371
0x20000690   0xdeadbeef  0x08000538  0x20000ed8  0x00adbeef
0x200006a0   0x20000ed8  0x08000538  0x20000ed8  0x08000538
0x200006b0   0x200006c0  0x08000315  0x20000ed8  0x08000538
0x200006c0   0x20000ee0  0x08000295  0xdeadbeef  0xdeadbeef
0x200006d0   0x00000001  0xdeadbeef  0xaaaaaaaa  0xaaaaaaaa
0x200006e0   0xaaaaaaaa  0xaaaaaaaa  0xaaaaaaaa  0xaaaaaaaa
0x200006f0   0xaaaaaaaa  0xaaaaaaaa  0xaaaaaaaa  0xaaaaaaaa
... 
```

*Note*: By scrolling up and down the memory content you should see that parts of the DATA array have been overwritten by values from the stack (here, 0xaaaaaaaa and others).

This is bad news. Not only we are corrupting data but worst still, we do not get any errors triggered!


## Part 2: Fixing the stack overflow with flip-link 

### Aims

We will now propose a first solutions using flip-link to remediate the problem.

### Background

flip-link is a linker wrapper that helps manage stack overflows more gracefully in embedded applications. Typically, the linker places the stack at the top of the RAM region, and it grows downwards. If a stack overflow occurs, it can corrupt the the content of the `.bss` and `.data` sections located at the bottom of the RAM region. This would lead to unpredictable behavior. flip-link flips the layout such that the .data and `.bss` section start at the top of the RAM region and the stack is placed directly bellow. With this memory layout, if the stack overflows, it will reach the code region that is generally read-only, thereby causing a fault.


### Action

#### 2.1 Observing memory layout before flip-link

- Navigate the `Part_2` exercise directory
- Build the application with:

```
cargo build
```

#### 2.2 Analyse the memory layout

- List all of the symbols inside the image file:

```console
arm-none-eabi-nm target/thumbv7em-none-eabihf/debug/factorial-stack-overflow > nm.txt
```

- Inside the generated report file `nm.txt`, locate the following symbols and record their address:

```
_stack_start

__ebss
__sbss

__edata
__sdata

__erodata
__srodata

__etext
__stext
```


*Note*: From this log, you can determine that a growing stack can overflow into the `bss` and then `data` sections, silently corrupting those values until it reaches the `rodata` section, eventually causing a memory fault as the processor tries to write inside read-only memory.

#### 2.3 Integrating flip-link

- Add flip-link to your tool chain

```console
cargo install flip-link
```

- Open the `.cargo/config.toml` file

- Change this command line argument:

```rust
rustflags = [
  "-C", "link-arg=-Tlink.x",
]
```

With this one:

```rust
rustflags = [
  "-C", "link-arg=-Tlink.x",
  "-C", "linker=flip-link", # adds stack overflow protection
]
```

- Re-compile and link the application with:

```console
cargo clean
cargo build
```

- Analyse the memory layout in the same way as you did in the previous step of this exercise, Listing the address for all of the previously recorded symbols.

```
__ebss
__sbss

__edata
__sdata

_stack_start

__erodata
__srodata

__etext
__stext
```

- What do you see as a major change in the memory layout? In your opinion, what will happen as soon as the application experiences a stack overflow?

This laboratory demonstrated a pragmatic option for creating a implicit stack boundary by causing an overflow into the flash region of the memory map. Nevertheless, at times, a simple boundary like this one isn't sufficient. For instance when you have multiple tasks running inside an operating system, each of these tasks requires its own stack with its own boundaries.  

In the next part of this laboratory we will explore the use of a memory protection unit and the use of a `Vec`-like type in a `no_std` environment.

## Part 3: Using a hardware Memory Protection Unit

### Aims

Finally, we will look at using a memory protection unit as a way to protect ourselves from a stack overflow.

### Background

There is yet another way to generate a fault on stack overflows. This time, using hardware features of the processor. Some processors have a unit called the MPU. This unit is used to define the attributes of various memory regions. We can define a region bellow the stack as NO ACCESS; This way, if the program tries to make an access bellow the stack's limit, we will get a fault.

The minimum size for a region in a Cortex-M is 32 bytes and the base address of a memory region has to be aligned to the size of the region (powers of two).

Configuring an MPU could be done using HALs however, due to the scarcity of these HALs, this is generally done via either a PAC or register-level access. Both methods use unsafe code. For this exercise, we are going to use register-level access since, the use of Rust's PACs is demonstrated in other exercises.

The steps for configuring an MPU differ from one processor to another. In this example we are using a Cortex-M4 with an MPU. In this context, here are the general configuration steps:

1. Disable the MPU
2. Select a region (out of 8) to configure
3. Set a region base address aligned to the region's size
4. Set the attributes for the selected region

This process is repeated until all desired regions are configured. Once done, we need to:

1. Enable the MPU
2. Provide processor's instruction and data synchronisations

Regions have an intrinsic priority scheme based on their number (index). In other words, when memory regions' definition overlap, the region with the highest index (0..7) overrides the settings of regions with lower indexes.
This is useful to us since we would like to overlay a NO ACCESS region on top of our RAM region to create a stack limit.

Here is the proposed memory layout based on the work we have already done in the previous steps. A new stack limit region is now placed at an arbitrary address: `0x200037F8`. This will allow us to witness that the application is working for a short amount of time before we will get a memory fault. 

```                                                                     
                ▲ 0xFFFFFFFF ┌─────────────────┐                     
                │            │                 │                     
                │            │                 │                     
                │            │                 │                     
       Region 0 │            └─────────────────┘                     
         4 GB   │                                                    
                │           ─────────────────────                    
                │                                                    
             ▲  │            ┌─────────────────┐                     
             │  │            │                 │                     
             │  │            │                 │                     
             │  │            │                 │                     
             │  │ 0x20005000 ├─────────────────┤                     
             │  │            │                 │ .BSS   ▲            
             │  │            ├─────────────────┤        │            
    Region 2 │  │            │    0xDEADBEEF   │ .DATA  │            
      32KB   │  │            ├────────┬────────┤        │            
             │  │            │        │        │ STACK  │            
             │  │            │        │        │        │            
             │  │            │        ▼        │        │            
             │  │            │                 │        │ 20KB (RAM) 
          ▲  │  │            ├─────────────────┤        │     
 Region 3 │  │  │            │    NO ACCESS    │        │            
    32B   │  │  │ 0x200037F8 ├─────────────────┤        │            
             │  │            │                 │        │            
             │  │            │                 │        │            
             │  │            │                 │        │            
             │  │ 0x20000000 └─────────────────┘        │            
                │                                                    
                │           ─────────────────────                    
                │                                                    
             ▲  │            ┌─────────────────┐                     
             │  │            │                 │        ▲            
    Region 1 │  │            │                 │ .TEXT  │            
       1MB   │  │            │                 │        │ 1MB (FLASH)
             │  │ 0x08000000 ├─────────────────┤        │            
                │            │                 │                     
                │            │                 │                     
                │ 0x00000000 └─────────────────┘                     
```

For this exercise, each of the memory regions' configuration will be pushed into an `ArrayVec` variable. This variable will then be sent to a generic MPU configuration function that will assign these settings directly onto the MPU registers using unsafe regisstackster accesses.


### Actions

#### 3.1 Adding arrayvec to the project

- Navigate to the `Part_3` exercise directory

- Inside the `Cargo.toml` add the following line:

```toml
arrayvec = { version = "0.7.4", default-features = false }
```

*Note*: This will allow us to create arrayvec later on in the code.

#### 3.2 Providing the MPU configuration

- Towards the top of the `src/main.rs` file, add the use clause for the `ArrayVec` type inside the `arrayvec` create

- Add the constant definitions for the MPU's attributes:

```rust
const ARM_MPU_REGION_SIZE_32B: u32 = 0x04 << 1;
const ARM_MPU_REGION_SIZE_32KB: u32 = 0x0E << 1;
const ARM_MPU_REGION_SIZE_1MB: u32 = 0x13 << 1;
const ARM_MPU_REGION_SIZE_4GB: u32 = 0x1F << 1;

const ARM_MPU_AP_NONE: u32 = 0x0 << 24;
const ARM_MPU_AP_FULL: u32 = 0x3 << 24;
const ARM_MPU_AP_RO: u32 = 0x6 << 24;

const ARM_MPU_ACCESS_NORMAL: u32 = 0x8 << 16; // Non cached, non shared
const ARM_MPU_EXEC_NEVER: u32 = 0x1 << 28;
```

- Add a struct type used to define a region's configuration called `RegionConfig` with the following fields:

`region_number` of type u32

`base_addr` of type u32

`attributes` of type u32

The configuration procedure for the MPU is very core specific and can be fairly error prone. For this reason we will provide you with the code for this function.

- Add the mpu copnfiguration function

```rust
fn configure_mpu(regions: &ArrayVec<RegionConfig, 8>) {
    unsafe {
        let mpu = &*MPU::PTR;

        // Disable the MPU during configuration
        mpu.ctrl.write(0);

        for region in regions {
            // Select region number
            mpu.rnr.write(region.region_number);
            // Set region base address
            mpu.rbar.write(region.base_addr & 0xFFFFFFE0);
            // Set size, access permissions, and other attributes
            mpu.rasr.write(region.attributes | 1);
        }

        // Enable the MPU 
        mpu.ctrl.write(1);

        // Ensure changes take effect immediately
        dsb();
        isb();
    }
}
```

- Inside the `main()` function, add a mutable variable of type ArrayVec called `regions` containing elements of type RegionConfig and a maximum size of 8

*Note*: An ArrayVec value definition looks like this:

```rust
let mut variable_name = ArrayVec::<elements_type, max_number_of_elements>::new();
```

- Add the configuration values inside the `regions` variable using the `push()` method

*Note(1)*: As an example, here is how to create region 0:

```rust
// Region 0 (never execute code, no-access, normal memory kind, size of 4GB)
regions.push(RegionConfig {
    region_number: 0,
    base_addr: 0x0,
    attributes: (ARM_MPU_EXEC_NEVER
        | ARM_MPU_AP_NONE
        | ARM_MPU_ACCESS_NORMAL
        | ARM_MPU_REGION_SIZE_4GB),
});
```

*Note(2)*:

Region 1 is the FLASH region with:

**region number**:  1

**base address**:   0x08000000

**attributes**:     ARM_MPU_AP_RO, ARM_MPU_ACCESS_NORMAL, ARM_MPU_REGION_SIZE_1MB


Region 2 is the RAM region with:

**region number**:  2

**base address**:   0x20000000

**attributes**:     ARM_MPU_EXEC_NEVER, ARM_MPU_AP_FULL, ARM_MPU_ACCESS_NORMAL, ARM_MPU_REGION_SIZE_32KB


Region 3 is the stack limit region with:

**region number**:  3

**base address**:   0x200037F8

**attributes**:     ARM_MPU_EXEC_NEVER, ARM_MPU_AP_NONE, ARM_MPU_ACCESS_NORMAL, ARM_MPU_REGION_SIZE_32B


- Add a call to the `configure_mpu()` function passing the `regions` variable **by reference (borrow)**

We have now completed the changes required to configure an MPU with a base region (catch all), a FLASH region containing the code/read-only section, a RAM region containing the read/write data, zero initialised data and the stack.
It goes without saying that these MPU definitions have to broadly concur with the content of the linker script found in `memory.x`.

#### 3.3 Building the MPU application

- Launch the build process with:

```
cargo build
```

- Examine the location of the various data, bss, stack, text, read-only regions with:

```console
arm-none-eabi-nm target/thumbv7em-none-eabihf/debug/factorial-stack-overflow
```

*Note*: These values will differ slightly from the values we saw in the previous exercise due to the fact that we now have additional functions and data structures. Nevertheless the locations of these symbols should still agree with the content of the `memory.x` definitions.  

#### 3.4 Running the code

- Start the processor emulator:

```console
qemu-system-arm \
    -cpu cortex-m4 \
    -machine netduinoplus2 \
    -nographic \
    -kernel target/thumbv7em-none-eabihf/debug/factorial-stack-overflow \
    -s \
    -S \
    -semihosting-config enable=on
```

- Invoke GDB with:

```
gdb-multiarch target/thumbv7em-none-eabihf/debug/factorial-stack-overflow
```

- Inside GDB, connect to the board:

```console
target extended-remote localhost:1234
```

- Set a breakpoint on the `factorial()` function and the `HardFault()` function using the following semantics:

```console
break function_name
```

- Run the program with the command: `continue` until you hit a hard fault.

*Note(1)*: When hitting the `HardFault()` breakpoint, this indicaties that the Memory Protection Unit detected an illegal access. At this point there are many things that can be done such as examining the memory content around the address inside found inside the stack pointer (`r13`/`msp`). One could also examine the values held inside the Fault Status Register and the Fault Address Register to have an explicit explanation for this error. However this is beyond the scope to this exercise.

*Note(2)*: There is yet another alternative to stack overflow detections that is in some ways more reliable and elegant. This requires the use of a dedicated Stack-Limit register. These type of registers are not commonly found in Arm micro-controllers; With the exception of Arm v8-M MCUs. In this exercise we used a Cortex-M4 from the Arm v7-M family; As a result the MPU is our only practical solution.



# Bringing a Baremetal System to Life

## Part 1: Creating a vector table

### Aims

We are going to explore the creation of our own run-time, starting with the vector table and the reset handler.

### Background

All processors need a minimum of configuration before they can execute code. Similarly, any high level language needs an initialisation this code can be executed.  This run-time is responsible for initialising the hardware, setting up the stack, and calling the main function.

### Actions

#### 1.1 Static variables' initialisation

Rust uses static variables (mutable or not) to create global variables. Depending on their initialisation, these static variable will be placed by the linker in one of two standard memory region, namely: .data or .bss.

These static variables need to be moved from the flash region into a RAM region before being initialised to a specific value or zeroed out.

- Open the `/src/main.rs` file
- Search for the reset function and examine the code

This looks probably much more complex than it needs to be. In essence, we are doing two things. First we are performing a memory copy operation to move the data from flash to RAM. Second we are zeroing out the .bss section.

*Note*: This is one of many ways of doing this. You may find simpler code in specialised crates.

*Note*: You can see how at the very end of the reset handler we are calling the main function.

#### 1.2 The vector table for the internal exceptions

With Arm Cortex-M we differentiate internal exceptions from external interrupts for practical reasons. We will see how the internal vector table and its exception handlers are implemented. Before you will be asked to create the external interrupts part.

- Search for the EXCEPTIONS static variable

You can see that this variable is composed of an array of `Vector` unions. Each array entry contains a pointer to the exception handler or a null value (for unused interrupts).

As a first entry of this Rust array, you can find the reset function being used. This, in effect, refers to the second entry of a Cortex-M vector table (the first entry is always the main stack  pointer value). The next entry is for the NMI handler and so on.

You should also notice that not all entries are used inside this array, These entries and their number, are specific to individual Cortex-M architectures. For instance, v6M processors have less than this, whilst v8-M processors have more.

Below the table you will see the "dummy" implementation of the various internal exception handlers. The `unsafe extern "C"` declaration ensures that these function follow the Arm ABI rules required for Cortex-M handler functions.

#### 1.3 Providing a table for the external exceptions

We should now have a good grasp of how to implement a vector table and its associated handlers. However, until now we have focused on internal exceptions. We will now finalise this process by providing the code for the external interrupt sources.

The STM32F103C8 micro-controller has 68 external interrupt sources. For instance, according the the STM32F103xx reference manual (RM0008), the USART1 is connected to IRQ[37] of the interrupt controller (NVIC), whilst TIM2 is connected to IRQ[28].

- At the end of the list of the existing exception handler functions, add a new `default_handler()` function. This function will be called when an interrupt is triggered that has no associated handler. Inside this function simply create an infinite loop.

- You will now need to add a new definition for a static variable INTERRUPT of 68 entries used for the external interrupt sources. Each of these entries are set to the `default_handler` value. Furthermore, associate the `link_section` attribute with the name `.vector_table.interrupts`. This last step will enable us to place this new array at a specific memory location via the linker script.

```rust
#[unsafe(link_section = ".vector_table.interrupts")]
#[unsafe(no_mangle)]
static INTERRUPTS: [Vector; 68] = [Vector {
    handler: default_handler,
}; 68];
```

#### 1.4 Fine tuning the linker script

The details for the creation of a linker script will be addressed in a later exercise. For now, we will merely add entries to accommodate the changes made inside the `main.rs`.

- Open the `link.x` file located at the root of the project

- Search for the `.vector_table` output section definition

The first entry defines the location of the main stack pointer of any Cortex-M. In this case the value:

` LONG(ORIGIN(SRAM) + LENGTH(SRAM))`

 The second entry is placing the **internal** exceptions' vector table.

-  Add a new entry to place the **external** interrupts vector table that you defined in an earlier step, right after the internal exceptions' table

- At this point it would be useful to check if the code modifications you have made have not caused any errors. You can do this by running the `cargo build --release` command

## Part 2: Implementing exception handling

### Aims

We want to see if we can generate interrupts and handle them adequately.

### Background

Thanks to the previous section, we have a vector table that can be used to handle interrupts. We can now implement the interrupt handling logic.

### Actions

#### 2.1 Adding the core's crate dependencies

In this first part, we will want to add the Cortex-M crate in order to gain access to the Cortex-M's SysTick timer.

- Add to the list of dependencies inside the `Cargo.toml` file the `cortex-m` crate version `0.7.7`

```toml
cortex-m = "0.7.7"
```

- Inside the `main.rs` file add two use clauses for the `cortex_m` crate selecting both the `asm` module and the `peripheral::syst::SystClkSource` structure

We will need the `asm` module to use some assembly instruction intrinsic in a later part  of this exercise. The `SystClkSource` will be used to select a clock source for the SysTick timer.

#### 2.2 Customising the SysTick timer exception handler

We will now proceeed with the creation of the handler's code.

- Outside of `main()` create a static mutable variable named `TOGGLE` of type `bool` with a default value of `false`

- Navigate to the `sys_tick()` function and simply invert the current value of `TOGGLE`. Remembering to access the TOGGLE value via an unsafe code block. This handler will simply invert the current value of toggle periodically

#### 2.3 Configuring the SysTick timer

We will now need to capture the core's peripherals as usual before we can capture the SysTick timer and configure it.

- Inside `main()`, get access to the core peripherals from the `cortex-m` crate and assign them to the variable `cp`

- Capture the SysTick timer peripheral (`cp.SYST`) and bind it to a mutable variable named `syst`

- Configure the SysTick timer to trigger an interrupt every 1 second with the following code:

```rust
syst.set_clock_source(SystClkSource::Core);
syst.set_reload(72_000_000 - 1); // 72 MHz core clock
syst.clear_current();
syst.enable_interrupt();
syst.enable_counter();
```

## Part 3: Running the application

### Aims

It is now time to test if the custom made SysTick timer exception handler is indeed working as expected.

### Background

To test the behaviour of our custom SysTick timer, we will create a simple functionality inside the `main()` function that waits for an interrupt. Once received, it prints alternating messages via semi-hosting.

### Actions

#### 3.1 Creating the main execution loop

- Inside the existing `main()` function's `loop{}` statement create  a `for` loop that iterates 10 times. For each iteration, wait for an interrupt signal using the `asm::wfi()` intrinsic. Additionally, test the value of `TOGGLE`; Based on its value, print two different messages using semi-hosting. Lastly, once the 10 iterations are done, trigger an execution fault by executing the following statement: `asm::udf()`.

#### 3.2 Executing the code

We will once again use the virtual blue-pill board to validate our code. This application requires some simple configuration prior to running the code.

- Perform a check of your code with `Cargo build` and fix any pending syntax errors
- Execute the script `./run_me.sh` to run the application on the virtual blue-pill board

*Note*: At this point it is possible that the application will not run as expected. This is because the virtual blue-pill board does not have semi-hosting enabled by default. To fix this, we need to enable it inside the configuration options. Additionally, you will need to make sure that the PicSimLab application isn't waiting for a GDB connection. For now, check the bottom left of the application and see if you see the message "Running...".

![picsimlab_running](images/picsimlab_running.png)

If instead you see the message "Waiting for GDB..." you will need to disable this option inside the QEMU configuration window. This is what you are expected to see:

 ![picsimlab_QEMU_options_no_GDB](images/picsimlab_QEMU_options_no_GDB.png)

At this point in time, you should be able to see your alternating messages printed via the `hprintln!()` macro inside the terminal window. Huzzah! Your custom made exception handler is working.

## Part 4: Is this easy mode?

### Aims

We will now look at a better alternative to create a bare-metal project from scratch. We will use a crate template.


### Background

Creating an embedded project from scratch isn't a pragmatic goal. For most embedded projects, you will want to use a preexisting framework or library to simplify the development process.
This can be achieved remarkably easily with the `stm32-template` crate template. This template relies on the run-time crate `cortex-m-rt` to provide the basic exception handling and initialisation.

### Actions

#### 4.1 Automated project creation

We are going to create a project using the `stm32-template` crate template. The documentation for this crate is found at [https://github.com/burrbull/stm32-template/](https://github.com/burrbull/stm32-template/).

- Navigate to the Part_4 directory

- Execute the following command in your terminal:

```sh
cargo generate --git https://github.com/burrbull/stm32-template
```

We now need to answer a few questions prompted by the template:

- Project-name: app
- Microcontroller name: stm32f103c8t6
- RTIC based application: false
- Will the program use defmt: false
- Do you want to load SVD and add it to VSCode: false

This is it! Our project is now ready to be used.

#### 4.2 Re-creating the application

We will start by adding the following dependency to the `Cargo.toml` file:

```toml
cortex-m-semihosting = "0.5"
```

You will now have to re-create the application done in part 3 using the existing `main()` function generated with the project template.

- Remove the following statement from the `src/main.rs` file:

```rust
#![deny(unsafe_code)]
```

This will allow us to use unsafe code in our project.

- Add the following use clauses to the `src/main.rs` file:

```rust
use cortex_m::asm;
use cortex_m::peripheral::syst::SystClkSource;
use cortex_m::Peripherals;
use cortex_m_rt::{exception, ExceptionFrame};
use cortex_m_semihosting::hprintln;
```

- Declare the mutable static variable `TOGGLE` as seen in the earlier part 2.2

- Inside the `main()` function repeat the operations done in part 2.3 required to configure the systick timer:

1. Get access to the core peripherals from the cortex-m crate

2. Capture the systick timer peripheral (`cp.SYST`) and bind it to the mutable variable `syst`

3. Configure the SysTick timer to trigger an interrupt every 1 second

- Re-create the main execution loop done in part 3.1

*Note*: Be sure to have the last statement of the `main()` function set to `loop {}`

### 4.3 Implementing the exception handlers

We are now ready to re-create the exception handlers. According the the documentation found here: [https://docs.rs/cortex-m-rt/0.7.5/cortex_m_rt/](https://docs.rs/cortex-m-rt/0.7.5/cortex_m_rt/) . The `#[exception]` attribute can be used to transform generic Rust functions into exception handlers.

The predefined names used for the exception handlers are:

`DefaultHandler`, `NonMaskableInt`, `HardFault`, `MemoryManagement`, `BusFault` , `UsageFault`, `SecureFault` , `SVCall`, `DebugMonitor` , `PendSV`, `SysTick`

- Create a **new** implementation for the SysTick timer with your original code:

```rust
#[exception]
fn SysTick() {
    /* [TODO 4.3] Add your toggling code here*/
}
```

We will also want to provide an implementation for the Hard fault handler to replace the default one provided by the `cortex-m-rt` crate, as well as the default handler for un-handled interrupts.

- Add a new functions called `HardFault` and `DefaultHandler` as such:

```rust
#[exception]
unsafe fn HardFault(frame: &ExceptionFrame) -> ! {
    hprintln!("HardFault. frame={:?}", frame);
    loop {}
}

#[exception]
unsafe fn DefaultHandler(irqn: i16) {
    hprintln!("unhandled IRQ {}", irqn);
    loop {}
}
```

*Note*: You can observe how both handlers take in a parameter. The hard fault handler has an `&ExceptionFrame` parameter whilst the default handler has an IRQ number. These two handlers are effectively wrapper functions for the real Cortex-M exception handlers that do not accept any input or output arguments. This little trick, provides additional flexibility such as printing the stack frame when a fault occurs. This would help us in our debugging effort.

- Copy **both** the `Part_4/run_me.sh` script and the `Part_4/picsimlab_workspace` directory to the `Part_4/app/` directory
- Compile and execute your code with the command: `./run_me.sh`

If everything went well, you should see the same behaviour as in Part 3 however, the code and procedure required to achieve this is now significantly simpler.

#### 4.4 Implementing external peripherals' interrupts

In the previous step we only focused on implementing handlers for internal exceptions. We now need to look at adding handlers for external peripherals' interrupts. As mentioned before, the TIM2 peripheral uses the IRQ[28] pin on the NVIC. According to the documentation found here: [https://docs.rs/stm32f1xx-hal/latest/stm32f1xx_hal/pac/enum.Interrupt.html](https://docs.rs/stm32f1xx-hal/latest/stm32f1xx_hal/pac/enum.Interrupt.html), we can see that this interrupt is named `TIM2` this is therefore the name we will have to use for the handler's function.

- Inside the `main.rs` file, change the following use clause:

```rust
use stm32f1xx_hal::{pac, prelude::*};
```

Into this:

```rust
use stm32f1xx_hal::pac::{interrupt, Interrupt, NVIC};
```

- Inside your `main()` function, add the following statement to enable the TIM2 interrupt:

```rust
unsafe { NVIC::unmask(Interrupt::TIM2) };
```

*Note*: Unlike the systick timer, the NVIC is typically accessed via static methods provided by the `cortex-m` crate. These methods don't require you to take the NVIC as a mutable instance.

We will now want to cause an external interrupt. The normal procedure would be to program the TIM2 peripheral to generate an interrupt. However, for the sake of simplicity, we will manually trigger the TIM2 interrupt by setting its pending bit inside the NVIC.

- Inside your `main()` function, add the following code to manually trigger the TIM2 interrupt followed by a hard fault:

```rust
NVIC::pend(Interrupt::TIM2);

asm::udf();
```

- Finally, outside your `main()` function, implement a function called `TIM2` preceded by the `#[interrupt]` attribute:

```rust
#[interrupt]
fn TIM2() {
    /* Your message goes here */
}
```

*Note*: Unlike with the previous handlers, this time, we will not place an infinite loop inside. This is because we want to be able to return from the handler and continue execution.

- Compile and execute your code with the command: `./run_me.sh`. This should display the workings of the SysTick timer interrupt, the external timer interrupt (TIM2) and finally a hard fault with the detail of the stack frame at the time of the fault.

The remaining exception handlers can be implemented in very much the same way. It might be worth considering exception priorities with the use of NVIC methods such as: `set_priority` and `get_priority` . But this is beyond the scope of this exercise. This concludes this exercise on bringing a bare-metal system to life.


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


# Concurrency and Executors

## Springfield's power station safety switch

### Aims

In this last exercise we are going to look at the implementation of an explicit state machine. This is a worked example supported by a video recording.

### Background

A lot of bare-metal applications are trivial enough to simply have a main loop of execution. In this loop each operation is done sequentially. Unfortunately this method has one big advantage, namely its simplicity and a lot of short comings:

- Limited Modularity and Re-usability
- Poor Responsiveness and Timing Issues
- Difficult to Manage Asynchronous Events

For these many reasons, state machines are seen as a pragmatic compromise between complexity and scalability not to mention overall control of responsiveness.

In this exercise we have purposely created a scenario where different part of the software need to be evaluated at different rates depending on their nature.

The aim of this program is to create a smart emergency cut-off mechanism. This mechanism is made of two distinct thread of execution. 

1. A cooling (fan) thread that when started, runs for a set duration then come to a stop until manually re-started. When the fan is running, it is possible to cause a premature stop via a safety thread intervention. In this case, the cooling fan will only be able to be restarted if the safety mechanism has been manually reset. 
1. The Safety thread starts in a monitoring state, counting the number of failure events since it was started. When that number reaches 3, the safety thread causes the fan to stop prematurely. At this point, the only way to get back to a normal execution is by resetting the safety logic and separately re-starting the fan.

![fan_sm_and_security_sm.drawio](images/fan_sm_and_security_sm.drawio.png)

As a side point, this program also uses a state machine as a simple way to create de-bouncing logic for the input buttons.

**The `main()` function**

The state machines' interaction via channels is demonstrated here:

![button_sm.drawio](images/button_sm.drawio.png)

### Actions

#### 1. Video recordings

The explanations for the various part of the program can be found inside the three video files:

01_State_machines.mkv

02_The_main_function.mkv

- Based on this understanding of the structure of state machines, examine the state machine used for debouncing the buttons and see if you can make sense of its implementation and behaviour. 

- Based on your understanding of the communication network between the state machines and the `restart_channel`, see if you can make sense of how the other channels are connected between the other buttons and their associated state machines.
- Looking at the `Channel` abstract data type definition can you identify how we are restricting the method used on it depending on we are accessing it from a sender perspective or from a receiver perspective?
- Can you understand why is this a good idea to segregate those access methods? 

#### 2. Programming the hardware and executing

The procedure used to program a physical board is demonstrated in the following video:

03_Board_programming.mkv

# The Async and Await Paradim

## Part 1: The future is now!

### Aims

In this first part we will want to show that the presence of `.await` alone does not guarantee that a task will suspend or that the execution will switch to another task (yielding to the executor). This demonstrates the special case where a future is immediately ready, so each task tends to keep running straight through its loop body without meaningful interleaving.

### Background

In Rust, an `async` `fn` does not run immediately when called; it creates a *future*, which is a value representing work that can be polled toward completion. Writing `.await` on that future tells the compiler to keep polling it until it becomes ready. If the future is not ready yet, the current task yields, and the executor can go run something else. If the future is already ready, `.await` completes immediately and the task continues without suspension. 

In this code the function: `ready_immediately()` is an `async` function whose future is ready right away, so awaiting it does not create real scheduling points. Embassy’s executor is still in charge of polling the tasks, but it has little opportunity to switch between them because the awaited work finishes immediately.

### Actions

#### 1. Examining the existing code

- Find the attribute `#[embassy_executor::task]` for the `thread_one()` function. This attribute tells Embassy that this function can be spawned and run by the `async` executor.

- Inside the `thread_one()` we call the `ready_immediately(i).await`. Examine the code used inside this function. 

As you can observe, the `ready_immediately()` function returns the same value immediately. Because that *future* is ready right away, the `.await` does not cause any meaningful suspension. After the `.await` completes, the task prints a message showing the returned value.

Once all three iterations are finished, the `thread_one()`  task prints done. It then signals `THREAD_ONE_DONE`, which tells the rest of the program that this task has completed.

- Search inside the code, the place where the `THREAD_ONE_DONE` information is used to synchronise the progression of the code.

#### 2. Compile and run

- Run the code and observe the results by using the command:

`cargo run`

You should be able to see the uninterrupted execution of the full loop as expected.

#### 3. Adding our own thread

- You will now add a new thread called `thread_two()` that iterates 3 times in the very same way as for `thread_one()` but this time, you will use the values 100, 101, 102 instead of 1, 2, 3.

- Since we want this `thead_two()` function to run as a thread it will need to be spawned inside the `main()` function. Modify the code of `main()` to read:

```rust
spawner.spawn(thread_one()).unwrap();
spawner.spawn(thread_two()).unwrap();
THREAD_ONE_DONE.wait().await;
THREAD_TWO_DONE.wait().await;
```

#### 4. Compile and run the updated code

- Run the code and observe the results by using the command:

`cargo run`

This new code should now run both threads sequentially and uninterrupted. This is because in both scenarios, when we call `.await` on the function `ready_immediately(i).await`, we do not yield as, the expected *future* is right now!


## Part 2: Yielding in turn

### Aims

Next, we are going to create a much more relevant implementation of multi-threading. We want to be able to run two threads independently from one another with endemic update rates. Once done, we should be able to observe asynchronous activities between the two thread as well as a yielding operation, thereby allowing the executor to move from one thread of execution to another. 

### Background

In part 1. We used *futures* along with the `await` function. However, that response (in the future) occurred immediately. This, in turn meant that the executor did not need to switch to a different task. In effect, no yielding occurred in that earlier scenario. By awaiting on a function that can consume time, we create an opportunity to witness a yielding process.

### Actions

#### 1. Creating a producer thread

Here is the code for a producer thread:

```rust
use embassy_sync::channel::Channel;
static CHANNEL: Channel<CriticalSectionRawMutex, u8, 4> = Channel::new();

#[embassy_executor::task]
async fn producer_thread() {
    let sender = CHANNEL.sender();

    for i in 0..=9 {
        let _ = hprintln!("producer: ready to send {}", i);
        sender.send(i).await;
        let _ = hprintln!("producer: queued {}", i);

        if i != 9 {
            Timer::after_millis(50).await;
        }
    }

    let _ = hprintln!("producer: done");
}
```

This code defines a new `async` function (our producer thread). This thread creates a local variable `sender` that is a specialised version of the `Channel` type. This sender variable is only able to use the interface functions' of the `Channel` type that are used, for sending values.

When the `send()` method is called on the `sender` variable, we do a *blocking* write call onto the `CHANNEL`, attempting to push a new value inside the `CHANNEL` with a constrained amount of entries. 

As soon the write succeeds, we wait for an additional 50 ms before sending the next value to the `CHANNEL`. Each time we use `.await` in this code, we have an opportunity to yield back the control to the executer and move the execution to another pending thread.

- Add this code to the existing `main.rs` file.

#### 2. Creating a consumer thread

Based on the existing `producer_thread()` function, create your own `consumer_thread()` function. This time however, you will need to create a `reciever` variable with the following statement:

```rust
let receiver = CHANNEL.receiver();
```

To retrieve a value from the connected channel, you will need the following expression: `receiver.receive().await`.

Create a loop that will execute every 180 ms until the last value (`9`) sent by the `sender_thread()` function. Once done, raise the `CHANNEL_DEMO_DONE` signal.  

#### 3. Spawning the producer and consumer threads

Just like with the part 1 of this exercise, you will need to spawn the two threads: `producer_thread()` and `consumer_thread()`.

- Add a couple of spawning statements to the `main()` function and finally, add a synchronisation statement such as:  `CHANNEL_DEMO_DONE.wait().await;` before printing a message indicating the end of the code's execution.

#### 4. Compile and run the updated code

- Run the code and observe the results by using the command:

`cargo run`

You should now be able to see interleaved executions of both threads due to their varying update rates. Additionally you can see how the consumer thread is able to create back pressure onto the producer thread through the depth configuration value (`4`) used by the `CHANNEL` static.

> Note: It seems impossible to be able to use a global variable between two threads of execution in Rust. More so, if this channel is defined as a non mutable static. This is achived here via a couple of mechanisms; namely: interior mutability and a mutex used within a critical section. This complex type definition allows us to modify a non mutable static value (interior mutability) and do so in a mutually exclusive way, whilst interrupts are temporarily disabled. Combined together this guaranty a race conditions free access to a shared variable.

 





