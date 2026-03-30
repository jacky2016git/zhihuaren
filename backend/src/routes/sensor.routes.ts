import { Router, Response, NextFunction } from 'express';
import { query, queryOne, execute } from '../config/database';
import { sendSuccess } from '../utils/response';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { NotFoundError, ValidationError } from '../middleware/errorHandler';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

router.get('/', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;

    const sensors = await query<any>(`
      SELECT s.*, p.name as plant_name
      FROM sensors s
      LEFT JOIN plants p ON s.plant_id = p.plant_id
      WHERE s.user_id = $1
      ORDER BY s.created_at DESC
    `, [userId]);

    const sensorsWithLastData = await Promise.all(sensors.map(async (sensor: any) => {
      const lastData = await queryOne<any>(`
        SELECT value, unit, status, recorded_at
        FROM sensor_data
        WHERE sensor_id = $1
        ORDER BY recorded_at DESC LIMIT 1
      `, [sensor.sensor_id]);

      return {
        sensorId: sensor.sensor_id,
        sensorType: sensor.sensor_type,
        name: sensor.name,
        model: sensor.model,
        isOnline: sensor.is_online,
        batteryLevel: sensor.battery_level,
        signalStrength: sensor.signal_strength,
        firmwareVersion: sensor.firmware_version,
        boundPlant: sensor.plant_id ? {
          plantId: sensor.plant_id,
          name: sensor.plant_name,
        } : null,
        lastData: lastData ? {
          value: parseFloat(lastData.value),
          unit: lastData.unit,
          status: lastData.status,
          recordedAt: lastData.recorded_at,
        } : null,
        createdAt: sensor.created_at,
      };
    }));

    sendSuccess(res, sensorsWithLastData);
  } catch (error) {
    next(error);
  }
});

router.get('/:sensorId', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { sensorId } = req.params;

    const sensor = await queryOne<any>(`
      SELECT s.*, p.name as plant_name
      FROM sensors s
      LEFT JOIN plants p ON s.plant_id = p.plant_id
      WHERE s.sensor_id = $1 AND s.user_id = $2
    `, [sensorId, userId]);

    if (!sensor) {
      throw new NotFoundError('Sensor');
    }

    const lastData = await queryOne<any>(`
      SELECT value, unit, status, recorded_at
      FROM sensor_data
      WHERE sensor_id = $1
      ORDER BY recorded_at DESC LIMIT 1
    `, [sensorId]);

    const lifetimeStats = await queryOne<any>(`
      SELECT
        COUNT(*) as total_data_points,
        MIN(recorded_at) as first_data_at,
        MAX(recorded_at) as last_data_at
      FROM sensor_data
      WHERE sensor_id = $1
    `, [sensorId]);

    const uptimeDays = lifetimeStats.first_data_at
      ? Math.floor((Date.now() - new Date(lifetimeStats.first_data_at).getTime()) / (1000 * 60 * 60 * 24))
      : 0;

    sendSuccess(res, {
      sensorId: sensor.sensor_id,
      sensorType: sensor.sensor_type,
      name: sensor.name,
      model: sensor.model,
      serialNumber: sensor.serial_number,
      isOnline: sensor.is_online,
      batteryLevel: sensor.battery_level,
      signalStrength: sensor.signal_strength,
      firmwareVersion: sensor.firmware_version,
      boundPlant: sensor.plant_id ? {
        plantId: sensor.plant_id,
        name: sensor.plant_name,
      } : null,
      sensorConfig: sensor.sensor_config,
      lifetimeStats: {
        totalDataPoints: parseInt(lifetimeStats.total_data_points) || 0,
        uptimeDays,
        lastCalibration: null,
      },
      createdAt: sensor.created_at,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/bind', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { sensorType, serialNumber, plantId, name, alertThresholds } = req.body;

    if (!sensorType || !serialNumber) {
      throw new ValidationError('required', 'Sensor type and serial number are required');
    }

    const existingSensor = await queryOne<any>(
      'SELECT sensor_id FROM sensors WHERE serial_number = $1',
      [serialNumber]
    );

    if (existingSensor) {
      throw new ValidationError('serialNumber', 'Sensor already registered');
    }

    if (plantId) {
      const plant = await queryOne<any>(
        'SELECT plant_id FROM plants WHERE plant_id = $1 AND user_id = $2 AND deleted_at IS NULL',
        [plantId, userId]
      );
      if (!plant) {
        throw new NotFoundError('Plant');
      }
    }

    const sensorId = uuidv4();
    const config = {
      alertThresholds: alertThresholds || {},
      reportInterval: 300,
    };

    await execute(`
      INSERT INTO sensors (
        sensor_id, user_id, plant_id, sensor_type, serial_number,
        name, model, is_online, sensor_config
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    `, [
      sensorId, userId, plantId || null, sensorType, serialNumber,
      name || `Sensor-${sensorType}-${serialNumber.slice(-4)}`,
      'ZH-Sensor-V2', true, JSON.stringify(config)
    ]);

    const plant = plantId ? await queryOne<any>(
      'SELECT name FROM plants WHERE plant_id = $1',
      [plantId]
    ) : null;

    sendSuccess(res, {
      sensorId,
      sensorType,
      boundPlant: plant ? { plantId, name: plant.name } : null,
      boundAt: new Date().toISOString(),
    }, 'Sensor bound successfully');
  } catch (error) {
    next(error);
  }
});

router.post('/:sensorId/unbind', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { sensorId } = req.params;

    const sensor = await queryOne<any>(
      'SELECT sensor_id FROM sensors WHERE sensor_id = $1 AND user_id = $2',
      [sensorId, userId]
    );

    if (!sensor) {
      throw new NotFoundError('Sensor');
    }

    await execute(
      'UPDATE sensors SET plant_id = NULL, updated_at = NOW() WHERE sensor_id = $1',
      [sensorId]
    );

    sendSuccess(res, null, 'Sensor unbound successfully');
  } catch (error) {
    next(error);
  }
});

router.patch('/:sensorId/config', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { sensorId } = req.params;
    const { name, alertThresholds, reportInterval } = req.body;

    const sensor = await queryOne<any>(
      'SELECT sensor_id, sensor_config FROM sensors WHERE sensor_id = $1 AND user_id = $2',
      [sensorId, userId]
    );

    if (!sensor) {
      throw new NotFoundError('Sensor');
    }

    const currentConfig = sensor.sensor_config || {};
    const newConfig = { ...currentConfig };

    if (alertThresholds) {
      newConfig.alertThresholds = { ...currentConfig.alertThresholds, ...alertThresholds };
    }

    if (reportInterval) {
      newConfig.reportInterval = reportInterval;
    }

    const updates: string[] = ['sensor_config = $1'];
    const values: any[] = [JSON.stringify(newConfig)];
    let paramIndex = 2;

    if (name !== undefined) {
      updates.push(`name = $${paramIndex++}`);
      values.push(name);
    }

    updates.push(`updated_at = NOW()`);
    values.push(sensorId);

    await execute(
      `UPDATE sensors SET ${updates.join(', ')} WHERE sensor_id = $${paramIndex}`,
      values
    );

    sendSuccess(res, {
      sensorId,
      name: name || sensor.name,
      sensorConfig: newConfig,
    }, 'Sensor config updated');
  } catch (error) {
    next(error);
  }
});

export default router;
