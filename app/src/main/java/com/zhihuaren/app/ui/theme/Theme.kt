package com.zhihuaren.app.ui.theme

import android.app.Activity
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat

private val LightColorScheme = lightColorScheme(
    primary = PrimaryGreen,
    onPrimary = CardWhite,
    primaryContainer = LightGreen,
    onPrimaryContainer = DarkGreen,
    secondary = SecondaryGreen,
    onSecondary = CardWhite,
    secondaryContainer = LightGreen,
    onSecondaryContainer = DarkGreen,
    tertiary = AccentOrange,
    onTertiary = TextPrimary,
    tertiaryContainer = AccentOrange,
    onTertiaryContainer = TextPrimary,
    error = Error,
    onError = CardWhite,
    errorContainer = Error,
    onErrorContainer = CardWhite,
    background = Background,
    onBackground = TextPrimary,
    surface = CardWhite,
    onSurface = TextPrimary,
    surfaceVariant = Background,
    onSurfaceVariant = TextSecondary,
    outline = Divider,
    outlineVariant = Divider
)

@Composable
fun ZhiHuRenTheme(
    content: @Composable () -> Unit
) {
    val colorScheme = LightColorScheme
    val view = LocalView.current

    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as Activity).window
            window.statusBarColor = PrimaryGreen.toArgb()
            WindowCompat.getInsetsController(window, view).isAppearanceLightStatusBars = false
        }
    }

    MaterialTheme(
        colorScheme = colorScheme,
        typography = Typography,
        content = content
    )
}
