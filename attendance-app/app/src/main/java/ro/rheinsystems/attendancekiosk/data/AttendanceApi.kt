package ro.rheinsystems.attendancekiosk.data

import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Path

interface AttendanceApi {
    @GET("tablet-attendance/employees")
    suspend fun getEmployees(): List<EmployeeAttendanceStatus>

    @POST("tablet-attendance/sign-in/{userId}")
    suspend fun signIn(
        @Path("userId") userId: Int,
        @Body body: SignInRequest,
    ): TabletAttendanceRecord

    @POST("tablet-attendance/sign-out/{attendanceId}")
    suspend fun signOut(
        @Path("attendanceId") attendanceId: Int,
        @Body body: SignOutRequest,
    ): TabletAttendanceRecord
}
