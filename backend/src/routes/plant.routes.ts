import { Router, Response, NextFunction } from 'express';
import { query, queryOne, execute, transaction } from '../config/database';
import { sendSuccess, parsePagination, paginate } from '../utils/response';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { NotFoundError, ValidationError } from '../middleware/errorHandler';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

router.get('/', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { status, room, sort = 'created_at', order = 'desc' } = req.query;
    const { page, pageSize } = parsePagination(req.query) as { page: number; pageSize: number };

    let whereClause = 'p.user_id = $1 AND p.deleted_at IS NULL';
    const params: any[] = [userId];
    let paramIndex = 2;

    if (status && status !== 'all') {
      whereClause += ` AND p.status = $${paramIndex++}`;
      params.push(status);
    }

    if (room) {
      whereClause += ` AND p.location_room = $${paramIndex++}`;
      params.push(room);
    }

    const validSortFields = ['created_at', 'name', 'status'];
    const sortField = validSortFields.includes(sort as string) ? sort : 'created_at';
    const sortOrder = order === 'asc' ? 'ASC' : 'DESC';

    const countResult = await queryOne<any>(
      `SELECT COUNT(*) as total FROM plants p WHERE ${whereClause}`,
      params
    );

    const plants = await query<any>(`
      SELECT
        p.plant_id, p.name, p.nickname, p.growth_stage, p.planting_date,
        p.location_room, p.location_position, p.status, p.health_score,
        p.custom_settings, p.created_at, p.updated_at,
        s.species_id, s.common_name, s.scientific_name, s.family, s.genre, s.icon_url
      FROM plants p
      LEFT JOIN species s ON p.species_id = s.species_id
      WHERE ${whereClause}
      ORDER BY p.${sortField} ${sortOrder}
      LIMIT $${paramIndex++} OFFSET $${paramIndex}
    `, [...params, pageSize, (page - 1) * pageSize]);

    const plantsWithDetails = await Promise.all(plants.map(async (plant: any) => {
      const sensors = await query<any>(`
        SELECT sensor_id, sensor_type, name, is_online
        FROM sensors WHERE plant_id = $1
      `, [plant.plant_id]);

      const nextIrrigation = await queryOne<any>(`
        SELECT scheduled_at, 'scheduled' as type
        FROM irrigation_tasks
        WHERE plant_id = $1 AND status = 'pending'
        ORDER BY scheduled_at ASC LIMIT 1
      `, [plant.plant_id]);

      const nextFertilization = await queryOne<any>(`
        SELECT next_scheduled_at
        FROM fertilization_plans
        WHERE plant_id = $1 AND status = 'active'
        ORDER BY next_scheduled_at ASC LIMIT 1
      `, [plant.plant_id]);

      const latestData = await queryOne<any>(`
        SELECT sd.sensor_type, sd.value, sd.unit, sd.status, sd.recorded_at
        FROM sensor_data sd
        WHERE sd.plant_id = $1
        ORDER BY sd.recorded_at DESC LIMIT 4
      `, [plant.plant_id]);

      return {
        plantId: plant.plant_id,
        name: plant.name,
        nickname: plant.nickname,
        species: plant.species_id ? {
          speciesId: plant.species_id,
          commonName: plant.common_name,
          scientificName: plant.scientific_name,
          family: plant.family,
          genre: plant.genre,
          iconUrl: plant.icon_url,
        } : null,
        growthStage: plant.growth_stage,
        plantingDate: plant.planting_date,
        location: {
          room: plant.location_room,
          position: plant.location_position,
        },
        status: plant.status,
        healthScore: plant.health_score,
        sensors: sensors.map((s: any) => ({
          sensorId: s.sensor_id,
          sensorType: s.sensor_type,
          isOnline: s.is_online,
        })),
        nextIrrigation: nextIrrigation ? {
          scheduledAt: nextIrrigation.scheduled_at,
          type: nextIrrigation.type,
        } : null,
        nextFertilization: nextFertilization ? {
          scheduledAt: nextFertilization.next_scheduled_at,
        } : null,
        environmentScore: plant.health_score,
        createdAt: plant.created_at,
      };
    }));

    const statusCounts = await queryOne<any>(`
      SELECT
        COUNT(*) FILTER (WHERE status = 'healthy') as healthy,
        COUNT(*) FILTER (WHERE status = 'needs_attention') as needs_attention,
        COUNT(*) FILTER (WHERE status = 'unhealthy') as unhealthy
      FROM plants WHERE user_id = $1 AND deleted_at IS NULL
    `, [userId]);

    sendSuccess(res, plantsWithDetails, 'success', {
      pagination: paginate(page, pageSize, parseInt(countResult.total)),
      summary: {
        total: parseInt(countResult.total),
        healthy: parseInt(statusCounts.healthy) || 0,
        needsAttention: parseInt(statusCounts.needs_attention) || 0,
        unhealthy: parseInt(statusCounts.unhealthy) || 0,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/:plantId', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { plantId } = req.params;

    const plant = await queryOne<any>(`
      SELECT
        p.*, s.species_id, s.common_name, s.scientific_name,
        s.family, s.genre, s.default_settings, s.icon_url
      FROM plants p
      LEFT JOIN species s ON p.species_id = s.species_id
      WHERE p.plant_id = $1 AND p.user_id = $2 AND p.deleted_at IS NULL
    `, [plantId, userId]);

    if (!plant) {
      throw new NotFoundError('Plant');
    }

    const sensors = await query<any>(`
      SELECT sensor_id, sensor_type, name, model, is_online, battery_level,
             last_seen_at, sensor_config
      FROM sensors WHERE plant_id = $1
    `, [plantId]);

    const devices = await query<any>(`
      SELECT d.device_id, d.device_type, d.name, d.is_online, d.status
      FROM devices d
      JOIN device_plant_bindings dpb ON d.device_id = dpb.device_id
      WHERE dpb.plant_id = $1
    `, [plantId]);

    const irrigationStats = await queryOne<any>(`
      SELECT
        COUNT(*) as total_count,
        COALESCE(SUM(actual_water_amount), 0) as total_water_amount,
        AVG(actual_water_amount) as avg_water_amount
      FROM irrigation_records
      WHERE plant_id = $1 AND executed_at > NOW() - INTERVAL '30 days'
    `, [plantId]);

    const fertilizationStats = await queryOne<any>(`
      SELECT COUNT(*) as total_count, MAX(executed_at) as last_executed
      FROM fertilization_records
      WHERE plant_id = $1 AND executed_at > NOW() - INTERVAL '30 days'
    `, [plantId]);

    const latestSensorData = await query<any>(`
      SELECT DISTINCT ON (sensor_type)
        sensor_type, value, unit, status, recorded_at
      FROM sensor_data
      WHERE plant_id = $1
      ORDER BY sensor_type, recorded_at DESC
    `, [plantId]);

    const nextIrrigation = await queryOne<any>(`
      SELECT scheduled_at, water_amount
      FROM irrigation_tasks
      WHERE plant_id = $1 AND status = 'pending'
      ORDER BY scheduled_at ASC LIMIT 1
    `, [plantId]);

    const nextFertilization = await queryOne<any>(`
      SELECT fp.next_scheduled_at, f.name as fertilizer_name
      FROM fertilization_plans fp
      LEFT JOIN fertilizers f ON fp.fertilizer_id = f.fertilizer_id
      WHERE fp.plant_id = $1 AND fp.status = 'active'
      ORDER BY fp.next_scheduled_at ASC LIMIT 1
    `, [plantId]);

    const environmentData: any = {};
    latestSensorData.forEach((data: any) => {
      environmentData[data.sensor_type] = {
        value: parseFloat(data.value),
        status: data.status,
      };
    });

    sendSuccess(res, {
      plantId: plant.plant_id,
      name: plant.name,
      nickname: plant.nickname,
      species: plant.species_id ? {
        speciesId: plant.species_id,
        commonName: plant.common_name,
        scientificName: plant.scientific_name,
        family: plant.family,
        genre: plant.genre,
        defaultSettings: plant.default_settings,
        iconUrl: plant.icon_url,
      } : null,
      growthStage: plant.growth_stage,
      plantingDate: plant.planting_date,
      location: {
        room: plant.location_room,
        position: plant.location_position,
      },
      status: plant.status,
      healthScore: plant.health_score,
      sensors: sensors.map((s: any) => ({
        sensorId: s.sensor_id,
        sensorType: s.sensor_type,
        isOnline: s.is_online,
        batteryLevel: s.battery_level,
        lastData: s.last_seen_at ? {
          value: null,
          unit: null,
          status: null,
          recordedAt: s.last_seen_at,
        } : null,
      })),
      irrigationDevice: devices.find((d: any) => d.device_type === 'irrigation') ? {
        deviceId: devices.find((d: any) => d.device_type === 'irrigation').device_id,
        name: devices.find((d: any) => d.device_type === 'irrigation').name,
        isOnline: devices.find((d: any) => d.device_type === 'irrigation').is_online,
      } : null,
      currentEnvironment: environmentData,
      nextIrrigation: nextIrrigation ? {
        scheduledAt: nextIrrigation.scheduled_at,
        type: 'scheduled',
        estimatedWaterAmount: nextIrrigation.water_amount,
      } : null,
      nextFertilization: nextFertilization ? {
        scheduledAt: nextFertilization.next_scheduled_at,
        recommendedFertilizer: nextFertilization.fertilizer_name,
      } : null,
      irrigationStats: {
        last30Days: {
          totalCount: parseInt(irrigationStats.total_count) || 0,
          totalWaterAmount: parseInt(irrigationStats.total_water_amount) || 0,
          onTimeRate: 100,
        },
      },
      fertilizationStats: {
        last30Days: {
          totalCount: parseInt(fertilizationStats.total_count) || 0,
          nextDue: fertilizationStats.last_executed,
        },
      },
      createdAt: plant.created_at,
      updatedAt: plant.updated_at,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const {
      name, nickname, speciesId, growthStage, plantingDate,
      location, customSettings
    } = req.body;

    if (!name) {
      throw new ValidationError('name', 'Plant name is required');
    }

    const plantId = uuidv4();

    let speciesSettings: any = {};
    if (speciesId) {
      const species = await queryOne<any>(
        'SELECT default_settings FROM species WHERE species_id = $1',
        [speciesId]
      );
      if (species) {
        speciesSettings = species.default_settings || {};
      }
    }

    const mergedSettings = {
      ...speciesSettings,
      ...customSettings,
    };

    await execute(`
      INSERT INTO plants (
        plant_id, user_id, species_id, name, nickname, growth_stage,
        planting_date, location_room, location_position, custom_settings
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    `, [
      plantId, userId, speciesId || null, name,
      nickname || name, growthStage || 'juvenile', plantingDate || null,
      location?.room || null, location?.position || null,
      JSON.stringify(mergedSettings)
    ]);

    const plant = await queryOne<any>(`
      SELECT p.*, s.common_name, s.scientific_name, s.family, s.genre, s.icon_url
      FROM plants p
      LEFT JOIN species s ON p.species_id = s.species_id
      WHERE p.plant_id = $1
    `, [plantId]);

    sendSuccess(res, {
      plantId: plant.plant_id,
      name: plant.name,
      nickname: plant.nickname,
      species: plant.species_id ? {
        speciesId: plant.species_id,
        commonName: plant.common_name,
        scientificName: plant.scientific_name,
        family: plant.family,
        genre: plant.genre,
        iconUrl: plant.icon_url,
      } : null,
      growthStage: plant.growth_stage,
      plantingDate: plant.planting_date,
      location: {
        room: plant.location_room,
        position: plant.location_position,
      },
      status: plant.status,
      createdAt: plant.created_at,
    }, 'Plant added successfully', { pagination: null });
  } catch (error) {
    next(error);
  }
});

router.patch('/:plantId', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { plantId } = req.params;
    const { nickname, growthStage, location, customSettings } = req.body;

    const plant = await queryOne<any>(
      'SELECT plant_id FROM plants WHERE plant_id = $1 AND user_id = $2 AND deleted_at IS NULL',
      [plantId, userId]
    );

    if (!plant) {
      throw new NotFoundError('Plant');
    }

    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (nickname !== undefined) {
      updates.push(`nickname = $${paramIndex++}`);
      values.push(nickname);
    }

    if (growthStage !== undefined) {
      updates.push(`growth_stage = $${paramIndex++}`);
      values.push(growthStage);
    }

    if (location !== undefined) {
      if (location.room !== undefined) {
        updates.push(`location_room = $${paramIndex++}`);
        values.push(location.room);
      }
      if (location.position !== undefined) {
        updates.push(`location_position = $${paramIndex++}`);
        values.push(location.position);
      }
    }

    if (customSettings !== undefined) {
      updates.push(`custom_settings = $${paramIndex++}`);
      values.push(JSON.stringify(customSettings));
    }

    if (updates.length === 0) {
      sendSuccess(res, null, 'No changes made');
      return;
    }

    updates.push(`updated_at = NOW()`);
    values.push(plantId);

    await execute(
      `UPDATE plants SET ${updates.join(', ')} WHERE plant_id = $${paramIndex}`,
      values
    );

    sendSuccess(res, { plantId, updatedAt: new Date().toISOString() }, 'Plant updated');
  } catch (error) {
    next(error);
  }
});

router.delete('/:plantId', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { plantId } = req.params;

    const plant = await queryOne<any>(
      'SELECT plant_id FROM plants WHERE plant_id = $1 AND user_id = $2 AND deleted_at IS NULL',
      [plantId, userId]
    );

    if (!plant) {
      throw new NotFoundError('Plant');
    }

    await execute(
      'UPDATE plants SET deleted_at = NOW() WHERE plant_id = $1',
      [plantId]
    );

    sendSuccess(res, null, 'Plant deleted');
  } catch (error) {
    next(error);
  }
});

router.get('/species/list', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { keyword, family, page = 1, pageSize = 20 } = req.query;

    let whereClause = '1=1';
    const params: any[] = [];
    let paramIndex = 1;

    if (keyword) {
      whereClause += ` AND (common_name ILIKE $${paramIndex} OR scientific_name ILIKE $${paramIndex})`;
      params.push(`%${keyword}%`);
      paramIndex++;
    }

    if (family) {
      whereClause += ` AND family = $${paramIndex++}`;
      params.push(family);
    }

    const countResult = await queryOne<any>(
      `SELECT COUNT(*) as total FROM species WHERE ${whereClause}`,
      params
    );

    const species = await query<any>(`
      SELECT species_id, common_name, scientific_name, family, genre,
             icon_url, difficulty_level, default_settings
      FROM species
      WHERE ${whereClause}
      ORDER BY common_name ASC
      LIMIT $${paramIndex++} OFFSET $${paramIndex}
    `, [...params, parseInt(pageSize as string), (parseInt(page as string) - 1) * parseInt(pageSize as string)]);

    const formattedSpecies = species.map((s: any) => ({
      speciesId: s.species_id,
      commonName: s.common_name,
      scientificName: s.scientific_name,
      family: s.family,
      genre: s.genre,
      iconUrl: s.icon_url,
      difficultyLevel: s.difficulty_level,
      defaultSettings: s.default_settings,
    }));

    sendSuccess(res, formattedSpecies, 'success', {
      pagination: paginate(parseInt(page as string), parseInt(pageSize as string), parseInt(countResult.total)),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
