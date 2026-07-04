package ro.rheinsystems.attendancekiosk.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import ro.rheinsystems.attendancekiosk.data.ApiEnvironment
import ro.rheinsystems.attendancekiosk.data.AttendanceApi
import ro.rheinsystems.attendancekiosk.data.EmployeeAttendanceStatus
import ro.rheinsystems.attendancekiosk.data.NetworkModule
import ro.rheinsystems.attendancekiosk.data.SettingsStore
import ro.rheinsystems.attendancekiosk.data.SignInRequest
import ro.rheinsystems.attendancekiosk.data.SignOutRequest
import ro.rheinsystems.attendancekiosk.data.toFriendlyMessage

data class AttendanceUiState(
    val loading: Boolean = true,
    val employees: List<EmployeeAttendanceStatus> = emptyList(),
    val error: String? = null,
    val submitting: Boolean = false,
)

class AttendanceViewModel(app: Application) : AndroidViewModel(app) {
    val settings = SettingsStore(app)

    private val _state = MutableStateFlow(AttendanceUiState())
    val state: StateFlow<AttendanceUiState> = _state.asStateFlow()

    private var pollJob: Job? = null

    init {
        viewModelScope.launch {
            // Re-fetch whenever the user flips the environment toggle
            settings.environment.collect {
                refresh()
            }
        }
        startPolling()
    }

    private suspend fun currentApi(): AttendanceApi =
        NetworkModule.apiFor(settings.environment.first())

    private fun startPolling() {
        pollJob?.cancel()
        pollJob = viewModelScope.launch {
            while (true) {
                delay(30_000)
                refresh(showLoading = false)
            }
        }
    }

    fun refresh(showLoading: Boolean = true) {
        viewModelScope.launch {
            if (showLoading) _state.update { it.copy(loading = true) }
            runCatching { withContext(Dispatchers.IO) { currentApi().getEmployees() } }
                .onSuccess { list ->
                    _state.update { it.copy(loading = false, employees = list, error = null) }
                }
                .onFailure { t ->
                    _state.update { it.copy(loading = false, error = t.toFriendlyMessage()) }
                }
        }
    }

    fun clearError() = _state.update { it.copy(error = null) }

    suspend fun signIn(userId: Int, customStartIso: String?, motive: String?): Boolean {
        _state.update { it.copy(submitting = true) }
        return runCatching {
            withContext(Dispatchers.IO) {
                currentApi().signIn(
                    userId,
                    SignInRequest(customStartTime = customStartIso, signInObservations = motive),
                )
            }
        }
            .onSuccess { refresh(showLoading = false) }
            .onFailure { t -> _state.update { it.copy(error = t.toFriendlyMessage()) } }
            .also { _state.update { it.copy(submitting = false) } }
            .isSuccess
    }

    suspend fun signOut(
        attendanceId: Int,
        customEndIso: String?,
        observations: String?,
    ): Boolean {
        _state.update { it.copy(submitting = true) }
        return runCatching {
            withContext(Dispatchers.IO) {
                currentApi().signOut(
                    attendanceId,
                    SignOutRequest(observations = observations, customEndTime = customEndIso),
                )
            }
        }
            .onSuccess { refresh(showLoading = false) }
            .onFailure { t -> _state.update { it.copy(error = t.toFriendlyMessage()) } }
            .also { _state.update { it.copy(submitting = false) } }
            .isSuccess
    }

    fun setEnvironment(env: ApiEnvironment) {
        viewModelScope.launch { settings.setEnvironment(env) }
    }
}
