plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.deenone.prayers"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.deenone.prayers"
        minSdk = 26
        targetSdk = 35
        versionCode = providers.environmentVariable("DEEN_VERSION_CODE").orNull?.toIntOrNull() ?: 4
        versionName = providers.environmentVariable("DEEN_VERSION_NAME").orNull ?: "0.1.3-dev"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation("androidx.media3:media3-exoplayer:1.5.1")
    implementation("androidx.media3:media3-session:1.5.1")
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.webkit:webkit:1.12.1")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
}
