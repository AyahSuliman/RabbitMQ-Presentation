# RabbitMQ: Simplifying Communication in Distributed Systems

Interactive presentation for the **Distributed Systems** course by
**Heba Madi (1231286)**, **Sadeel Assi (1221471)** and **Aya Suliman (1231411)**.

The project has three parts:

1. **The presentation** (web page): 12 slides that explain the concepts, plus a references slide. The diagrams and animations are illustrations, not a real RabbitMQ.
2. **The live demo** (`demo/`): a real RabbitMQ server in Docker and two small Python programs.
3. **The Kahoot quiz** (`KAHOOT.md`): 10 questions to type into Kahoot.

## Project structure

```
rabbitmq-presentation/
├── index.html            ← the presentation (open this)
├── css/style.css         ← colours, layout, slide styles
├── js/presentation.js    ← navigation and all interactive diagrams
├── assets/
│   ├── rabbitmq-logo.svg       ← official RabbitMQ icon (from rabbitmq.com)
│   └── rabbitmq-wordmark.svg   ← official RabbitMQ logo with name
├── demo/
│   ├── docker-compose.yml      ← starts RabbitMQ + Management UI
│   ├── producer.py             ← Registration Service (sends messages)
│   ├── consumer.py             ← Notification Service (receives messages)
│   └── requirements.txt        ← Python library: pika
├── SPEAKER_NOTES.md      ← the notes for every slide, as a document
├── KAHOOT.md             ← quiz questions and answers
└── README.md
```

---

## 1. Run the presentation

Double-click **`index.html`**. It opens in Chrome, Edge or Firefox. You don't need to install anything or be online: without internet, the page uses the computer's own fonts instead of the web fonts.

| Control | Action |
|---|---|
| `→` / `←` (also PageDown / PageUp, so presentation clickers work) | next / previous slide |
| **Next / Previous** buttons, dots at the bottom | move between slides |
| `T` or ☰ | slide list |
| `N` or **Speaker notes** | show or hide the notes (hidden by default, so the audience doesn’t see them) |
| `F` | fullscreen |
| `Home` / `End` | first / last slide |

Every slide has its own address, for example `index.html#5` opens slide 5.

**Presenting with notes:** put the browser on the projector, open the speaker notes (`N`), and keep the notes panel visible only on your laptop screen. If you mirror your screen, the audience sees the notes too, so set the projector as a second screen (Windows key + P → *Extend*).

### Interactive elements (all buttons work)

| Slide | What you can click |
|---|---|
| 2 · The problem | “What if Notification is down?”, “Registration rush”, Quick check → Reveal |
| 3 · Meet RabbitMQ | Switch between “Direct communication” and “Through RabbitMQ” |
| 4 · Architecture | Click a card or diagram part to highlight it |
| 5 · Follow the message | Back / Next step / Play / Reset |
| 6 · Exchange types | Pick Direct / Fanout / Topic / Headers, pick a message, ALL/ANY for headers |
| 7 · Asynchronous | Two laptops: “Register on both laptops”, “Play this one”, Reset, and “Email service takes” 2.5 s / 5 s / 10 s |
| 8 · Loose coupling | “Add a Statistics Service” / Reset |
| 9 · Buffering & scalability | Send 5 messages, turn the consumer off/on; Send 9 messages, add/remove consumers |
| 10 · Acknowledgments | Scenario 1 (success) / Scenario 2 (crash) / Reset |

---

## 2. The live demo (real RabbitMQ)

```
producer.py  ──publish──►  exchange "university"  ──binding "registration"──►  queue "notifications"  ──►  consumer.py
(Registration Service)              (direct)                                     (durable)            (Notification Service)
```

- **Durable queue**: the queue survives a RabbitMQ restart.
- **Persistent messages** (`delivery_mode=2`): the messages are saved to disk.
- **Manual ACK** (`basic_ack` after the work): a message is removed only after it has been processed.

### What you need

- **Docker Desktop**, started.
- **Python 3.9** or newer.

### One-time setup (do this before the presentation)

Run these from the `demo` folder:

```powershell
cd demo
```

```powershell
docker compose up -d
```

```powershell
pip install -r requirements.txt
```

Wait about 15 seconds for RabbitMQ to start. Then open <http://localhost:15672> and log in with user **student** and password **student**.

### The 7 stages, with the commands

Open **two terminals** in the `demo` folder: terminal A for the producer and terminal B for the consumer.

| Stage | Where | Command / action | What the audience sees |
|---|---|---|---|
| 1. Start RabbitMQ | Terminal A | `docker compose up -d` (then `docker compose ps`) | The `university-rabbitmq` container is running |
| 2. Management UI | Browser + Terminal A | Run `python producer.py 0` (creates the exchange, queue and binding without sending anything), then show <http://localhost:15672>: **Overview**, **Exchanges → university → Bindings**, **Queues → notifications** | The broker is running; exchange `university` is bound to queue `notifications` with key `registration` |
| 3. Send a message | Terminal A | `python producer.py` | `Sent: Heba -> Distributed Systems`. In the UI, the queue shows **Ready: 1** |
| 4. Consumer receives | Terminal B | `python consumer.py` | `Received: Heba registered…` then `Email sent to Heba`. The queue goes back to 0 |
| 5. Stop the consumer | Terminal B | Press **Ctrl+C** | `Stopped.` In the UI, consumers drop to 0 |
| 6. Messages wait | Terminal A | `python producer.py 3` | The UI shows **Ready: 3**. The messages wait in the queue (buffering) |
| 7. Restart the consumer | Terminal B | `python consumer.py` | All 3 waiting messages are processed, and Ready goes back to 0 |

The Management UI refreshes every few seconds, so wait a moment for the numbers to change.

**After the demo:**

```powershell
docker compose down
```

To also delete the queue and any stored messages:

```powershell
docker compose down -v
```

### Troubleshooting

| Problem | Fix |
|---|---|
| `Cannot connect to RabbitMQ` | Start Docker Desktop, run `docker compose up -d`, and wait about 15 s. |
| `docker` is not recognized | Install Docker Desktop, then open a new terminal. |
| `No module named 'pika'` | Run `pip install -r requirements.txt` (or `python -m pip install pika`). |
| Can't log in to localhost:15672 | Use **student / student**. If you changed the password, run `docker compose down -v` and start again (users are only created the first time). |
| `port is already allocated` (5672/15672) | Another RabbitMQ is already running. Stop it, or run `docker compose down` and then `docker compose up -d`. |
| Old messages appear at stage 4 | Messages from your rehearsal are still in the durable queue. Run `python consumer.py` once to empty it, then press Ctrl+C. |
| The Ready count in the UI doesn't change | It updates every few seconds; wait, or refresh the page. |
| Nothing happens in the consumer | Check it is connected: in the UI, **Queues → notifications** should show *Consumers: 1*. |

**If the demo fails during the talk:** go back to slide 9 (*Buffering & scalability*) and show the same behaviour with the diagram. Say clearly that it is an illustration.

---

## 3. Kahoot

The questions are in [`KAHOOT.md`](KAHOOT.md): 10 multiple-choice questions with the correct answer and a short explanation. The answers are short enough to fit Kahoot's character limits.

## 4. References

- RabbitMQ documentation: <https://www.rabbitmq.com/docs>
- AMQP 0-9-1 model explained: <https://www.rabbitmq.com/tutorials/amqp-concepts>
- Exchanges: <https://www.rabbitmq.com/docs/exchanges>
- Consumer acknowledgements and publisher confirms: <https://www.rabbitmq.com/docs/confirms>
- Tutorial 2, work queues (Python): <https://www.rabbitmq.com/tutorials/tutorial-two-python>
- Queues: <https://www.rabbitmq.com/docs/queues>
- Pika documentation: <https://pika.readthedocs.io/>
- Official Docker image: <https://hub.docker.com/_/rabbitmq>

The RabbitMQ name and logo are trademarks of their owner. The logo files in `assets/` come unchanged from rabbitmq.com.
