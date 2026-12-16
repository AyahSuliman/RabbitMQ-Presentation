"""CONSUMER - Notification Service.

Receives registration messages from RabbitMQ and prints a (simulated) notification.

    python consumer.py                 # stop it with Ctrl+C
"""
import json
import sys
import time

import pika

EXCHANGE = "university"
QUEUE = "notifications"
ROUTING_KEY = "registration"


def handle_message(channel, method, properties, body):
    message = json.loads(body)
    print(f"[Notification Service] Received: {message['student']} registered for {message['course']}")
    time.sleep(1)                                               # pretend to send an email
    print(f"[Notification Service] Email sent to {message['student']}: \"{message['status']}\"")
    channel.basic_ack(delivery_tag=method.delivery_tag)        # ACK: done, RabbitMQ may delete it


def main():
    # 1. Connect to RabbitMQ
    try:
        connection = pika.BlockingConnection(pika.ConnectionParameters(
            host="localhost", credentials=pika.PlainCredentials("student", "student")))
    except pika.exceptions.AMQPConnectionError:
        sys.exit("Cannot connect to RabbitMQ. Start it first:  docker compose up -d")
    channel = connection.channel()

    # 2. Same exchange, queue and binding as the producer (safe to repeat)
    channel.exchange_declare(exchange=EXCHANGE, exchange_type="direct", durable=True)
    channel.queue_declare(queue=QUEUE, durable=True)
    channel.queue_bind(queue=QUEUE, exchange=EXCHANGE, routing_key=ROUTING_KEY)

    # 3. Take one message at a time, and ACK manually after the work is done
    channel.basic_qos(prefetch_count=1)
    channel.basic_consume(queue=QUEUE, on_message_callback=handle_message, auto_ack=False)

    print("[Notification Service] Waiting for registrations. Press Ctrl+C to stop.")
    try:
        channel.start_consuming()
    except KeyboardInterrupt:
        print("[Notification Service] Stopped.")
        connection.close()


if __name__ == "__main__":
    main()
