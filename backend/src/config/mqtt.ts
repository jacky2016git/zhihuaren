import * as mqtt from 'mqtt';
import * as dotenv from 'dotenv';

dotenv.config();

const MQTT_BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883';
const MQTT_USERNAME = process.env.MQTT_USERNAME || 'mqtt_user';
const MQTT_PASSWORD = process.env.MQTT_PASSWORD || 'mqtt_password';

export interface MqttMessage {
  topic: string;
  payload: any;
  timestamp: string;
  messageId: string;
}

class MqttService {
  private client: mqtt.MqttClient | null = null;
  private messageHandlers: Map<string, ((message: MqttMessage) => void)[]> = new Map();

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const options: mqtt.IClientOptions = {
        username: MQTT_USERNAME,
        password: MQTT_PASSWORD,
        clientId: `zhihuaren_backend_${Math.random().toString(16).slice(2, 10)}`,
        keepalive: 60,
        reconnectPeriod: 5000,
        connectTimeout: 30000,
      };

      this.client = mqtt.connect(MQTT_BROKER_URL, options);

      this.client.on('connect', () => {
        console.log('MQTT connected to broker');
        this.subscribeToTopics();
        resolve();
      });

      this.client.on('error', (error) => {
        console.error('MQTT connection error:', error);
        reject(error);
      });

      this.client.on('message', (topic, message) => {
        this.handleMessage(topic, message.toString());
      });

      this.client.on('offline', () => {
        console.warn('MQTT client is offline');
      });

      this.client.on('reconnect', () => {
        console.log('MQTT reconnecting...');
      });
    });
  }

  private subscribeToTopics(): void {
    if (!this.client) return;

    const topics = [
      'plants/sensor/+/data',
      'plants/sensor/+/status',
      'plants/sensor/+/batch',
      'plants/device/+/status',
      'plants/device/+/response',
      'plants/discovery/announce',
      'plants/discovery/goodbye',
    ];

    topics.forEach(topic => {
      this.client?.subscribe(topic, { qos: 1 }, (err) => {
        if (err) {
          console.error(`Failed to subscribe to ${topic}:`, err);
        } else {
          console.log(`Subscribed to ${topic}`);
        }
      });
    });
  }

  private handleMessage(topic: string, messageStr: string): void {
    try {
      const message: MqttMessage = JSON.parse(messageStr);
      const handlers = this.messageHandlers.get(topic);

      if (handlers) {
        handlers.forEach(handler => handler(message));
      }

      const wildcardHandlers = this.getWildcardHandlers(topic);
      wildcardHandlers.forEach(handler => handler(message));
    } catch (error) {
      console.error('Failed to parse MQTT message:', error);
    }
  }

  private getWildcardHandlers(topic: string): ((message: MqttMessage) => void)[] {
    const handlers: ((message: MqttMessage) => void)[] = [];

    this.messageHandlers.forEach((handlerList, pattern) => {
      if (this.topicMatches(topic, pattern)) {
        handlers.push(...handlerList);
      }
    });

    return handlers;
  }

  private topicMatches(topic: string, pattern: string): boolean {
    const topicParts = topic.split('/');
    const patternParts = pattern.split('/');

    for (let i = 0; i < patternParts.length; i++) {
      if (patternParts[i] === '+') continue;
      if (patternParts[i] === '#') return true;
      if (topicParts[i] !== patternParts[i]) return false;
    }

    return topicParts.length === patternParts.length;
  }

  on(topicPattern: string, handler: (message: MqttMessage) => void): void {
    const handlers = this.messageHandlers.get(topicPattern) || [];
    handlers.push(handler);
    this.messageHandlers.set(topicPattern, handlers);

    if (this.client) {
      this.client.subscribe(topicPattern, { qos: 1 });
    }
  }

  off(topicPattern: string, handler: (message: MqttMessage) => void): void {
    const handlers = this.messageHandlers.get(topicPattern) || [];
    const index = handlers.indexOf(handler);
    if (index > -1) {
      handlers.splice(index, 1);
      this.messageHandlers.set(topicPattern, handlers);
    }
  }

  publish(topic: string, payload: any): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.client) {
        reject(new Error('MQTT client not connected'));
        return;
      }

      const message: MqttMessage = {
        topic,
        payload,
        timestamp: new Date().toISOString(),
        messageId: `msg_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`,
      };

      this.client.publish(topic, JSON.stringify(message), { qos: 1 }, (err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }

  publishDeviceControl(deviceId: string, command: any): Promise<void> {
    const topic = `plants/device/${deviceId}/control`;
    return this.publish(topic, command);
  }

  publishSensorData(sensorId: string, data: any): Promise<void> {
    const topic = `plants/sensor/${sensorId}/data`;
    return this.publish(topic, data);
  }

  disconnect(): void {
    if (this.client) {
      this.client.end();
      this.client = null;
    }
  }

  isConnected(): boolean {
    return this.client?.connected || false;
  }
}

export const mqttService = new MqttService();
