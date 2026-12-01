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
        versionCode = providers.environmentVariable("DEEN_VERSION_CODE").orNull?.toIntOrNull() ?: 5
        versionName = providers.environmentVariable("DEEN_VERSION_NAME").orNull ?: "0.2.0-recitation"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.webkit:webkit:1.12.1")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
}
