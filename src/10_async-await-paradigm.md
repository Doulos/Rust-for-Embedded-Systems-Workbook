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

> Note: It seems impossible to be able to use a global variable between two threads of execution in Rust. More so, if this channel is defined as a non mutable static. This is achieved here via a couple of mechanisms; namely: interior mutability and a mutex used within a critical section. This complex type definition allows us to modify a non mutable static value (interior mutability) and do so in a mutually exclusive way, whilst interrupts are temporarily disabled. Combined together this guarantee a race condition free access to a shared variable.

-  Exit the QEMU console with `Ctrl+a` `Ctrl+c`.
