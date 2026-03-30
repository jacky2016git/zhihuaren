import { Router, Response, NextFunction } from 'express';
import { query, queryOne, execute } from '../config/database';
import { sendSuccess } from '../utils/response';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { NotFoundError, ValidationError } from '../middleware/errorHandler';
import { v4 as uuidv4 } from 'uuid';
import { mqttService } from '../config/mqtt';

const router = Router();

router.get('/', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;

    const devices = await query<any>(`
      SELECT d.*
      FROM devices d
      WHERE d.user_id = $1
      ORDER BY d.created_at DESC
    `, [userId]);

    const devicesWithBindings = await Promise.all(devices.map(async (device: any) => {
      const bindings = await query<any>(`
        SELECT p.plant_id, p.name
        FROM plants p
        JOIN device_plant_bindings dpb ON p.plant_id = dpb.plant_id
        WHERE dpb.device_id = $1
      `, [device.device_id]);

      const lastOperation = await queryOne<any>(`
        SELECT type, status as result, created_at as executed_at
        FROM irrigation_records
        WHERE device_id = $1
        ORDER BY created_at DESC LIMIT 1
      `, [device.device_id]);

      return {
        deviceId: device.device_id,
        deviceType: device.device_type,
        name: device.name,
        model: device.model,
        isOnline: device.is_online,
        batteryLevel: device.battery_level,
        signalStrength: device.signal_strength,
        firmwareVersion: device.firmware_version,
        boundPlants: bindings.map((b: any) => ({
          plantId: b.plant_id,
          name: b.name,
        })),
        status: device.status,
        lastOperation: lastOperation ? {
          type: lastOperation.type,
          result: lastOperation.result,
          executedAt: lastOperation.executed_at,
        } : null,
        createdAt: device.created_at,
      };
    }));

    sendSuccess(res, devicesWithBindings);
  } catch (error) {
    next(error);
  }
});

router.get('/:deviceId', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { deviceId } = req.params;

    const device = await queryOne<any>(
      'SELECT * FROM devices WHERE device_id = $1 AND user_id = $2',
      [deviceId, userId]
    );

    if (!device) {
      throw new NotFoundError('Device');
    }

    const bindings = await query<any>(`
      SELECT p.plant_id, p.name
      FROM plants p
      JOIN device_plant_bindings dpb ON p.plant_id = dpb.plant_id
      WHERE dpb.device_id = $1
    `, [deviceId]);

    const lifetimeStats = await queryOne<any>(`
      SELECT
        COUNT(*) as total_operations,
        MIN(created_at) as first_operation,
        MAX(created_at) as last_maintenance
      FROM irrigation_records
      WHERE device_id = $1
    `, [deviceId]);

    sendSuccess(res, {
      deviceId: device.device_id,
      deviceType: device.device_type,
      name: device.name,
      model: device.model,
      serialNumber: device.serial_number,
      isOnline: device.is_online,
      batteryLevel: device.battery_level,
      signalStrength: device.signal_strength,
      firmwareVersion: device.firmware_version,
      boundPlants: bindings.map((b: any) => ({
        plantId: b.plant_id,
        name: b.name,
      })),
      deviceConfig: device.device_config,
      status: device.status,
      lifetimeStats: {
        totalOperations: parseInt(lifetimeStats.total_operations) || 0,
        uptimeDays: 0,
        lastMaintenance: lifetimeStats.last_maintenance,
      },
      createdAt: device.created_at,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/bind', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { deviceType, serialNumber, plantIds, name, deviceConfig } = req.body;

    if (!deviceType || !serialNumber) {
      throw new ValidationError('required', 'Device type and serial number are required');
    }

    const existingDevice = await queryOne<any>(
      'SELECT device_id FROM devices WHERE serial_number = $1',
      [serialNumber]
    );

    if (existingDevice) {
      throw new ValidationError('serialNumber', 'Device already registered');
    }

    const deviceId = uuidv4();
    const config = {
      waterAmountPerSecond: 25,
      maxWaterAmount: 2000,
      defaultWaterAmount: 150,
      ...deviceConfig,
    };

    await execute(`
      INSERT INTO devices (
        device_id, user_id, device_type, serial_number, name,
        model, is_online, status, device_config
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    `, [
      deviceId, userId, deviceType, serialNumber,
      name || `Device-${deviceType}-${serialNumber.slice(-4)}`,
      deviceType === 'irrigation' ? 'ZH-Irrigation-V1' : 'ZH-Fertilizer-V1',
      true, 'idle', JSON.stringify(config)
    ]);

    if (plantIds && plantIds.length > 0) {
      for (const plantId of plantIds) {
        const plant = await queryOne<any>(
          'SELECT plant_id FROM plants WHERE plant_id = $1 AND user_id = $2 AND deleted_at IS NULL',
          [plantId, userId]
        );
        if (plant) {
          await execute(`
            INSERT INTO device_plant_bindings (device_id, plant_id)
            VALUES ($1, $2)
            ON CONFLICT (device_id, plant_id) DO NOTHING
          `, [deviceId, plantId]);
        }
      }
    }

    const boundPlants = await query<any>(`
      SELECT p.plant_id, p.name
      FROM plants p
      JOIN device_plant_bindings dpb ON p.plant_id = dpb.plant_id
      WHERE dpb.device_id = $1
    `, [deviceId]);

    sendSuccess(res, {
      deviceId,
      deviceType,
      boundPlants: boundPlants.map((b: any) => ({
        plantId: b.plant_id,
        name: b.name,
      })),
      boundAt: new Date().toISOString(),
    }, 'Device bound successfully');
  } catch (error) {
    next(error);
  }
});

router.post('/:deviceId/unbind', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { deviceId } = req.params;

    const device = await queryOne<any>(
      'SELECT device_id FROM devices WHERE device_id = $1 AND user_id = $2',
      [deviceId, userId]
    );

    if (!device) {
      throw new NotFoundError('Device');
    }

    await execute('DELETE FROM device_plant_bindings WHERE device_id = $1', [deviceId]);

    sendSuccess(res, null, 'Device unbound successfully');
  } catch (error) {
    next(error);
  }
});

router.post('/:deviceId/control', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { deviceId } = req.params;
    const { command, params } = req.body;

    const device = await queryOne<any>(
      'SELECT * FROM devices WHERE device_id = $1 AND user_id = $2',
      [deviceId, userId]
    );

    if (!device) {
      throw new NotFoundError('Device');
    }

    if (!device.is_online) {
      throw new ValidationError('device', 'Device is offline');
    }

    const commandPayload = {
      commandId: `cmd_${Date.now()}`,
      command,
      params: params || {},
      timestamp: new Date().toISOString(),
    };

    await mqttService.publishDeviceControl(deviceId, commandPayload);

    if (command === 'irrigate' && params?.waterAmount) {
      await execute(
        'UPDATE devices SET status = $1, updated_at = NOW() WHERE device_id = $2',
        ['running', deviceId]
      );
    }

    sendSuccess(res, {
      deviceId,
      commandId: commandPayload.commandId,
      status: 'sent',
    }, 'Command sent successfully');
  } catch (error) {
    next(error);
  }
});

export default router;
