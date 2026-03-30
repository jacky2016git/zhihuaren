package com.zhihuaren.app.data.api

import com.zhihuaren.app.data.model.*
import retrofit2.Response
import retrofit2.http.*

interface ApiService {

    // ============ Auth APIs ============

    @POST("v1/auth/register")
    suspend fun register(@Body request: RegisterRequest): Response<ApiResponse<AuthResponse>>

    @POST("v1/auth/login")
    suspend fun login(@Body request: LoginRequest): Response<ApiResponse<AuthResponse>>

    @POST("v1/auth/refresh")
    suspend fun refreshToken(@Body body: Map<String, String>): Response<ApiResponse<AuthResponse>>

    @POST("v1/auth/logout")
    suspend fun logout(): Response<ApiResponse<Unit>>

    // ============ User APIs ============

    @GET("v1/users/me")
    suspend fun getCurrentUser(): Response<ApiResponse<User>>

    // ============ Plant APIs ============

    @GET("v1/plants")
    suspend fun getPlants(
        @Query("page") page: Int = 1,
        @Query("pageSize") pageSize: Int = 20,
        @Query("sort") sort: String = "createdAt",
        @Query("order") order: String = "desc"
    ): Response<ApiResponse<List<Plant>>>

    @GET("v1/plants/{plantId}")
    suspend fun getPlantById(@Path("plantId") plantId: String): Response<ApiResponse<Plant>>

    @POST("v1/plants")
    suspend fun createPlant(@Body request: CreatePlantRequest): Response<ApiResponse<Plant>>

    @PUT("v1/plants/{plantId}")
    suspend fun updatePlant(
        @Path("plantId") plantId: String,
        @Body request: UpdatePlantRequest
    ): Response<ApiResponse<Plant>>

    @DELETE("v1/plants/{plantId}")
    suspend fun deletePlant(@Path("plantId") plantId: String): Response<ApiResponse<Unit>>

    @GET("v1/plants/species")
    suspend fun searchSpecies(
        @Query("keyword") keyword: String,
        @Query("page") page: Int = 1,
        @Query("pageSize") pageSize: Int = 20
    ): Response<ApiResponse<SpeciesSearchResponse>>

    // ============ Sensor APIs ============

    @GET("v1/sensors")
    suspend fun getSensors(): Response<ApiResponse<List<Sensor>>>

    @GET("v1/sensors/{sensorId}")
    suspend fun getSensorById(@Path("sensorId") sensorId: String): Response<ApiResponse<Sensor>>

    @POST("v1/sensors/bind")
    suspend fun bindSensor(@Body request: BindSensorRequest): Response<ApiResponse<Sensor>>

    @POST("v1/sensors/{sensorId}/unbind")
    suspend fun unbindSensor(@Path("sensorId") sensorId: String): Response<ApiResponse<Unit>>

    // ============ Device APIs ============

    @GET("v1/devices")
    suspend fun getDevices(): Response<ApiResponse<List<Device>>>

    @GET("v1/devices/{deviceId}")
    suspend fun getDeviceById(@Path("deviceId") deviceId: String): Response<ApiResponse<Device>>

    @POST("v1/devices/bind")
    suspend fun bindDevice(@Body request: BindDeviceRequest): Response<ApiResponse<Device>>

    @POST("v1/devices/{deviceId}/unbind")
    suspend fun unbindDevice(@Path("deviceId") deviceId: String): Response<ApiResponse<Unit>>

    // ============ Sensor Data APIs ============

    @GET("v1/sensor-data/realtime")
    suspend fun getRealtimeData(
        @Query("plantId") plantId: String
    ): Response<ApiResponse<List<SensorData>>>

    @GET("v1/sensor-data/history")
    suspend fun getSensorDataHistory(
        @Query("sensorId") sensorId: String,
        @Query("startTime") startTime: String,
        @Query("endTime") endTime: String,
        @Query("interval") interval: String = "hour"
    ): Response<ApiResponse<SensorDataHistoryResponse>>

    @GET("v1/sensor-data/stats")
    suspend fun getSensorDataStats(
        @Query("sensorId") sensorId: String,
        @Query("period") period: String = "day"
    ): Response<ApiResponse<SensorStats>>

    @GET("v1/sensor-data/environment-curve")
    suspend fun getEnvironmentCurve(
        @Query("plantId") plantId: String,
        @Query("dateRange") dateRange: String = "7d"
    ): Response<ApiResponse<EnvironmentCurveResponse>>

    // ============ Irrigation APIs ============

    @GET("v1/irrigation/tasks")
    suspend fun getIrrigationTasks(
        @Query("plantId") plantId: String? = null,
        @Query("status") status: String? = null
    ): Response<ApiResponse<List<IrrigationTask>>>

    @GET("v1/irrigation/tasks/{taskId}")
    suspend fun getIrrigationTaskById(@Path("taskId") taskId: String): Response<ApiResponse<IrrigationTask>>

    @POST("v1/irrigation/tasks")
    suspend fun createIrrigationTask(@Body request: CreateIrrigationTaskRequest): Response<ApiResponse<IrrigationTask>>

    @POST("v1/irrigation/tasks/{taskId}/cancel")
    suspend fun cancelIrrigationTask(@Path("taskId") taskId: String): Response<ApiResponse<Unit>>

    @GET("v1/irrigation/auto-rules")
    suspend fun getAutoRules(
        @Query("plantId") plantId: String? = null
    ): Response<ApiResponse<List<IrrigationAutoRule>>>

    @POST("v1/irrigation/auto-rules")
    suspend fun createAutoRule(@Body request: CreateAutoRuleRequest): Response<ApiResponse<IrrigationAutoRule>>

    @DELETE("v1/irrigation/auto-rules/{ruleId}")
    suspend fun deleteAutoRule(@Path("ruleId") ruleId: String): Response<ApiResponse<Unit>>

    @GET("v1/irrigation/records")
    suspend fun getIrrigationRecords(
        @Query("plantId") plantId: String? = null,
        @Query("page") page: Int = 1,
        @Query("pageSize") pageSize: Int = 20
    ): Response<ApiResponse<List<IrrigationRecord>>>

    @GET("v1/irrigation/stats/monthly")
    suspend fun getMonthlyIrrigationStats(
        @Query("plantId") plantId: String? = null,
        @Query("year") year: Int,
        @Query("month") month: Int
    ): Response<ApiResponse<IrrigationStats>>

    // ============ Fertilization APIs ============

    @GET("v1/fertilization/plans")
    suspend fun getFertilizationPlans(
        @Query("plantId") plantId: String? = null,
        @Query("status") status: String? = null
    ): Response<ApiResponse<List<FertilizationPlan>>>

    @GET("v1/fertilization/plans/{planId}")
    suspend fun getFertilizationPlanById(@Path("planId") planId: String): Response<ApiResponse<FertilizationPlan>>

    @POST("v1/fertilization/plans")
    suspend fun createFertilizationPlan(@Body request: CreateFertilizationPlanRequest): Response<ApiResponse<FertilizationPlan>>

    @DELETE("v1/fertilization/plans/{planId}")
    suspend fun deleteFertilizationPlan(@Path("planId") planId: String): Response<ApiResponse<Unit>>

    @GET("v1/fertilization/records")
    suspend fun getFertilizationRecords(
        @Query("plantId") plantId: String? = null,
        @Query("page") page: Int = 1,
        @Query("pageSize") pageSize: Int = 20
    ): Response<ApiResponse<List<FertilizationRecord>>>

    @POST("v1/fertilization/records")
    suspend fun createFertilizationRecord(@Body request: CreateFertilizationRecordRequest): Response<ApiResponse<FertilizationRecord>>

    @GET("v1/fertilization/calendar")
    suspend fun getFertilizationCalendar(
        @Query("startDate") startDate: String,
        @Query("endDate") endDate: String
    ): Response<ApiResponse<List<FertilizationCalendar>>>

    @GET("v1/fertilization/fertilizers")
    suspend fun getFertilizers(): Response<ApiResponse<List<Fertilizer>>>

    @GET("v1/fertilization/ai-suggestion")
    suspend fun getAISuggestion(
        @Query("plantId") plantId: String
    ): Response<ApiResponse<List<AISuggestion>>>

    // ============ Alert APIs ============

    @GET("v1/alerts")
    suspend fun getAlerts(
        @Query("plantId") plantId: String? = null,
        @Query("isRead") isRead: Boolean? = null,
        @Query("isResolved") isResolved: Boolean? = null,
        @Query("page") page: Int = 1,
        @Query("pageSize") pageSize: Int = 20
    ): Response<ApiResponse<List<Alert>>>

    @GET("v1/alerts/{alertId}")
    suspend fun getAlertById(@Path("alertId") alertId: String): Response<ApiResponse<Alert>>

    @POST("v1/alerts/{alertId}/acknowledge")
    suspend fun acknowledgeAlert(@Path("alertId") alertId: String): Response<ApiResponse<Unit>>

    @POST("v1/alerts/{alertId}/resolve")
    suspend fun resolveAlert(@Path("alertId") alertId: String): Response<ApiResponse<Unit>>

    @GET("v1/alerts/unread-count")
    suspend fun getUnreadCount(): Response<ApiResponse<UnreadCount>>

    @GET("v1/alerts/rules")
    suspend fun getAlertRules(
        @Query("plantId") plantId: String? = null
    ): Response<ApiResponse<List<AlertRule>>>

    @POST("v1/alerts/rules")
    suspend fun createAlertRule(@Body request: CreateAlertRuleRequest): Response<ApiResponse<AlertRule>>

    @DELETE("v1/alerts/rules/{ruleId}")
    suspend fun deleteAlertRule(@Path("ruleId") ruleId: String): Response<ApiResponse<Unit>>

    // ============ AI Diagnosis APIs ============

    @POST("v1/ai/diagnosis")
    suspend fun diagnosePlant(@Body request: DiagnosisRequest): Response<ApiResponse<DiagnosisResult>>

    // ============ Knowledge APIs ============

    @GET("v1/knowledge/species/{speciesId}")
    suspend fun getSpeciesDetail(@Path("speciesId") speciesId: String): Response<ApiResponse<Species>>
}
