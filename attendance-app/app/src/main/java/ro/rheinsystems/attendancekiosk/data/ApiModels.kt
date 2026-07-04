package ro.rheinsystems.attendancekiosk.data

import com.squareup.moshi.Json
import com.squareup.moshi.JsonClass

@JsonClass(generateAdapter = true)
data class EmployeeAttendanceStatus(
    @Json(name = "userId") val userId: Int,
    @Json(name = "displayName") val displayName: String,
    @Json(name = "isSignedIn") val isSignedIn: Boolean,
    @Json(name = "activeAttendanceId") val activeAttendanceId: Int?,
    @Json(name = "signedInAt") val signedInAt: String?,
)

@JsonClass(generateAdapter = true)
data class TabletAttendanceRecord(
    val id: Int,
    val userId: Int,
    val userName: String,
    val startTime: String,
    val endTime: String?,
    val observations: String?,
    val signInObservations: String?,
)

@JsonClass(generateAdapter = true)
data class SignInRequest(
    val customStartTime: String? = null,
    val signInObservations: String? = null,
)

@JsonClass(generateAdapter = true)
data class SignOutRequest(
    val observations: String? = null,
    val customEndTime: String? = null,
)

@JsonClass(generateAdapter = true)
data class ApiError(
    val error: String?,
)
