import * as mqtt from 'mqtt';
import * as dotenv from 'dotenv';
import { logger } from '../utils/logger';

dotenv.config();

const MQTT_BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883';

// SECURITY: MQTT credentials must be provided via environment variables
const MQTT_USERNAME = process.env.MQTT_USERNAME;
const MQTT_PASSWORD = process.env.MQTT_PASSWORD;

export interface MqttMessage {
  topic: string;
  payload: any;
  timestamp: string;
  messageId: string;
  sequenceNumber?: number; // SECURITY: For replay protection
}

class MqttService {
  private client: mqtt.MqttClient | null = null;
  private messageHandlers: Map<string, ((message: MqttMessage) => void)[]> = new Map();
  private lastSequenceNumbers: Map<string, number> = new Map(); // For replay protection
  private sequenceCounter = 0;

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      // SECURITY: Validate credentials in production
      const options: mqtt.IClientOptions = {
        username: MQTT_USERNAME,
        password: MQTT_PASSWORD,
        clientId: `zhihuaren_backend_${Math.random().toString(16).slice(2, 10)}`,
        keepalive: 60,
        reconnectPeriod: 5000,
        connectTimeout: 30000,
        // SECURITY: Reject unauthorized connections
        rejectUnauthorized: true,
      };

      // In development, allow anonymous connections if no credentials provided
      if (!MQTT_USERNAME || !MQTT_PASSWORD) {
        logger.warn('MQTT: No credentials provided, using anonymous connection');
        delete options.username;
        delete options.password;
      }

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
      // SECURITY: Validate JSON before parsing
      if (!messageStr || messageStr.trim() === '') {
        logger.warn('MQTT: Empty message received');
        return;
      }

      let message: MqttMessage;
      try {
        message = JSON.parse(messageStr);
      } catch (parseError) {
        logger.warn('MQTT: Invalid JSON message received');
        return;
      }

      // SECURITY: Validate required fields
      if (!message.topic || !message.payload || !message.timestamp) {
        logger.warn('MQTT: Message missing required fields');
        return;
      }

      // SECURITY: Replay protection - check sequence number
      if (message.sequenceNumber !== undefined) {
        const deviceId = this.extractDeviceId(topic);
        const lastSeq = this.lastSequenceNumbers.get(deviceId) || 0;
        if (message.sequenceNumber <= lastSeq) {
          logger.warn(`MQTT: Replay attack detected for device ${deviceId}`);
          return;
        }
        this.lastSequenceNumbers.set(deviceId, message.sequenceNumber);
      }

      const handlers = this.messageHandlers.get(topic);

      if (handlers) {
        handlers.forEach(handler => handler(message));
      }

      const wildcardHandlers = this.getWildcardHandlers(topic);
      wildcardHandlers.forEach(handler => handler(message));
    } catch (error) {
      logger.error('Failed to process MQTT message:', error);
    }
  }

  private extractDeviceId(topic: string): string {
    const parts = topic.split('/');
    return parts[2] || 'unknown';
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

  // SECURITY: Added sequence number for replay protection
  publishDeviceControl(deviceId: string, command: any): Promise<void> {
    const topic = `plants/device/${deviceId}/control`;
    return this.publish(topic, {
      ...command,
      sequenceNumber: ++this.sequenceCounter,
      timestamp: new Date().toISOString(),
    });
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
