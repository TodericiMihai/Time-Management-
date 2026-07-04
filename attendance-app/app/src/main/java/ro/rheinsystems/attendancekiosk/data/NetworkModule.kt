package ro.rheinsystems.attendancekiosk.data

import android.util.Log
import com.squareup.moshi.Moshi
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory
import okhttp3.Interceptor
import okhttp3.OkHttpClient
import okhttp3.Response
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.moshi.MoshiConverterFactory
import ro.rheinsystems.attendancekiosk.BuildConfig
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.TimeUnit

object NetworkModule {
    private val moshi: Moshi by lazy {
        Moshi.Builder()
            .add(KotlinJsonAdapterFactory())
            .build()
    }

    private val errorAdapter by lazy { moshi.adapter(ApiError::class.java) }

    /** Adds the kiosk shared secret on every request, if one is baked into the build. */
    private class ApiKeyInterceptor(private val key: String) : Interceptor {
        override fun intercept(chain: Interceptor.Chain): Response {
            val req = chain.request().newBuilder()
                .header("X-Kiosk-Api-Key", key)
                .build()
            return chain.proceed(req)
        }
    }

    private val client: OkHttpClient by lazy {
        val logging = HttpLoggingInterceptor().apply {
            level = if (BuildConfig.DEBUG) {
                HttpLoggingInterceptor.Level.BODY
            } else {
                HttpLoggingInterceptor.Level.NONE
            }
        }
        OkHttpClient.Builder()
            .apply {
                if (BuildConfig.KIOSK_API_KEY.isNotBlank()) {
                    // Debug-only length log so a key-length mismatch with the server
                    // shows up obviously in `adb logcat` (never logs the key itself).
                    if (BuildConfig.DEBUG) {
                        Log.d("NetworkModule", "Kiosk key length baked into APK: ${BuildConfig.KIOSK_API_KEY.length}")
                    }
                    addInterceptor(ApiKeyInterceptor(BuildConfig.KIOSK_API_KEY))
                }
            }
            .addInterceptor(logging)
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .build()
    }

    // Thread-safe: API calls happen from multiple coroutines/dispatchers.
    private val cache = ConcurrentHashMap<ApiEnvironment, AttendanceApi>()

    fun apiFor(env: ApiEnvironment): AttendanceApi = cache.getOrPut(env) {
        val raw = when (env) {
            ApiEnvironment.TEST -> BuildConfig.API_BASE_URL_TEST
            ApiEnvironment.LIVE -> BuildConfig.API_BASE_URL_LIVE
        }
        val baseUrl = if (raw.endsWith("/")) raw else "$raw/"
        Retrofit.Builder()
            .baseUrl(baseUrl)
            .client(client)
            .addConverterFactory(MoshiConverterFactory.create(moshi))
            .build()
            .create(AttendanceApi::class.java)
    }

    internal fun parseErrorBody(body: String?): String? = runCatching {
        if (body.isNullOrBlank()) null else errorAdapter.fromJson(body)?.error
    }.getOrNull()
}

fun Throwable.toFriendlyMessage(): String = when (this) {
    is retrofit2.HttpException -> {
        val body = response()?.errorBody()?.string()
        val parsed = NetworkModule.parseErrorBody(body)
        parsed ?: "Request failed: ${code()}"
    }
    is java.net.UnknownHostException -> "Network error: host unreachable"
    is java.net.SocketTimeoutException -> "Network timeout"
    else -> localizedMessage ?: "Unexpected error"
}
