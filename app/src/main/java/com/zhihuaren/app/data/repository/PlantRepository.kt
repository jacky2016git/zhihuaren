package com.zhihuaren.app.data.repository

import com.zhihuaren.app.data.api.ApiService
import com.zhihuaren.app.data.model.*
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import javax.inject.Inject
import javax.inject.Singleton

sealed class Result<out T> {
    data class Success<T>(val data: T) : Result<T>()
    data class Error(val code: Int, val message: String) : Result<Nothing>()
    data object Loading : Result<Nothing>()
}

@Singleton
class PlantRepository @Inject constructor(
    private val apiService: ApiService
) {
    fun getPlants(page: Int = 1, pageSize: Int = 20): Flow<Result<List<Plant>>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.getPlants(page, pageSize)
            if (response.isSuccessful && response.body()?.code == 0) {
                emit(Result.Success(response.body()?.data ?: emptyList()))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun getPlantById(plantId: String): Flow<Result<Plant>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.getPlantById(plantId)
            if (response.isSuccessful && response.body()?.code == 0) {
                response.body()?.data?.let {
                    emit(Result.Success(it))
                } ?: emit(Result.Error(-1, "Plant not found"))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun createPlant(request: CreatePlantRequest): Flow<Result<Plant>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.createPlant(request)
            if (response.isSuccessful && response.body()?.code == 0) {
                response.body()?.data?.let {
                    emit(Result.Success(it))
                } ?: emit(Result.Error(-1, "Failed to create plant"))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun updatePlant(plantId: String, request: UpdatePlantRequest): Flow<Result<Plant>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.updatePlant(plantId, request)
            if (response.isSuccessful && response.body()?.code == 0) {
                response.body()?.data?.let {
                    emit(Result.Success(it))
                } ?: emit(Result.Error(-1, "Failed to update plant"))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun deletePlant(plantId: String): Flow<Result<Unit>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.deletePlant(plantId)
            if (response.isSuccessful && response.body()?.code == 0) {
                emit(Result.Success(Unit))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun searchSpecies(keyword: String, page: Int = 1): Flow<Result<List<Species>>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.searchSpecies(keyword, page)
            if (response.isSuccessful && response.body()?.code == 0) {
                emit(Result.Success(response.body()?.data?.species ?: emptyList()))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }
}

@Singleton
class SensorRepository @Inject constructor(
    private val apiService: ApiService
) {
    fun getSensors(): Flow<Result<List<Sensor>>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.getSensors()
            if (response.isSuccessful && response.body()?.code == 0) {
                emit(Result.Success(response.body()?.data ?: emptyList()))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun bindSensor(request: BindSensorRequest): Flow<Result<Sensor>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.bindSensor(request)
            if (response.isSuccessful && response.body()?.code == 0) {
                response.body()?.data?.let {
                    emit(Result.Success(it))
                } ?: emit(Result.Error(-1, "Failed to bind sensor"))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun unbindSensor(sensorId: String): Flow<Result<Unit>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.unbindSensor(sensorId)
            if (response.isSuccessful && response.body()?.code == 0) {
                emit(Result.Success(Unit))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun getEnvironmentCurve(plantId: String, dateRange: String = "7d"): Flow<Result<EnvironmentCurveResponse>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.getEnvironmentCurve(plantId, dateRange)
            if (response.isSuccessful && response.body()?.code == 0) {
                response.body()?.data?.let {
                    emit(Result.Success(it))
                } ?: emit(Result.Error(-1, "No data available"))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }
}

@Singleton
class IrrigationRepository @Inject constructor(
    private val apiService: ApiService
) {
    fun getTasks(plantId: String? = null, status: String? = null): Flow<Result<List<IrrigationTask>>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.getIrrigationTasks(plantId, status)
            if (response.isSuccessful && response.body()?.code == 0) {
                emit(Result.Success(response.body()?.data ?: emptyList()))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun createTask(request: CreateIrrigationTaskRequest): Flow<Result<IrrigationTask>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.createIrrigationTask(request)
            if (response.isSuccessful && response.body()?.code == 0) {
                response.body()?.data?.let {
                    emit(Result.Success(it))
                } ?: emit(Result.Error(-1, "Failed to create task"))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun cancelTask(taskId: String): Flow<Result<Unit>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.cancelIrrigationTask(taskId)
            if (response.isSuccessful && response.body()?.code == 0) {
                emit(Result.Success(Unit))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun getAutoRules(plantId: String? = null): Flow<Result<List<IrrigationAutoRule>>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.getAutoRules(plantId)
            if (response.isSuccessful && response.body()?.code == 0) {
                emit(Result.Success(response.body()?.data ?: emptyList()))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun createAutoRule(request: CreateAutoRuleRequest): Flow<Result<IrrigationAutoRule>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.createAutoRule(request)
            if (response.isSuccessful && response.body()?.code == 0) {
                response.body()?.data?.let {
                    emit(Result.Success(it))
                } ?: emit(Result.Error(-1, "Failed to create rule"))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun deleteAutoRule(ruleId: String): Flow<Result<Unit>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.deleteAutoRule(ruleId)
            if (response.isSuccessful && response.body()?.code == 0) {
                emit(Result.Success(Unit))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun getRecords(plantId: String? = null, page: Int = 1): Flow<Result<List<IrrigationRecord>>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.getIrrigationRecords(plantId, page)
            if (response.isSuccessful && response.body()?.code == 0) {
                emit(Result.Success(response.body()?.data ?: emptyList()))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }
}

@Singleton
class FertilizationRepository @Inject constructor(
    private val apiService: ApiService
) {
    fun getPlans(plantId: String? = null, status: String? = null): Flow<Result<List<FertilizationPlan>>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.getFertilizationPlans(plantId, status)
            if (response.isSuccessful && response.body()?.code == 0) {
                emit(Result.Success(response.body()?.data ?: emptyList()))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun createPlan(request: CreateFertilizationPlanRequest): Flow<Result<FertilizationPlan>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.createFertilizationPlan(request)
            if (response.isSuccessful && response.body()?.code == 0) {
                response.body()?.data?.let {
                    emit(Result.Success(it))
                } ?: emit(Result.Error(-1, "Failed to create plan"))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun deletePlan(planId: String): Flow<Result<Unit>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.deleteFertilizationPlan(planId)
            if (response.isSuccessful && response.body()?.code == 0) {
                emit(Result.Success(Unit))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun getRecords(plantId: String? = null, page: Int = 1): Flow<Result<List<FertilizationRecord>>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.getFertilizationRecords(plantId, page)
            if (response.isSuccessful && response.body()?.code == 0) {
                emit(Result.Success(response.body()?.data ?: emptyList()))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun createRecord(request: CreateFertilizationRecordRequest): Flow<Result<FertilizationRecord>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.createFertilizationRecord(request)
            if (response.isSuccessful && response.body()?.code == 0) {
                response.body()?.data?.let {
                    emit(Result.Success(it))
                } ?: emit(Result.Error(-1, "Failed to create record"))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun getFertilizers(): Flow<Result<List<Fertilizer>>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.getFertilizers()
            if (response.isSuccessful && response.body()?.code == 0) {
                emit(Result.Success(response.body()?.data ?: emptyList()))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun getAISuggestion(plantId: String): Flow<Result<List<AISuggestion>>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.getAISuggestion(plantId)
            if (response.isSuccessful && response.body()?.code == 0) {
                emit(Result.Success(response.body()?.data ?: emptyList()))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun getCalendar(startDate: String, endDate: String): Flow<Result<List<FertilizationCalendar>>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.getFertilizationCalendar(startDate, endDate)
            if (response.isSuccessful && response.body()?.code == 0) {
                emit(Result.Success(response.body()?.data ?: emptyList()))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }
}

@Singleton
class AlertRepository @Inject constructor(
    private val apiService: ApiService
) {
    fun getAlerts(
        plantId: String? = null,
        isRead: Boolean? = null,
        isResolved: Boolean? = null,
        page: Int = 1
    ): Flow<Result<List<Alert>>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.getAlerts(plantId, isRead, isResolved, page)
            if (response.isSuccessful && response.body()?.code == 0) {
                emit(Result.Success(response.body()?.data ?: emptyList()))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun acknowledgeAlert(alertId: String): Flow<Result<Unit>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.acknowledgeAlert(alertId)
            if (response.isSuccessful && response.body()?.code == 0) {
                emit(Result.Success(Unit))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun resolveAlert(alertId: String): Flow<Result<Unit>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.resolveAlert(alertId)
            if (response.isSuccessful && response.body()?.code == 0) {
                emit(Result.Success(Unit))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun getUnreadCount(): Flow<Result<UnreadCount>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.getUnreadCount()
            if (response.isSuccessful && response.body()?.code == 0) {
                response.body()?.data?.let {
                    emit(Result.Success(it))
                } ?: emit(Result.Error(-1, "No data"))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }
}

@Singleton
class AuthRepository @Inject constructor(
    private val apiService: ApiService
) {
    fun login(email: String, password: String): Flow<Result<AuthResponse>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.login(LoginRequest(email, password))
            if (response.isSuccessful && response.body()?.code == 0) {
                response.body()?.data?.let {
                    emit(Result.Success(it))
                } ?: emit(Result.Error(-1, "Login failed"))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun register(email: String, password: String, nickname: String): Flow<Result<AuthResponse>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.register(RegisterRequest(email, password, nickname))
            if (response.isSuccessful && response.body()?.code == 0) {
                response.body()?.data?.let {
                    emit(Result.Success(it))
                } ?: emit(Result.Error(-1, "Registration failed"))
            } else {
                val error = response.body()
                emit(Result.Error(error?.code ?: -1, error?.message ?: "Unknown error"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }

    fun logout(): Flow<Result<Unit>> = flow {
        emit(Result.Loading)
        try {
            val response = apiService.logout()
            if (response.isSuccessful && response.body()?.code == 0) {
                emit(Result.Success(Unit))
            } else {
                emit(Result.Error(-1, "Logout failed"))
            }
        } catch (e: Exception) {
            emit(Result.Error(-1, e.message ?: "Network error"))
        }
    }
}
