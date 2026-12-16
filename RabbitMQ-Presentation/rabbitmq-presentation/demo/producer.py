"""PRODUCER - Registration Service.

Publishes course-registration messages to RabbitMQ.

    python producer.py                 # sends 1 message (Heba, Distributed Systems)
    python producer.py 3               # sends 3 messages with different students
"""
import json
import sys

import pika

EXCHANGE = "university"               # where the producer publishes (an exchange, not a queue)
QUEUE = "notifications"               # the Notification Service reads from this queue
ROUTING_KEY = "registration"          # the binding connects this key to the queue

STUDENTS = ["Heba", "Sadeel", "Aya", "Omar", "Lina"]


def main():
    count = int(sys.argv[1]) if len(sys.argv) > 1 else 1

    # 1. Connect to RabbitMQ (running in Docker on this computer)
    try:
        connection = pika.BlockingConnection(pika.ConnectionParameters(
            host="localhost", credentials=pika.PlainCredentials("student", "student")))
    except pika.exceptions.AMQPConnectionError:
        sys.exit("Cannot connect to RabbitMQ. Start it first:  docker compose up -d")
    channel = connection.channel()

    # 2. Create the exchange, the queue and the binding (safe to repeat)
    channel.exchange_declare(exchange=EXCHANGE, exchange_type="direct", durable=True)
    channel.queue_declare(queue=QUEUE, durable=True)            # durable: survives a restart
    channel.queue_bind(queue=QUEUE, exchange=EXCHANGE, routing_key=ROUTING_KEY)

    # 3. Publish the registration messages
    for i in range(count):
        message = {
            "student": STUDENTS[i % len(STUDENTS)],
            "course": "Distributed Systems",
            "status": "Registration Completed",
        }
        channel.basic_publish(
            exchange=EXCHANGE,
            routing_key=ROUTING_KEY,
            body=json.dumps(message),
            properties=pika.BasicProperties(delivery_mode=2),   # 2 = persistent (saved to disk)
        )
        print(f"[Registration Service] Sent: {message['student']} -> {message['course']} ({message['status']})")

    connection.close()


if __name__ == "__main__":
    main()
