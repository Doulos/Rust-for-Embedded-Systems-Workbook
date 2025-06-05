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
cargo generate --git https://github.com/rust-embedded/cortex-m-quickstart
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

