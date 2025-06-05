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

The `Part_1/rust_project` directory is where we will edit our files. This project was created for you with the crate template: `cortex-m-quickstart` using the following command:

```sh
cargo generate --git https://github.com/rust-embedded/cortex-m-quickstart
```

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

The `rust_project` directory is where we will edit our Rust files. This project was created for you, with the crate template: `cortex-m-quickstart` using the following command:

```sh
cargo generate --git https://github.com/rust-embedded/cortex-m-quickstart
```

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

On the Rust side the project was created with the crate template: `cortex-m-quickstart` using the following command:

```sh
cargo generate --git https://github.com/rust-embedded/cortex-m-quickstart
```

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



