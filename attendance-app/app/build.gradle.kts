import java.util.Properties

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.compose)
}

val localProps = Properties().apply {
    val f = rootProject.file("local.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}
val defaultApiUrl = "http://10.0.2.2:5001/api"

// Environment variables win over local.properties so the CI pipeline can inject
// URLs + the kiosk secret without touching source.
fun configValue(name: String): String? =
    System.getenv(name)?.takeIf { it.isNotBlank() }
        ?: localProps.getProperty(name)?.takeIf { it.isNotBlank() }

val apiBaseUrlTest: String = configValue("API_BASE_URL_TEST")
    ?: configValue("API_BASE_URL")
    ?: defaultApiUrl
val apiBaseUrlLive: String = configValue("API_BASE_URL_LIVE")
    ?: configValue("API_BASE_URL")
    ?: defaultApiUrl
val kioskApiKey: String = configValue("KIOSK_API_KEY") ?: ""

// Release signing: reads from keystore.properties (gitignored).
// Falls back to debug signing if keystore.properties is absent so CI/dev
// builds still succeed.
val keystoreProps = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}

android {
    namespace = "ro.rheinsystems.attendancekiosk"
    compileSdk {
        version = release(36) {
            minorApiLevel = 1
        }
    }

    defaultConfig {
        applicationId = "ro.rheinsystems.attendancekiosk"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"

        buildConfigField("String", "API_BASE_URL_TEST", "\"$apiBaseUrlTest\"")
        buildConfigField("String", "API_BASE_URL_LIVE", "\"$apiBaseUrlLive\"")
        buildConfigField("String", "KIOSK_API_KEY", "\"$kioskApiKey\"")
    }

    signingConfigs {
        create("release") {
            val storeFilePath = keystoreProps.getProperty("storeFile")
            if (!storeFilePath.isNullOrBlank()) {
                storeFile = rootProject.file(storeFilePath)
                storePassword = keystoreProps.getProperty("storePassword")
                keyAlias = keystoreProps.getProperty("keyAlias")
                keyPassword = keystoreProps.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfig = if (keystoreProps.getProperty("storeFile").isNullOrBlank()) {
                signingConfigs.getByName("debug")
            } else {
                signingConfigs.getByName("release")
            }
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }
    buildFeatures {
        compose = true
        buildConfig = true
    }
}

// Fail the release build early if URLs or the kiosk key were not overridden.
// Prevents shipping an APK that points at the emulator-localhost stub or that
// talks to the deployed API without the shared secret.
gradle.taskGraph.whenReady {
    val buildingRelease = allTasks.any {
        it.name.contains("Release", ignoreCase = true)
                && !it.name.contains("test", ignoreCase = true)
    }
    if (buildingRelease) {
        val problems = buildList {
            if (apiBaseUrlLive == defaultApiUrl) add("API_BASE_URL_LIVE is still the localhost default")
            if (apiBaseUrlTest == defaultApiUrl) add("API_BASE_URL_TEST is still the localhost default")
            if (kioskApiKey.isBlank()) add("KIOSK_API_KEY is empty")
        }
        if (problems.isNotEmpty()) {
            error(
                "Cannot assemble a release build:\n - " + problems.joinToString("\n - ") +
                        "\nSet these in local.properties or as environment variables (API_BASE_URL_TEST, API_BASE_URL_LIVE, KIOSK_API_KEY) before running assembleRelease."
            )
        }
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.appcompat)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.activity.compose)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.graphics)
    implementation(libs.androidx.compose.ui.tooling.preview)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.material.icons.extended)

    implementation(libs.kotlinx.coroutines.android)
    implementation(libs.androidx.datastore.preferences)

    implementation(libs.retrofit)
    implementation(libs.retrofit.converter.moshi)
    implementation(libs.moshi)
    implementation(libs.moshi.kotlin)
    implementation(libs.moshi.adapters)
    implementation(libs.okhttp)
    implementation(libs.okhttp.logging)

    testImplementation(libs.junit)
    androidTestImplementation(libs.androidx.junit)
    androidTestImplementation(libs.androidx.espresso.core)
    androidTestImplementation(platform(libs.androidx.compose.bom))
    androidTestImplementation(libs.androidx.compose.ui.test.junit4)
    debugImplementation(libs.androidx.compose.ui.tooling)
    debugImplementation(libs.androidx.compose.ui.test.manifest)
}
