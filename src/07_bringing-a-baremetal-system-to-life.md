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

We will now look at a better alternative to create a bare-metal project from scratch. We will use the `cortex-m-quickstart` crate template.


### Background

Creating an embedded project from scratch isn't a pragmatic goal. For most embedded projects, you will want to use a preexisting framework or library to simplify the development process.
This can be achieved remarkably easily with the `cortex-m-quickstart` crate template. This template relies on the run-time crate `cortex-m-rt` to provide the basic exception handling and initialisation.

### Actions

#### 4.1 Automated project creation

We are going to create a project using the `cortex-m-quickstart` crate template. The documentation for this crate is found at [https://docs.rust-embedded.org/cortex-m-quickstart/cortex_m_quickstart/](https://docs.rs/cortex-m-quickstart/latest/cortex_m_quickstart/).

- Navigate to the Part_4 directory

- Execute the following command in your terminal:

```sh
cargo generate --git https://github.com/rust-embedded/cortex-m-quickstart
```

- When asked for the project's name enter: `app`

We now need to do some fine tuning to the project such that all of the required configuration files align with our targeted micro-controller. 

- Change the details of the `Cargo.toml` file to match your project's details (name, version, authors).

- Change the `memory.x` file content to the memory layout of the `STM32f103C8T6` MCU:

```
MEMORY
{
    FLASH (rx)      : ORIGIN = 0x08000000, LENGTH = 64K
    RAM (rwx)       : ORIGIN = 0x20000000, LENGTH = 20K
}
```

- Set a default build target inside the the `.cargo/config.toml`. In this case, we will use the `thumbv7m-none-eabi` target since the `STM32f103C8T6` MCU has a Cortex-M3 core:

```toml
[build]
target = "thumbv7m-none-eabi"
```

- Add the supporting HAL for your project. This can be done manually inside the `Cargo.toml` file dependencies section:

```
[dependencies.stm32f1xx-hal]
version = "0.10.0"
features = ["rt", "stm32f103", "medium"]
```

#### 4.2 Re-creating the application

You will now have to re-create the application done in part 3 using the existing `main()` function generated with the project template.

- Add the following use clauses to the `main.rs` file:

```rust
use cortex_m::peripheral::syst::SystClkSource;
use cortex_m::Peripherals;
use cortex_m_rt::{exception, ExceptionFrame};
use cortex_m_semihosting::hprintln;
use stm32f1xx_hal as _;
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
use stm32f1xx_hal as _;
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

- Inside your `main()` function and before the call to `asm::udf()`, add the following code to manually trigger the TIM2 interrupt:

```rust
NVIC::pend(Interrupt::TIM2);
```

- Finally, outside your `main()` function, implement a function called `TIM2` preceded by the `#[interrupt]` attribute:

```rust
#[interrupt]
fn TIM2() {
    /* your message goes  */
}
```

*Note*: Unlike with the previous handlers, this time, we will not place an infinite loop inside. This is because we want to be able to return from the handler and continue execution.

- Compile and execute your code with the command: `./run_me.sh`. This should display the workings of the SysTick timer interrupt, the external timer interrupt (TIM2) and finally a hard fault with the detail of the stack frame at the time of the fault.

The remaining exception handlers can be implemented in very much the same way. It might be worth considering exception priorities with the use of NVIC methods such as: `set_priority` and `get_priority` . But this is beyond the scope of this exercise. This concludes this exercise on bringing a bare-metal system to life.
