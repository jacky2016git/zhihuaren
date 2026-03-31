package com.zhihuaren.app.data.model

import com.google.gson.annotations.SerializedName

// ============ API Response Models ============

data class ApiResponse<T>(
    @SerializedName("code") val code: Int,
    @SerializedName("message") val message: String,
    @SerializedName("data") val data: T?,
    @SerializedName("meta") val meta: ResponseMeta? = null
)

data class ResponseMeta(
    @SerializedName("timestamp") val timestamp: String,
    @SerializedName("requestId") val requestId: String?,
    @SerializedName("pagination") val pagination: Pagination?
)

data class Pagination(
    @SerializedName("page") val page: Int,
    @SerializedName("pageSize") val pageSize: Int,
    @SerializedName("total") val total: Int,
    @SerializedName("totalPages") val totalPages: Int
)

// ============ User Models ============

data class User(
    @SerializedName("userId") val userId: String,
    @SerializedName("email") val email: String,
    @SerializedName("nickname") val nickname: String?,
    @SerializedName("avatar") val avatar: String?,
    @SerializedName("createdAt") val createdAt: String
)

data class LoginRequest(
    @SerializedName("email") val email: String,
    @SerializedName("password") val password: String
)

data class RegisterRequest(
    @SerializedName("email") val email: String,
    @SerializedName("password") val password: String,
    @SerializedName("nickname") val nickname: String
)

data class AuthResponse(
    @SerializedName("accessToken") val accessToken: String,
    @SerializedName("refreshToken") val refreshToken: String,
    @SerializedName("expiresIn") val expiresIn: Long,
    @SerializedName("user") val user: User
)

// ============ Plant Models ============

// 后端返回的嵌套 species 对象
data class PlantSpecies(
    @SerializedName("speciesId") val speciesId: String?,
    @SerializedName("commonName") val commonName: String?,
    @SerializedName("scientificName") val scientificName: String?,
    @SerializedName("family") val family: String?,
    @SerializedName("genre") val genre: String?,
    @SerializedName("iconUrl") val iconUrl: String?
)

// 后端返回的嵌套 location 对象
data class PlantLocation(
    @SerializedName("room") val room: String?,
    @SerializedName("position") val position: String?
)

// 后端返回的下次灌溉信息
data class NextIrrigation(
    @SerializedName("scheduledAt") val scheduledAt: String?,
    @SerializedName("type") val type: String?
)

// 后端返回的下次施肥信息
data class NextFertilization(
    @SerializedName("scheduledAt") val scheduledAt: String?
)

data class Plant(
    @SerializedName("plantId") val plantId: String,
    @SerializedName("name") val name: String,
    @SerializedName("nickname") val nickname: String? = null,
    @SerializedName("species") val species: PlantSpecies? = null,
    @SerializedName("growthStage") val growthStage: String? = null,
    @SerializedName("plantingDate") val plantingDate: String? = null,
    @SerializedName("location") val location: PlantLocation? = null,
    @SerializedName("photo") val photo: String? = null,
    @SerializedName("status") val status: PlantStatus,
    @SerializedName("healthScore") val healthScore: Int? = null,
    @SerializedName("sensors") val sensors: List<SensorBasic>? = null,
    @SerializedName("irrigationDevice") val irrigationDevice: DeviceBasic? = null,
    @SerializedName("nextIrrigation") val nextIrrigation: NextIrrigation? = null,
    @SerializedName("nextFertilization") val nextFertilization: NextFertilization? = null,
    @SerializedName("environmentScore") val environmentScore: Int? = null,
    @SerializedName("createdAt") val createdAt: String = "",
    @SerializedName("updatedAt") val updatedAt: String = "",
    @SerializedName("currentEnvironment") val currentEnvironment: EnvironmentData? = null
) {
    // 便捷属性，兼容原有代码和后端嵌套结构
    val speciesId: String? get() = species?.speciesId
    val speciesName: String? get() = species?.commonName
    val nextWateringTime: String? get() = nextIrrigation?.scheduledAt
    val nextFertilizingTime: String? get() = nextFertilization?.scheduledAt
    val locationString: String? get() = location?.room ?: location?.position

    // 兼容旧的 location 直接字符串字段
    constructor(
        plantId: String,
        name: String,
        speciesId: String?,
        speciesName: String?,
        location: String?,
        photo: String?,
        status: PlantStatus,
        healthScore: Int?,
        nextWateringTime: String?,
        nextFertilizingTime: String?,
        sensors: List<SensorBasic>?,
        irrigationDevice: DeviceBasic?,
        currentEnvironment: EnvironmentData?,
        createdAt: String,
        updatedAt: String
    ) : this(
        plantId = plantId,
        name = name,
        nickname = null,
        species = null,
        growthStage = null,
        plantingDate = null,
        location = if (location != null) PlantLocation(room = location, position = null) else null,
        photo = photo,
        status = status,
        healthScore = healthScore,
        sensors = sensors,
        irrigationDevice = irrigationDevice,
        nextIrrigation = if (nextWateringTime != null) NextIrrigation(scheduledAt = nextWateringTime, type = null) else null,
        nextFertilization = if (nextFertilizingTime != null) NextFertilization(scheduledAt = nextFertilizingTime) else null,
        environmentScore = null,
        createdAt = createdAt,
        updatedAt = updatedAt,
        currentEnvironment = currentEnvironment
    )
}

data class PlantBasic(
    @SerializedName("plantId") val plantId: String,
    @SerializedName("name") val name: String,
    @SerializedName("speciesName") val speciesName: String?,
    @SerializedName("status") val status: PlantStatus
)

enum class PlantStatus {
    @SerializedName("healthy") HEALTHY,
    @SerializedName("needs_attention") NEEDS_ATTENTION,
    @SerializedName("unhealthy") UNHEALTHY,
    @SerializedName("danger") DANGER,
    @SerializedName("dormant") DORMANT,
    @SerializedName("dead") DEAD
}

// 后端期望的 location 对象格式
data class LocationRequest(
    @SerializedName("room") val room: String?,
    @SerializedName("position") val position: String?
)

data class CreatePlantRequest(
    @SerializedName("name") val name: String,
    @SerializedName("nickname") val nickname: String? = null,
    @SerializedName("speciesId") val speciesId: String? = null,
    @SerializedName("growthStage") val growthStage: String? = null,
    @SerializedName("plantingDate") val plantingDate: String? = null,
    @SerializedName("location") val location: LocationRequest? = null,
    @SerializedName("photo") val photo: String? = null
)

data class UpdatePlantRequest(
    @SerializedName("nickname") val nickname: String? = null,
    @SerializedName("growthStage") val growthStage: String? = null,
    @SerializedName("location") val location: LocationRequest? = null,
    @SerializedName("photo") val photo: String? = null
)

data class Species(
    @SerializedName("speciesId") val speciesId: String,
    @SerializedName("commonName") val commonName: String,
    @SerializedName("scientificName") val scientificName: String?,
    @SerializedName("family") val family: String?,
    @SerializedName("genre") val genre: String?,
    @SerializedName("iconUrl") val iconUrl: String?,
    @SerializedName("difficultyLevel") val difficultyLevel: String?,
    @SerializedName("defaultSettings") val defaultSettings: Map<String, Any>?
) {
    // 兼容属性
    val name: String get() = commonName
    val nameCn: String? get() = commonName
    val imageUrl: String? get() = iconUrl
    val difficulty: String? get() = difficultyLevel
}

data class SpeciesSearchResponse(
    @SerializedName("data") val data: List<Species>?,
    @SerializedName("total") val total: Int
) {
    val species: List<Species> get() = data ?: emptyList()
}

// ============ Sensor Models ============

data class Sensor(
    @SerializedName("sensorId") val sensorId: String,
    @SerializedName("sensorType") val sensorType: SensorType,
    @SerializedName("name") val name: String,
    @SerializedName("model") val model: String?,
    @SerializedName("serialNumber") val serialNumber: String?,
    @SerializedName("isOnline") val isOnline: Boolean,
    @SerializedName("batteryLevel") val batteryLevel: Int?,
    @SerializedName("signalStrength") val signalStrength: Int?,
    @SerializedName("firmwareVersion") val firmwareVersion: String?,
    @SerializedName("boundPlant") val boundPlant: PlantBasic?,
    @SerializedName("lastData") val lastData: SensorData?,
    @SerializedName("sensorConfig") val sensorConfig: SensorConfig?,
    @SerializedName("lastSeenAt") val lastSeenAt: String?
)

data class SensorBasic(
    @SerializedName("sensorId") val sensorId: String,
    @SerializedName("sensorType") val sensorType: SensorType,
    @SerializedName("name") val name: String,
    @SerializedName("isOnline") val isOnline: Boolean
)

enum class SensorType {
    @SerializedName("soil_moisture") SOIL_MOISTURE,
    @SerializedName("temperature") TEMPERATURE,
    @SerializedName("humidity") HUMIDITY,
    @SerializedName("light") LIGHT,
    @SerializedName("co2") CO2,
    @SerializedName("ph") PH
}

data class SensorConfig(
    @SerializedName("reportInterval") val reportInterval: Int?,
    @SerializedName("alertThreshold") val alertThreshold: AlertThreshold?
)

data class AlertThreshold(
    @SerializedName("min") val min: Double?,
    @SerializedName("max") val max: Double?
)

data class BindSensorRequest(
    @SerializedName("sensorId") val sensorId: String,
    @SerializedName("plantId") val plantId: String
)

data class SensorData(
    @SerializedName("value") val value: Double,
    @SerializedName("unit") val unit: String,
    @SerializedName("status") val dataStatus: DataStatus,
    @SerializedName("recordedAt") val recordedAt: String
)

enum class DataStatus {
    @SerializedName("normal") NORMAL,
    @SerializedName("low") LOW,
    @SerializedName("high") HIGH,
    @SerializedName("error") ERROR
}

// ============ Device Models ============

data class Device(
    @SerializedName("deviceId") val deviceId: String,
    @SerializedName("deviceType") val deviceType: DeviceType,
    @SerializedName("name") val name: String,
    @SerializedName("model") val model: String?,
    @SerializedName("serialNumber") val serialNumber: String?,
    @SerializedName("isOnline") val isOnline: Boolean,
    @SerializedName("batteryLevel") val batteryLevel: Int?,
    @SerializedName("signalStrength") val signalStrength: Int?,
    @SerializedName("firmwareVersion") val firmwareVersion: String?,
    @SerializedName("boundPlants") val boundPlants: List<PlantBasic>?,
    @SerializedName("deviceConfig") val deviceConfig: DeviceConfig?,
    @SerializedName("lastSeenAt") val lastSeenAt: String?
)

data class DeviceBasic(
    @SerializedName("deviceId") val deviceId: String,
    @SerializedName("name") val name: String,
    @SerializedName("isOnline") val isOnline: Boolean
)

enum class DeviceType {
    @SerializedName("irrigation") IRRIGATION,
    @SerializedName("fertilization") FERTILIZATION,
    @SerializedName("grow_light") GROW_LIGHT,
    @SerializedName("fan") FAN
}

data class DeviceConfig(
    @SerializedName("waterAmountPerSecond") val waterAmountPerSecond: Int?,
    @SerializedName("maxWaterAmount") val maxWaterAmount: Int?,
    @SerializedName("defaultWaterAmount") val defaultWaterAmount: Int?
)

data class BindDeviceRequest(
    @SerializedName("deviceId") val deviceId: String,
    @SerializedName("plantIds") val plantIds: List<String>
)

// ============ Environment Models ============

data class EnvironmentData(
    @SerializedName("soilMoisture") val soilMoisture: Double?,
    @SerializedName("temperature") val temperature: Double?,
    @SerializedName("humidity") val humidity: Double?,
    @SerializedName("light") val light: Double?,
    @SerializedName("recordedAt") val recordedAt: String?
)

data class SensorDataHistoryResponse(
    @SerializedName("sensorId") val sensorId: String,
    @SerializedName("sensorType") val sensorType: SensorType,
    @SerializedName("data") val data: List<SensorDataPoint>,
    @SerializedName("stats") val stats: SensorStats?
)

data class SensorDataPoint(
    @SerializedName("timestamp") val timestamp: String,
    @SerializedName("value") val value: Double
)

data class SensorStats(
    @SerializedName("min") val min: Double,
    @SerializedName("max") val max: Double,
    @SerializedName("avg") val avg: Double,
    @SerializedName("current") val current: Double
)

data class EnvironmentCurveResponse(
    @SerializedName("plantId") val plantId: String,
    @SerializedName("dateRange") val dateRange: String,
    @SerializedName("soilMoisture") val soilMoisture: List<SensorDataPoint>?,
    @SerializedName("temperature") val temperature: List<SensorDataPoint>?,
    @SerializedName("humidity") val humidity: List<SensorDataPoint>?,
    @SerializedName("light") val light: List<SensorDataPoint>?
)

// ============ Irrigation Models ============

data class IrrigationTask(
    @SerializedName("taskId") val taskId: String,
    @SerializedName("plantId") val plantId: String,
    @SerializedName("plantName") val plantName: String?,
    @SerializedName("deviceId") val deviceId: String?,
    @SerializedName("deviceName") val deviceName: String?,
    @SerializedName("waterAmount") val waterAmount: Int?,
    @SerializedName("scheduledTime") val scheduledTime: String?,
    @SerializedName("executeTime") val executeTime: String?,
    @SerializedName("status") val taskStatus: IrrigationTaskStatus,
    @SerializedName("triggerType") val triggerType: TriggerType,
    @SerializedName("result") val result: IrrigationResult?
)

enum class IrrigationTaskStatus {
    @SerializedName("pending") PENDING,
    @SerializedName("executing") EXECUTING,
    @SerializedName("completed") COMPLETED,
    @SerializedName("failed") FAILED,
    @SerializedName("cancelled") CANCELLED
}

enum class TriggerType {
    @SerializedName("manual") MANUAL,
    @SerializedName("scheduled") SCHEDULED,
    @SerializedName("auto") AUTO,
    @SerializedName("alert") ALERT
}

data class IrrigationResult(
    @SerializedName("actualWaterAmount") val actualWaterAmount: Int?,
    @SerializedName("duration") val duration: Int?,
    @SerializedName("errorMessage") val errorMessage: String?
)

data class CreateIrrigationTaskRequest(
    @SerializedName("plantId") val plantId: String,
    @SerializedName("deviceId") val deviceId: String?,
    @SerializedName("waterAmount") val waterAmount: Int?,
    @SerializedName("scheduledTime") val scheduledTime: String?,
    @SerializedName("triggerType") val triggerType: TriggerType = TriggerType.MANUAL
)

data class IrrigationRecord(
    @SerializedName("recordId") val recordId: String,
    @SerializedName("plantId") val plantId: String,
    @SerializedName("plantName") val plantName: String?,
    @SerializedName("deviceId") val deviceId: String?,
    @SerializedName("deviceName") val deviceName: String?,
    @SerializedName("waterAmount") val waterAmount: Int,
    @SerializedName("executeTime") val executeTime: String,
    @SerializedName("triggerType") val triggerType: TriggerType,
    @SerializedName("status") val status: IrrigationTaskStatus,
    @SerializedName("notes") val notes: String?
)

data class IrrigationStats(
    @SerializedName("totalCount") val totalCount: Int,
    @SerializedName("totalWaterAmount") val totalWaterAmount: Int,
    @SerializedName("avgWaterAmount") val avgWaterAmount: Double,
    @SerializedName("successRate") val successRate: Double,
    @SerializedName("mostActivePlant") val mostActivePlant: PlantBasic?
)

data class IrrigationAutoRule(
    @SerializedName("ruleId") val ruleId: String,
    @SerializedName("plantId") val plantId: String?,
    @SerializedName("plantName") val plantName: String?,
    @SerializedName("enabled") val enabled: Boolean,
    @SerializedName("condition") val irrigationCondition: IrrigationCondition,
    @SerializedName("action") val irrigationAction: IrrigationAction
)

data class IrrigationCondition(
    @SerializedName("type") val type: ConditionType,
    @SerializedName("threshold") val threshold: Double,
    @SerializedName("comparison") val comparison: String
)

enum class ConditionType {
    @SerializedName("soil_moisture") SOIL_MOISTURE,
    @SerializedName("temperature") TEMPERATURE,
    @SerializedName("humidity") HUMIDITY,
    @SerializedName("schedule") SCHEDULE
}

data class IrrigationAction(
    @SerializedName("waterAmount") val waterAmount: Int,
    @SerializedName("deviceId") val deviceId: String?
)

data class CreateAutoRuleRequest(
    @SerializedName("plantId") val plantId: String,
    @SerializedName("enabled") val enabled: Boolean,
    @SerializedName("condition") val condition: IrrigationCondition,
    @SerializedName("action") val action: IrrigationAction
)

// ============ Fertilization Models ============

data class FertilizationPlan(
    @SerializedName("planId") val planId: String,
    @SerializedName("plantId") val plantId: String,
    @SerializedName("plantName") val plantName: String?,
    @SerializedName("fertilizerType") val fertilizerType: String?,
    @SerializedName("fertilizerName") val fertilizerName: String?,
    @SerializedName("dosage") val dosage: String?,
    @SerializedName("frequency") val frequency: String?,
    @SerializedName("nextTime") val nextTime: String?,
    @SerializedName("status") val planStatus: FertilizationPlanStatus,
    @SerializedName("createdAt") val createdAt: String
)

enum class FertilizationPlanStatus {
    @SerializedName("active") ACTIVE,
    @SerializedName("paused") PAUSED,
    @SerializedName("completed") COMPLETED
}

data class FertilizationRecord(
    @SerializedName("recordId") val recordId: String,
    @SerializedName("planId") val planId: String?,
    @SerializedName("plantId") val plantId: String,
    @SerializedName("plantName") val plantName: String?,
    @SerializedName("fertilizerType") val fertilizerType: String,
    @SerializedName("fertilizerName") val fertilizerName: String,
    @SerializedName("dosage") val dosage: String,
    @SerializedName("executeTime") val executeTime: String,
    @SerializedName("effect") val effect: String?
)

data class CreateFertilizationPlanRequest(
    @SerializedName("plantId") val plantId: String,
    @SerializedName("fertilizerType") val fertilizerType: String,
    @SerializedName("fertilizerName") val fertilizerName: String,
    @SerializedName("dosage") val dosage: String,
    @SerializedName("frequency") val frequency: String
)

data class CreateFertilizationRecordRequest(
    @SerializedName("planId") val planId: String?,
    @SerializedName("plantId") val plantId: String,
    @SerializedName("fertilizerType") val fertilizerType: String,
    @SerializedName("fertilizerName") val fertilizerName: String,
    @SerializedName("dosage") val dosage: String
)

data class Fertilizer(
    @SerializedName("fertilizerId") val fertilizerId: String,
    @SerializedName("name") val name: String,
    @SerializedName("type") val type: String,
    @SerializedName("description") val description: String?,
    @SerializedName("usage") val usage: String?,
    @SerializedName("suitableFor") val suitableFor: List<String>?
)

data class FertilizationCalendar(
    @SerializedName("date") val date: String,
    @SerializedName("items") val items: List<FertilizationCalendarItem>
)

data class FertilizationCalendarItem(
    @SerializedName("planId") val planId: String,
    @SerializedName("plantId") val plantId: String,
    @SerializedName("plantName") val plantName: String,
    @SerializedName("fertilizerName") val fertilizerName: String,
    @SerializedName("status") val itemStatus: String
)

data class AISuggestion(
    @SerializedName("plantId") val plantId: String,
    @SerializedName("plantName") val plantName: String,
    @SerializedName("suggestionType") val suggestionType: String,
    @SerializedName("title") val title: String,
    @SerializedName("content") val content: String,
    @SerializedName("priority") val priority: Int,
    @SerializedName("createdAt") val createdAt: String
)

// ============ Alert Models ============

data class Alert(
    @SerializedName("alertId") val alertId: String,
    @SerializedName("plantId") val plantId: String,
    @SerializedName("plantName") val plantName: String?,
    @SerializedName("alertType") val alertType: AlertType,
    @SerializedName("severity") val severity: AlertSeverity,
    @SerializedName("title") val title: String,
    @SerializedName("message") val message: String,
    @SerializedName("isRead") val isRead: Boolean,
    @SerializedName("isResolved") val isResolved: Boolean,
    @SerializedName("resolvedAt") val resolvedAt: String?,
    @SerializedName("createdAt") val createdAt: String
)

enum class AlertType {
    @SerializedName("soil_moisture_low") SOIL_MOISTURE_LOW,
    @SerializedName("soil_moisture_high") SOIL_MOISTURE_HIGH,
    @SerializedName("temperature_high") TEMPERATURE_HIGH,
    @SerializedName("temperature_low") TEMPERATURE_LOW,
    @SerializedName("humidity_low") HUMIDITY_LOW,
    @SerializedName("light_low") LIGHT_LOW,
    @SerializedName("light_high") LIGHT_HIGH,
    @SerializedName("battery_low") BATTERY_LOW,
    @SerializedName("device_offline") DEVICE_OFFLINE,
    @SerializedName("fertilization_due") FERTILIZATION_DUE
}

enum class AlertSeverity {
    @SerializedName("info") INFO,
    @SerializedName("warning") WARNING,
    @SerializedName("error") ERROR,
    @SerializedName("critical") CRITICAL
}

data class AlertRule(
    @SerializedName("ruleId") val ruleId: String,
    @SerializedName("plantId") val plantId: String?,
    @SerializedName("sensorType") val sensorType: SensorType?,
    @SerializedName("enabled") val enabled: Boolean,
    @SerializedName("condition") val condition: AlertCondition
)

data class AlertCondition(
    @SerializedName("type") val type: String,
    @SerializedName("threshold") val threshold: Double,
    @SerializedName("comparison") val comparison: String,
    @SerializedName("duration") val duration: Int?
)

data class CreateAlertRuleRequest(
    @SerializedName("plantId") val plantId: String?,
    @SerializedName("sensorType") val sensorType: SensorType?,
    @SerializedName("enabled") val enabled: Boolean,
    @SerializedName("condition") val condition: AlertCondition
)

data class UnreadCount(
    @SerializedName("total") val total: Int,
    @SerializedName("bySeverity") val bySeverity: Map<String, Int>
)

// ============ AI Diagnosis Models ============

data class DiagnosisRequest(
    @SerializedName("plantId") val plantId: String,
    @SerializedName("photos") val photos: List<String>,
    @SerializedName("symptoms") val symptoms: List<String>
)

data class DiagnosisResult(
    @SerializedName("diagnosisId") val diagnosisId: String,
    @SerializedName("plantId") val plantId: String,
    @SerializedName("possibleCauses") val possibleCauses: List<PossibleCause>,
    @SerializedName("recommendations") val recommendations: List<String>,
    @SerializedName("confidence") val confidence: Double,
    @SerializedName("createdAt") val createdAt: String
)

data class PossibleCause(
    @SerializedName("cause") val cause: String,
    @SerializedName("probability") val probability: Double,
    @SerializedName("description") val description: String?
)

// ============ MQTT Models ============

data class MQTTMessage(
    val topic: String,
    val messageId: String,
    val timestamp: String,
    val payload: Any
)

data class SensorDataPayload(
    val sensorId: String,
    val sensorType: String,
    val value: Double,
    val unit: String,
    val batteryLevel: Int?,
    val signalStrength: Int?
)

data class DeviceControlPayload(
    val command: String,
    val deviceId: String,
    val params: Map<String, Any>?
)

data class DeviceStatusPayload(
    val deviceId: String,
    val isOnline: Boolean,
    val status: String,
    val errorCode: String?
)

data class AlertPayload(
    val alertId: String,
    val alertType: String,
    val plantId: String,
    val plantName: String,
    val severity: String,
    val title: String,
    val message: String
)
