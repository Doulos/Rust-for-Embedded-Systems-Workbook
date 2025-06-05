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
cortex-m-rt  =  { version = "0.6.13", features = ["device"]}
```

**Note**: The features field of the `cortex-m-rt` is set to "device". Looking at the documentation found here: https://docs.rs/cortex-m-rt/0.7.3/cortex_m_rt/ we see that the device feature is used to leave the vector table unpopulated so that we can allow the MCU crate to provide those values. This is done providing the "rt" feature of the MCU is enabled.

- Next we will add a Hardware Abstraction Layer supporting the targeted MCU; In this case the nrf51

```
nrf51-hal = {version = "0.18.0", features = ["rt"]}
```

**Note**: The feature field of the `nrf51-hal` crate is set to "rt". This done to insure that the necessary runtime setup code related to this MCU is included. This is in effect complementing the effect of the "device" feature defined for the cortex-m-rt crate.

- As a last dependency you will a crated used to provide semi-hosting capabilities for printing user messages onto a console window.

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
runner = 'qemu-system-arm -cpu cortex-m0 -machine microbit -nographic -kernel target/thumbv6m-none-eabi/debug/project_management -semihosting-config enable=on,target=native'
```

- You can now test this new functionality with:

```console
cargo clean
cargo run --features systick
```

This should now conveniently compile and execute out program in a single command. The same method could be used to compile and flash the program onto the target board using the relevant flashing utility.

