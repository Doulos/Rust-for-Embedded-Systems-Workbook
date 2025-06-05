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

