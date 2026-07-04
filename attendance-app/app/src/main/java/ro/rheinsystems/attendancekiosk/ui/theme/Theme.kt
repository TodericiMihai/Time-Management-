package ro.rheinsystems.attendancekiosk.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable

private val DarkColorScheme = darkColorScheme(
    primary = Magenta,
    onPrimary = BaseDarkText,
    secondary = MagentaLight,
    background = BaseDarkBg,
    onBackground = BaseDarkText,
    surface = BaseDarkSurface,
    onSurface = BaseDarkText,
    surfaceVariant = BaseDarkSurface,
    onSurfaceVariant = BaseDarkText,
    outline = BaseDarkBorder,
)

private val LightColorScheme = lightColorScheme(
    primary = Magenta,
    onPrimary = BaseLightSurface,
    secondary = MagentaDark,
    background = BaseLightBg,
    onBackground = BaseLightText,
    surface = BaseLightSurface,
    onSurface = BaseLightText,
    surfaceVariant = BaseLightSurface,
    onSurfaceVariant = BaseLightText,
    outline = BaseLightBorder,
)

@Composable
fun AttendanceKioskTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit,
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColorScheme else LightColorScheme,
        typography = Typography,
        content = content,
    )
}
