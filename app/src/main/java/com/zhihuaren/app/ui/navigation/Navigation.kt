package com.zhihuaren.app.ui.navigation

import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.*
import androidx.navigation.navArgument
import com.zhihuaren.app.ui.screens.alerts.AlertsScreen
import com.zhihuaren.app.ui.screens.home.HomeScreen
import com.zhihuaren.app.ui.screens.irrigation.IrrigationScreen
import com.zhihuaren.app.ui.screens.fertilization.FertilizationScreen
import com.zhihuaren.app.ui.screens.settings.SettingsScreen
import com.zhihuaren.app.ui.screens.plant.PlantDetailScreen
import com.zhihuaren.app.ui.screens.plant.AddPlantScreen
import com.zhihuaren.app.ui.screens.plant.PlantEditScreen
import com.zhihuaren.app.ui.theme.PrimaryGreen
import com.zhihuaren.app.ui.theme.TextSecondary

sealed class Screen(val route: String) {
    data object Home : Screen("home")
    data object Irrigation : Screen("irrigation")
    data object Fertilization : Screen("fertilization")
    data object Settings : Screen("settings")
    data object Alerts : Screen("alerts")
    data object PlantDetail : Screen("plant/{plantId}") {
        fun createRoute(plantId: String) = "plant/$plantId"
    }
    data object AddPlant : Screen("plant/add")
    data object EditPlant : Screen("plant/{plantId}/edit") {
        fun createRoute(plantId: String) = "plant/$plantId/edit"
    }
    data object SensorDetail : Screen("sensor/{sensorId}") {
        fun createRoute(sensorId: String) = "sensor/$sensorId"
    }
    data object IrrigationControl : Screen("irrigation/{plantId}") {
        fun createRoute(plantId: String) = "irrigation/$plantId"
    }
    data object Diagnosis : Screen("diagnosis/{plantId}") {
        fun createRoute(plantId: String) = "diagnosis/$plantId"
    }
}

data class BottomNavItem(
    val route: String,
    val title: String,
    val selectedIcon: ImageVector,
    val unselectedIcon: ImageVector
)

val bottomNavItems = listOf(
    BottomNavItem(
        route = Screen.Home.route,
        title = "首页",
        selectedIcon = Icons.Filled.Home,
        unselectedIcon = Icons.Outlined.Home
    ),
    BottomNavItem(
        route = Screen.Irrigation.route,
        title = "灌溉",
        selectedIcon = Icons.Filled.WaterDrop,
        unselectedIcon = Icons.Outlined.WaterDrop
    ),
    BottomNavItem(
        route = Screen.Fertilization.route,
        title = "施肥",
        selectedIcon = Icons.Filled.Grass,
        unselectedIcon = Icons.Outlined.Grass
    ),
    BottomNavItem(
        route = Screen.Alerts.route,
        title = "预警",
        selectedIcon = Icons.Filled.Notifications,
        unselectedIcon = Icons.Outlined.Notifications
    ),
    BottomNavItem(
        route = Screen.Settings.route,
        title = "设置",
        selectedIcon = Icons.Filled.Settings,
        unselectedIcon = Icons.Outlined.Settings
    )
)

@Composable
fun AppNavigation(
    navController: NavHostController = rememberNavController()
) {
    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStackEntry?.destination?.route

    val showBottomBar = currentRoute in bottomNavItems.map { it.route }

    Scaffold(
        bottomBar = {
            if (showBottomBar) {
                NavigationBar(
                    containerColor = MaterialTheme.colorScheme.surface
                ) {
                    bottomNavItems.forEach { item ->
                        val selected = currentRoute == item.route
                        NavigationBarItem(
                            icon = {
                                Icon(
                                    imageVector = if (selected) item.selectedIcon else item.unselectedIcon,
                                    contentDescription = item.title
                                )
                            },
                            label = { Text(item.title) },
                            selected = selected,
                            onClick = {
                                if (currentRoute != item.route) {
                                    navController.navigate(item.route) {
                                        popUpTo(Screen.Home.route) {
                                            saveState = true
                                        }
                                        launchSingleTop = true
                                        restoreState = true
                                    }
                                }
                            },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = PrimaryGreen,
                                selectedTextColor = PrimaryGreen,
                                unselectedIconColor = TextSecondary,
                                unselectedTextColor = TextSecondary,
                                indicatorColor = PrimaryGreen.copy(alpha = 0.1f)
                            )
                        )
                    }
                }
            }
        }
    ) { paddingValues ->
        NavHost(
            navController = navController,
            startDestination = Screen.Home.route,
            modifier = Modifier.padding(paddingValues)
        ) {
            composable(Screen.Home.route) {
                HomeScreen(
                    onPlantClick = { plantId ->
                        navController.navigate(Screen.PlantDetail.createRoute(plantId))
                    },
                    onAddPlantClick = {
                        navController.navigate(Screen.AddPlant.route)
                    }
                )
            }

            composable(Screen.Irrigation.route) {
                IrrigationScreen(
                    onPlantClick = { plantId ->
                        navController.navigate(Screen.PlantDetail.createRoute(plantId))
                    }
                )
            }

            composable(Screen.Fertilization.route) {
                FertilizationScreen(
                    onPlantClick = { plantId ->
                        navController.navigate(Screen.PlantDetail.createRoute(plantId))
                    }
                )
            }

            composable(Screen.Alerts.route) {
                AlertsScreen()
            }

            composable(Screen.Settings.route) {
                SettingsScreen()
            }

            composable(
                route = Screen.PlantDetail.route,
                arguments = listOf(navArgument("plantId") { type = NavType.StringType })
            ) { backStackEntry ->
                val plantId = backStackEntry.arguments?.getString("plantId") ?: return@composable
                PlantDetailScreen(
                    plantId = plantId,
                    onBack = { navController.popBackStack() },
                    onEditClick = { navController.navigate(Screen.EditPlant.createRoute(plantId)) },
                    onIrrigationClick = { navController.navigate(Screen.IrrigationControl.createRoute(plantId)) },
                    onDiagnosisClick = { navController.navigate(Screen.Diagnosis.createRoute(plantId)) }
                )
            }

            composable(Screen.AddPlant.route) {
                AddPlantScreen(
                    onBack = { navController.popBackStack() },
                    onPlantAdded = { plantId ->
                        navController.popBackStack()
                        navController.navigate(Screen.PlantDetail.createRoute(plantId))
                    }
                )
            }

            composable(
                route = Screen.EditPlant.route,
                arguments = listOf(navArgument("plantId") { type = NavType.StringType })
            ) { backStackEntry ->
                val plantId = backStackEntry.arguments?.getString("plantId") ?: return@composable
                PlantEditScreen(
                    plantId = plantId,
                    onBack = { navController.popBackStack() },
                    onSaved = { navController.popBackStack() },
                    onDeleted = {
                        navController.popBackStack(Screen.Home.route, inclusive = false)
                    }
                )
            }
        }
    }
}
