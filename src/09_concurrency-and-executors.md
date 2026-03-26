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