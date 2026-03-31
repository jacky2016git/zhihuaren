import { Pool } from 'pg';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'zhihuaren',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

async function migrate() {
  console.log('Starting database migration...');

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    console.log('Creating extensions...');
    await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
    await client.query('CREATE EXTENSION IF NOT EXISTS "timescaledb"');

    console.log('Creating users tables...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        nickname VARCHAR(50) NOT NULL,
        avatar VARCHAR(500),
        phone VARCHAR(20),
        settings JSONB DEFAULT '{}',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        deleted_at TIMESTAMP WITH TIME ZONE
      )
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email) WHERE deleted_at IS NULL
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at)
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS user_sessions (
        session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(user_id),
        refresh_token_hash VARCHAR(255) NOT NULL,
        device_info JSONB,
        ip_address INET,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions(expires_at)
    `);

    console.log('Creating species table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS species (
        species_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        common_name VARCHAR(100) NOT NULL,
        scientific_name VARCHAR(200),
        family VARCHAR(100),
        genre VARCHAR(100),
        origin VARCHAR(200),
        description TEXT,
        icon_url VARCHAR(500),
        difficulty_level VARCHAR(20) DEFAULT 'medium',
        default_settings JSONB DEFAULT '{}',
        care_guide JSONB DEFAULT '{}',
        common_problems JSONB DEFAULT '[]',
        growth_stages JSONB DEFAULT '[]',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_species_common_name ON species(common_name)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_species_family ON species(family)
    `);

    console.log('Creating plants table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS plants (
        plant_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(user_id),
        species_id UUID REFERENCES species(species_id),
        name VARCHAR(100) NOT NULL,
        nickname VARCHAR(100),
        growth_stage VARCHAR(20) DEFAULT 'juvenile',
        planting_date DATE,
        location_room VARCHAR(50),
        location_position VARCHAR(100),
        status VARCHAR(20) DEFAULT 'healthy',
        health_score INT DEFAULT 100,
        custom_settings JSONB DEFAULT '{}',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        deleted_at TIMESTAMP WITH TIME ZONE
      )
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_plants_user_id ON plants(user_id) WHERE deleted_at IS NULL
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_plants_species_id ON plants(species_id)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_plants_status ON plants(status) WHERE deleted_at IS NULL
    `);

    console.log('Creating plant_photos table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS plant_photos (
        photo_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        plant_id UUID NOT NULL REFERENCES plants(plant_id),
        user_id UUID NOT NULL REFERENCES users(user_id),
        url VARCHAR(500) NOT NULL,
        thumbnail_url VARCHAR(500),
        taken_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        growth_stage VARCHAR(50),
        tags JSONB DEFAULT '[]',
        notes TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    console.log('Creating sensors table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS sensors (
        sensor_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(user_id),
        plant_id UUID REFERENCES plants(plant_id),
        sensor_type VARCHAR(30) NOT NULL,
        serial_number VARCHAR(100) UNIQUE NOT NULL,
        name VARCHAR(100),
        model VARCHAR(100),
        firmware_version VARCHAR(50),
        is_online BOOLEAN DEFAULT false,
        battery_level INT,
        signal_strength INT,
        last_seen_at TIMESTAMP WITH TIME ZONE,
        sensor_config JSONB DEFAULT '{}',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_sensors_user_id ON sensors(user_id)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_sensors_plant_id ON sensors(plant_id) WHERE plant_id IS NOT NULL
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_sensors_type ON sensors(sensor_type)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_sensors_serial ON sensors(serial_number)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_sensors_online ON sensors(is_online)
    `);

    console.log('Creating devices table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS devices (
        device_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(user_id),
        device_type VARCHAR(30) NOT NULL,
        serial_number VARCHAR(100) UNIQUE NOT NULL,
        name VARCHAR(100),
        model VARCHAR(100),
        firmware_version VARCHAR(50),
        is_online BOOLEAN DEFAULT false,
        status VARCHAR(20) DEFAULT 'idle',
        battery_level INT,
        signal_strength INT,
        device_config JSONB DEFAULT '{}',
        last_seen_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS device_plant_bindings (
        binding_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        device_id UUID NOT NULL REFERENCES devices(device_id),
        plant_id UUID NOT NULL REFERENCES plants(plant_id),
        bound_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        UNIQUE(device_id, plant_id)
      )
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_devices_user_id ON devices(user_id)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_devices_type ON devices(device_type)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_devices_serial ON devices(serial_number)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_devices_online ON devices(is_online)
    `);

    console.log('Creating sensor_data table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS sensor_data (
        data_id UUID DEFAULT gen_random_uuid(),
        sensor_id UUID NOT NULL,
        plant_id UUID NOT NULL,
        sensor_type VARCHAR(30) NOT NULL,
        value DECIMAL(10,2) NOT NULL,
        unit VARCHAR(20) NOT NULL,
        status VARCHAR(20) DEFAULT 'optimal',
        recorded_at TIMESTAMP WITH TIME ZONE NOT NULL,
        received_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        PRIMARY KEY (sensor_id, recorded_at)
      )
    `);

    const timescaleAvailable = await client.query(`
      SELECT EXISTS(SELECT 1 FROM pg_extension WHERE extname = 'timescaledb')
    `);

    if (timescaleAvailable.rows[0].exists) {
      console.log('Configuring TimescaleDB hypertable...');
      try {
        await client.query(`
          SELECT create_hypertable('sensor_data', 'recorded_at',
            chunk_time_interval => INTERVAL '1 day',
            migrate_data => true
          )
        `);
        await client.query(`
          SELECT add_retention_policy('sensor_data', INTERVAL '90 days')
        `);
      } catch (e) {
        console.log('Hypertable may already exist, continuing...');
      }
    }

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_sensor_data_plant_time ON sensor_data(plant_id, recorded_at DESC)
    `);

    console.log('Creating irrigation tables...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS irrigation_tasks (
        task_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        plant_id UUID NOT NULL REFERENCES plants(plant_id),
        device_id UUID REFERENCES devices(device_id),
        user_id UUID NOT NULL REFERENCES users(user_id),
        type VARCHAR(20) NOT NULL,
        status VARCHAR(20) DEFAULT 'pending',
        scheduled_at TIMESTAMP WITH TIME ZONE,
        started_at TIMESTAMP WITH TIME ZONE,
        completed_at TIMESTAMP WITH TIME ZONE,
        water_amount INT,
        actual_water_amount INT,
        soil_moisture_before DECIMAL(5,2),
        soil_moisture_after DECIMAL(5,2),
        error_message TEXT,
        repeat_rule JSONB,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_irrigation_tasks_plant ON irrigation_tasks(plant_id)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_irrigation_tasks_status ON irrigation_tasks(status)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_irrigation_tasks_scheduled ON irrigation_tasks(scheduled_at)
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS irrigation_records (
        record_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        task_id UUID REFERENCES irrigation_tasks(task_id),
        plant_id UUID NOT NULL REFERENCES plants(plant_id),
        device_id UUID REFERENCES devices(device_id),
        user_id UUID NOT NULL REFERENCES users(user_id),
        type VARCHAR(20) NOT NULL,
        status VARCHAR(20) NOT NULL,
        scheduled_at TIMESTAMP WITH TIME ZONE,
        executed_at TIMESTAMP WITH TIME ZONE,
        water_amount INT,
        actual_water_amount INT,
        duration INT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_irrigation_records_plant ON irrigation_records(plant_id)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_irrigation_records_time ON irrigation_records(executed_at DESC)
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS irrigation_auto_rules (
        rule_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        plant_id UUID NOT NULL REFERENCES plants(plant_id),
        user_id UUID NOT NULL REFERENCES users(user_id),
        name VARCHAR(100) NOT NULL,
        enabled BOOLEAN DEFAULT true,
        trigger_conditions JSONB NOT NULL,
        actions JSONB NOT NULL,
        constraints JSONB DEFAULT '{}',
        last_triggered_at TIMESTAMP WITH TIME ZONE,
        trigger_count INT DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_auto_rules_enabled ON irrigation_auto_rules(enabled)
    `);

    console.log('Creating fertilization tables...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS fertilizers (
        fertilizer_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(100) NOT NULL,
        brand VARCHAR(100),
        type VARCHAR(30) NOT NULL,
        npk VARCHAR(20),
        applicable_plants VARCHAR(200),
        features TEXT,
        usage TEXT,
        cautions TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS fertilization_plans (
        plan_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        plant_id UUID NOT NULL REFERENCES plants(plant_id),
        user_id UUID NOT NULL REFERENCES users(user_id),
        fertilizer_id UUID REFERENCES fertilizers(fertilizer_id),
        fertilizer_type VARCHAR(100),
        dilution_ratio VARCHAR(20),
        amount_per_plant INT,
        amount_unit VARCHAR(20),
        frequency_days INT NOT NULL,
        best_time VARCHAR(20) DEFAULT 'morning',
        next_scheduled_at TIMESTAMP WITH TIME ZONE,
        status VARCHAR(20) DEFAULT 'active',
        notes TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS fertilization_records (
        record_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        plan_id UUID REFERENCES fertilization_plans(plan_id),
        plant_id UUID NOT NULL REFERENCES plants(plant_id),
        user_id UUID NOT NULL REFERENCES users(user_id),
        fertilizer_id UUID REFERENCES fertilizers(fertilizer_id),
        fertilizer_type VARCHAR(100),
        amount_used INT,
        amount_unit VARCHAR(20),
        dilution_ratio VARCHAR(20),
        executed_at TIMESTAMP WITH TIME ZONE NOT NULL,
        method VARCHAR(50),
        effect_feedback VARCHAR(20),
        notes TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    console.log('Creating alert tables...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS alert_rules (
        rule_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        plant_id UUID NOT NULL REFERENCES plants(plant_id),
        user_id UUID NOT NULL REFERENCES users(user_id),
        sensor_type VARCHAR(30) NOT NULL,
        condition VARCHAR(10) NOT NULL,
        threshold DECIMAL(10,2) NOT NULL,
        severity VARCHAR(20) DEFAULT 'warning',
        enabled BOOLEAN DEFAULT true,
        notification_channels JSONB DEFAULT '["push"]',
        custom_message TEXT,
        last_triggered_at TIMESTAMP WITH TIME ZONE,
        trigger_count INT DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS alerts (
        alert_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        rule_id UUID REFERENCES alert_rules(rule_id),
        plant_id UUID NOT NULL REFERENCES plants(plant_id),
        user_id UUID NOT NULL REFERENCES users(user_id),
        alert_type VARCHAR(50) NOT NULL,
        severity VARCHAR(20) NOT NULL,
        status VARCHAR(20) DEFAULT 'active',
        message TEXT NOT NULL,
        sensor_value DECIMAL(10,2),
        threshold DECIMAL(10,2),
        suggestion TEXT,
        occurred_at TIMESTAMP WITH TIME ZONE NOT NULL,
        acknowledged_at TIMESTAMP WITH TIME ZONE,
        acknowledged_by UUID REFERENCES users(user_id),
        resolved_at TIMESTAMP WITH TIME ZONE,
        resolution TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_alerts_plant ON alerts(plant_id)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_alerts_status ON alerts(status)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_alerts_user ON alerts(user_id)
    `);

    await client.query('COMMIT');
    console.log('Database migration completed successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((error) => {
  console.error('Migration error:', error);
  process.exit(1);
});
