package ro.rheinsystems.attendancekiosk.data

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import ro.rheinsystems.attendancekiosk.BuildConfig

private val Context.dataStore by preferencesDataStore(name = "attendance-settings")

enum class ApiEnvironment { LIVE, TEST }

class SettingsStore(private val context: Context) {
    private val darkKey = booleanPreferencesKey("dark_theme")
    private val localeKey = stringPreferencesKey("locale")
    private val envKey = stringPreferencesKey("api_env")

    val darkTheme: Flow<Boolean> = context.dataStore.data.map { it[darkKey] ?: false }

    /** "en" or "ro". Null = follow device. */
    val locale: Flow<String?> = context.dataStore.data.map { it[localeKey] }

    /**
     * Which API environment the app currently targets.
     * Default differs by build type: debug → TEST (so dev tablets don't hit prod),
     * release → LIVE. The user can flip at runtime via the header button.
     */
    val environment: Flow<ApiEnvironment> = context.dataStore.data.map { prefs ->
        when (prefs[envKey]) {
            "TEST" -> ApiEnvironment.TEST
            "LIVE" -> ApiEnvironment.LIVE
            else -> if (BuildConfig.DEBUG) ApiEnvironment.TEST else ApiEnvironment.LIVE
        }
    }

    suspend fun setDarkTheme(value: Boolean) {
        context.dataStore.edit { it[darkKey] = value }
    }

    suspend fun setLocale(value: String) {
        context.dataStore.edit { it[localeKey] = value }
    }

    suspend fun setEnvironment(value: ApiEnvironment) {
        context.dataStore.edit { it[envKey] = value.name }
    }
}
