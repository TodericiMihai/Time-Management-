package ro.rheinsystems.attendancekiosk

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Scaffold
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import ro.rheinsystems.attendancekiosk.data.ApiEnvironment
import ro.rheinsystems.attendancekiosk.ui.AppLocale
import ro.rheinsystems.attendancekiosk.ui.AttendanceScreen
import ro.rheinsystems.attendancekiosk.ui.AttendanceViewModel
import ro.rheinsystems.attendancekiosk.ui.LocalAppLocale
import ro.rheinsystems.attendancekiosk.ui.theme.AttendanceKioskTheme
import java.time.Duration
import java.time.LocalDateTime

class MainActivity : ComponentActivity() {
    private val vm: AttendanceViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        scheduleDailyRestarts()
        setContent {
            val darkThemeStored by vm.settings.darkTheme.collectAsState(initial = false)
            val localeStored by vm.settings.locale.collectAsState(initial = null)
            val environment by vm.settings.environment.collectAsState(initial = ApiEnvironment.LIVE)
            val locale = when (localeStored) {
                "en" -> AppLocale.En
                "ro" -> AppLocale.Ro
                else -> AppLocale.Ro
            }
            val scope = rememberCoroutineScope()

            AttendanceKioskTheme(darkTheme = darkThemeStored) {
                androidx.compose.runtime.CompositionLocalProvider(LocalAppLocale provides locale) {
                    Scaffold(modifier = Modifier.fillMaxSize()) { padding ->
                        androidx.compose.foundation.layout.Box(
                            Modifier.fillMaxSize().padding(padding),
                        ) {
                            AttendanceScreen(
                                vm = vm,
                                locale = locale,
                                darkTheme = darkThemeStored,
                                environment = environment,
                                onToggleLocale = {
                                    scope.launch {
                                        vm.settings.setLocale(
                                            if (locale == AppLocale.Ro) "en" else "ro",
                                        )
                                    }
                                },
                                onToggleTheme = {
                                    scope.launch { vm.settings.setDarkTheme(!darkThemeStored) }
                                },
                                onChooseEnvironment = { env -> vm.setEnvironment(env) },
                            )
                        }
                    }
                }
            }
        }
    }

    /**
     * Kiosk hygiene: recreate the Activity at 05:00 and 22:00 local time so
     * any stale UI state, leaked dialogs, or long-lived coroutines are reset.
     * The scheduler re-runs on every recreate() via onCreate().
     */
    private fun scheduleDailyRestarts() {
        lifecycleScope.launch {
            val now = LocalDateTime.now()
            val next = nextRestartAt(now)
            val delayMs = Duration.between(now, next).toMillis().coerceAtLeast(1_000L)
            delay(delayMs)
            recreate()
        }
    }
}
