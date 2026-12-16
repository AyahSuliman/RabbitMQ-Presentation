# Kahoot quiz: RabbitMQ

10 multiple-choice questions. Each question is under 120 characters and each answer is under 75, so they fit Kahoot's limits.
**✓ marks the correct answer.** A time of 20 seconds per question works well.

---

### 1. Which component SENDS messages?
- ✓ Producer
- Consumer
- Queue
- Binding

**Why:** the producer (our Registration Service) creates and publishes messages; the consumer receives them.

### 2. Where does a producer publish a message in RabbitMQ?
- Directly to the consumer
- Directly to the queue
- ✓ To an exchange
- To the Management UI

**Why:** in RabbitMQ's model (AMQP 0-9-1), producers publish to an exchange, which routes the message to queues using bindings.

### 3. What is the job of a queue?
- Decide where messages go
- ✓ Store messages until a consumer takes them
- Send emails to students
- Connect two exchanges

**Why:** the queue is the waiting area. Routing is the exchange's job.

### 4. All of Notification, Logging and Analytics need every registration. Which exchange type fits best?
- Direct
- ✓ Fanout
- Topic
- Headers

**Why:** a fanout exchange sends a copy of each message to every queue bound to it.

### 5. A topic binding uses `student.*`. Which routing key matches it?
- teacher.registration
- student
- ✓ student.registration
- student.course.registration

**Why:** `*` matches exactly one word, so only `student.<one word>` matches.

### 6. With asynchronous communication through RabbitMQ, the Registration Service…
- Waits until the email is sent
- ✓ Continues without waiting for the consumer
- Calls the Notification Service directly
- Stops if Notification is down

**Why:** the producer hands the message to RabbitMQ and carries on; the consumer processes it later.

### 7. A new Statistics Service is added. What must change in the Registration Service?
- Its code, to call Statistics
- Its database
- ✓ Nothing, Statistics gets its own queue
- It must be restarted twice

**Why:** loose coupling: the producer only knows the exchange, so new consumers can be added without changing it.

### 8. In our live demo, the consumer was stopped and 3 messages were sent. Where were they?
- They were lost
- ✓ Waiting in the queue
- Returned to the producer
- Stored in the Management UI

**Why:** message buffering. The durable queue kept them until the consumer restarted and processed them.

### 9. A consumer crashes BEFORE sending an ACK. What happens to the message?
- It is deleted
- ✓ It can be delivered again
- It goes back to the producer
- RabbitMQ crashes too

**Why:** an unacknowledged message is not removed; RabbitMQ makes it available for redelivery to a consumer.

### 10. Why should consumers be ready to handle duplicate messages?
- RabbitMQ always sends two copies
- Queues duplicate messages for speed
- ✓ A redelivered message may be processed twice
- Producers must send every message twice

**Why:** if a consumer finishes the work but fails before the ACK, the message is redelivered. RabbitMQ does not guarantee exactly-once processing.
