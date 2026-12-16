# Speaker notes

The same notes appear in the presentation when you press **N**. Talk time: about 12–15 minutes, plus the live demo and the Kahoot quiz.

## 1. Title

- **Say:** “Good morning. We are Heba, Sadeel and Aya. Today we’ll explain RabbitMQ, a tool that helps services in a distributed system communicate by sending messages.”
- **Emphasise:** The plan: first the problem, then how RabbitMQ solves it, then a real live demo, and a Kahoot quiz at the end.
- **Diagram:** Point at the animation: one service sends messages, RabbitMQ in the middle delivers them to several services.
- **Transition:** “Let’s start with a system you all know: course registration.”

## 2. The problem

- **Say:** “Imagine four independent services: Registration, Notification, Logging and Analytics. When a student registers, Registration calls each of the others directly and waits for their answers.”
- **Emphasise:** Direct calls create dependency: Registration is only as reliable and as fast as the weakest service it calls.
- **Diagram:** Click “What if Notification is down?”: the registration fails even though saving the seat worked. Then click “Registration rush”: every service gets 100 calls at once. Ask the quick-check question and reveal the answer.
- **Transition:** “So we need a middleman that takes messages and delivers them when services are ready. That middleman is RabbitMQ.”

## 3. Meet RabbitMQ

- **Say:** “RabbitMQ is a message broker: a program in the middle. One application gives it a message, RabbitMQ keeps it and delivers it to the applications that need it.”
- **Emphasise:** The post office analogy: the sender drops a letter and leaves; the post office delivers it even if the recipient isn’t home yet. Sender and recipient never talk directly.
- **Diagram:** Switch between “Direct communication” and “Through RabbitMQ”. Point out that Registration now has only one connection: to RabbitMQ.
- **Transition:** “Let’s open the post office and look at the parts inside RabbitMQ.”

## 4. RabbitMQ architecture

- **Say:** Go left to right: “The Producer, our Registration Service, sends a Message. The Exchange is the routing center. A Binding is a rule that connects the exchange to a queue. The Queue is a waiting area. The Consumer, our Notification Service, takes messages from the queue.”
- **Emphasise:** The exchange does not store messages; the queue does. The binding is how the exchange knows where to send a message.
- **Diagram:** Click each card in order; the matching part of the diagram lights up.
- **Transition:** “Now let’s follow one real message through these parts, step by step.”

## 5. Follow the message

- **Say:** Press “Next step” six times and narrate each step: the student registers; the Registration Service creates the message; it publishes it to the exchange; the exchange checks its bindings; the message is placed in the queue; the Notification Service receives it and sends the email.
- **Emphasise:** The producer publishes to an exchange, not directly to a queue. The routing key “registration” matches the binding, so the message goes to the notifications queue.
- **Diagram:** Follow the amber envelope with your hand. Show the message card on the right: Student Heba, course Distributed Systems, action Registration Completed.
- **Transition:** “In step 4 the exchange decided where to send the message. How it decides depends on the exchange type.”

## 6. Types of exchanges

- **Say:** Click the four cards in order. Direct: exact match, so the key “notification” goes only to the notification queue. Fanout: everyone gets a copy. Topic: pattern matching, where * means exactly one word and # means zero or more words. Headers: match on header values with ALL or ANY.
- **Emphasise:** Same registration example every time; only the routing rule changes.
- **Diagram:** On each tab click the message buttons; the green lines show which queues receive a copy. On Topic, try all three keys against student.*. On Headers, switch between ALL and ANY.
- **Transition:** “Now that we know how RabbitMQ routes messages, let’s connect it to our course concepts, starting with asynchronous communication.”

## 7. Asynchronous communication

- **Say:** “Synchronous is like a phone call: you wait until the other side answers. Asynchronous is like leaving a message: you continue your day. Here the same student registers for two courses on two versions of the portal.” Press “Register on both laptops”.
- **Emphasise:** Left: every click freezes the page for 3.2 s (save seat 0.4 + wait for the email 2.5 + answer 0.2 + load 0.1), twice; read the student’s comments aloud. Right: each course takes 0.6 s (0.4 + 0.1 + 0.1); the student is done with both while the left one is still on the first; the emails still arrive, because the Notification Service works in the background. Result with 2.5 s: async 2.2 s vs sync 7.4 s (3.4× faster). Then switch “Email service takes” to 10 s and run again: sync becomes 22.4 s, async stays 2.2 s (10× faster).
- **Diagram:** Point at the student’s comments under each laptop, the “spent staring at a spinner” numbers, and the “× faster” result at the top.
- **Transition:** “Because Registration no longer waits for Notification, the two services also don’t need to know much about each other. That is loose coupling.”

## 8. Loose coupling

- **Say:** “Loose coupling means services depend on each other as little as possible.” Press “Add a Statistics Service”.
- **Emphasise:** Left: the Registration code must change to call the new service, and it must be redeployed. Right: Statistics just connects its own queue to RabbitMQ; Registration doesn’t even know it exists.
- **Diagram:** Point at the red “code change” badge versus the green “no change” badge.
- **Transition:** “RabbitMQ can also hold messages when a service is busy or offline, and share work between several copies of a service.”

## 9. Buffering & scalability

- **Say:** Left: “Turn the consumer off, send 5 messages: they wait in the queue. Turn it on: it processes them.” Right: “Send 9 messages with one consumer, then reset, add two more consumers and send again.”
- **Emphasise:** Buffering: the queue keeps messages while the consumer is unavailable (with a durable queue and persistent messages they even survive a broker restart). Scalability: competing consumers on one queue share the work, so processing capacity grows.
- **Diagram:** Point at the waiting counter going up and then back to zero, and at the per-consumer counters on the right.
- **Transition:** “But what if a consumer crashes in the middle of processing a message? That’s where acknowledgments come in.”

## 10. Reliability & acknowledgments

- **Say:** Run Scenario 1: “Consumer A processes the message and sends an ACK; RabbitMQ removes it.” Run Scenario 2: “Consumer A crashes before the ACK. RabbitMQ never got the confirmation, so the message goes back to the queue and Consumer B processes it.”
- **Emphasise:** Unacknowledged messages can be redelivered, so nothing is lost; but the work might happen twice. Applications must handle duplicates. RabbitMQ does not promise exactly-once processing.
- **Diagram:** Point at the message returning to the queue with the “R” (redelivered) colour in Scenario 2.
- **Transition:** “Let’s see where all this is used in the real world, and summarise.”

## 11. Real-world uses & summary

- **Say:** Name the five examples quickly. Then read the summary sentence in the green box and the four takeaways. Ask the quick-check question and let the audience answer before you reveal it.
- **Emphasise:** The main idea: services leave messages for each other instead of calling and waiting.
- **Diagram:** No diagram; keep it short (under a minute).
- **Transition:** “That’s enough theory. Let’s show you RabbitMQ working for real.”

## 12. Live demonstration

- **Say:** “Everything so far was explained with diagrams. Now we run the real thing: a Python Registration Service sends messages through a real RabbitMQ server to a Python Notification Service.”
- **Emphasise:** The diagrams before were illustrations; this demo is real software. Name the 7 stages so the audience knows what to watch for, especially stages 5 to 7 (buffering).
- **Diagram:** Point at producer.py → RabbitMQ → consumer.py.
- **Transition:** Switch to the terminal and the browser with the RabbitMQ Management UI (see README, “Live demo”).

## 13. References

- **Say:** Only shown if asked: all explanations follow the official RabbitMQ documentation.
- **Emphasise:** —
- **Diagram:** —
- **Transition:** —
