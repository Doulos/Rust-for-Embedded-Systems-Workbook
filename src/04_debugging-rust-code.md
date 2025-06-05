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

