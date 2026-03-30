package com.zhihuaren.app.ui.screens.home

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.zhihuaren.app.data.model.Plant
import com.zhihuaren.app.data.model.UnreadCount
import com.zhihuaren.app.data.repository.AlertRepository
import com.zhihuaren.app.data.repository.PlantRepository
import com.zhihuaren.app.data.repository.Result
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import javax.inject.Inject

data class HomeUiState(
    val plants: List<Plant> = emptyList(),
    val isLoading: Boolean = false,
    val error: String? = null,
    val unreadAlertCount: Int = 0,
    val totalPlants: Int = 0,
    val healthyPlants: Int = 0,
    val attentionPlants: Int = 0
)

@HiltViewModel
class HomeViewModel @Inject constructor(
    private val plantRepository: PlantRepository,
    private val alertRepository: AlertRepository
) : ViewModel() {

    private val _uiState = MutableStateFlow(HomeUiState())
    val uiState: StateFlow<HomeUiState> = _uiState.asStateFlow()

    init {
        loadPlants()
        loadUnreadCount()
    }

    fun loadPlants() {
        viewModelScope.launch {
            plantRepository.getPlants()
                .collect { result ->
                    when (result) {
                        is Result.Loading -> {
                            _uiState.update { it.copy(isLoading = true, error = null) }
                        }
                        is Result.Success -> {
                            val plants = result.data
                            _uiState.update {
                                it.copy(
                                    plants = plants,
                                    isLoading = false,
                                    error = null,
                                    totalPlants = plants.size,
                                    healthyPlants = plants.count { p -> p.status.name == "HEALTHY" },
                                    attentionPlants = plants.count { p -> p.status.name in listOf("ATTENTION", "DANGER") }
                                )
                            }
                        }
                        is Result.Error -> {
                            _uiState.update {
                                it.copy(
                                    isLoading = false,
                                    error = result.message
                                )
                            }
                        }
                    }
                }
        }
    }

    fun loadUnreadCount() {
        viewModelScope.launch {
            alertRepository.getUnreadCount()
                .collect { result ->
                    if (result is Result.Success) {
                        _uiState.update {
                            it.copy(unreadAlertCount = result.data.total)
                        }
                    }
                }
        }
    }

    fun refresh() {
        loadPlants()
        loadUnreadCount()
    }
}
