package com.zhihuaren.app.ui.screens.home

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import com.zhihuaren.app.ui.components.*
import com.zhihuaren.app.ui.theme.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    onPlantClick: (String) -> Unit,
    onAddPlantClick: () -> Unit,
    viewModel: HomeViewModel = hiltViewModel()
) {
    val uiState by viewModel.uiState.collectAsState()

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text(
                            text = "知花人",
                            style = MaterialTheme.typography.headlineMedium,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = "智能植物养护",
                            style = MaterialTheme.typography.bodySmall,
                            color = TextSecondary
                        )
                    }
                },
                actions = {
                    IconButton(onClick = { /* Notifications */ }) {
                        BadgedBox(
                            badge = {
                                if (uiState.unreadAlertCount > 0) {
                                    Badge(containerColor = Error) {
                                        Text(
                                            text = if (uiState.unreadAlertCount > 99) "99+" else uiState.unreadAlertCount.toString()
                                        )
                                    }
                                }
                            }
                        ) {
                            Icon(
                                imageVector = Icons.Default.Notifications,
                                contentDescription = "通知"
                            )
                        }
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = Background
                )
            )
        },
        floatingActionButton = {
            FloatingActionButton(
                onClick = onAddPlantClick,
                containerColor = PrimaryGreen,
                contentColor = CardWhite
            ) {
                Icon(Icons.Default.Add, contentDescription = "添加植物")
            }
        }
    ) { paddingValues ->
        when {
            uiState.isLoading -> LoadingScreen(modifier = Modifier.padding(paddingValues))
            uiState.error != null -> ErrorScreen(
                message = uiState.error ?: "加载失败",
                onRetry = { viewModel.loadPlants() },
                modifier = Modifier.padding(paddingValues)
            )
            uiState.plants.isEmpty() -> EmptyState(
                icon = Icons.Default.Grass,
                title = "还没有添加植物",
                message = "点击下方按钮添加您的第一株植物，开始智能养护之旅",
                actionText = "添加植物",
                onAction = onAddPlantClick,
                modifier = Modifier.padding(paddingValues)
            )
            else -> {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(paddingValues)
                        .background(Background)
                ) {
                    // Stats Overview
                    StatsOverview(
                        totalPlants = uiState.totalPlants,
                        healthyPlants = uiState.healthyPlants,
                        attentionPlants = uiState.attentionPlants,
                        modifier = Modifier.padding(16.dp)
                    )

                    // Plant Grid
                    LazyVerticalGrid(
                        columns = GridCells.Fixed(2),
                        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                        modifier = Modifier.fillMaxSize()
                    ) {
                        items(uiState.plants, key = { it.plantId }) { plant ->
                            PlantCard(
                                plant = plant,
                                onClick = { onPlantClick(plant.plantId) }
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun StatsOverview(
    totalPlants: Int,
    healthyPlants: Int,
    attentionPlants: Int,
    modifier: Modifier = Modifier
) {
    Row(
        modifier = modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        StatCard(
            title = "全部植物",
            value = totalPlants.toString(),
            icon = Icons.Default.Grass,
            color = PrimaryGreen,
            modifier = Modifier.weight(1f)
        )
        StatCard(
            title = "健康",
            value = healthyPlants.toString(),
            icon = Icons.Default.CheckCircle,
            color = Success,
            modifier = Modifier.weight(1f)
        )
        StatCard(
            title = "需关注",
            value = attentionPlants.toString(),
            icon = Icons.Default.Warning,
            color = Warning,
            modifier = Modifier.weight(1f)
        )
    }
}

@Composable
fun StatCard(
    title: String,
    value: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    color: androidx.compose.ui.graphics.Color,
    modifier: Modifier = Modifier
) {
    Card(
        modifier = modifier,
        shape = RoundedCornerShape(12.dp),
        colors = CardDefaults.cardColors(containerColor = CardWhite),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
    ) {
        Column(
            modifier = Modifier.padding(12.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Box(
                modifier = Modifier
                    .size(36.dp)
                    .clip(RoundedCornerShape(8.dp))
                    .background(color.copy(alpha = 0.1f)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = color,
                    modifier = Modifier.size(20.dp)
                )
            }
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = value,
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold,
                color = color
            )
            Text(
                text = title,
                style = MaterialTheme.typography.labelSmall,
                color = TextSecondary
            )
        }
    }
}
