plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.deenone.prayers"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.deenone.prayers"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        minSdk = 26
        targetSdk = 36
        versionCode = providers.environmentVariable("DEEN_VERSION_CODE").orNull?.toIntOrNull() ?: 4
        versionName = providers.environmentVariable("DEEN_VERSION_NAME").orNull ?: "0.1.3-dev"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

kotlin {
    compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) }
}

dependencies {
    implementation("androidx.media3:media3-exoplayer:1.5.1")
    implementation("androidx.media3:media3-session:1.5.1")
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.webkit:webkit:1.12.1")
    androidTestImplementation("androidx.test:runner:1.6.2")
    androidTestImplementation("androidx.test.ext:junit:1.2.1")
    androidTestImplementation("androidx.test:core-ktx:1.6.1")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
}

// Package this commit's lightweight shell. Large Tilawa models keep their existing
// verified network/offline-cache path; no microphone/runtime replacement.
val bundleWebShell by tasks.registering(Sync::class) {
    from(rootProject.projectDir.parentFile) {
        include("*.html", "*.css", "*.js", "*.mjs", "*.webmanifest", "*.svg", "noor-opening.webp")
        include("privacy/progress-backup.mjs", "privacy/quran-progress.mjs", "privacy/quran-backup-ui.mjs", "vendor/supabase/supabase.mjs", "data/*.json")
        // Only the reviewed client graph, never server, SQL or disconnected previews.
        include("community/feed-client.mjs", "community/feed-view.mjs", "community/contract.mjs", "community/video-link.mjs")
        include("community/video-mount-controller.mjs", "community/video-player.mjs", "community/video-frame.mjs", "community/meta-reader-frame.mjs")
        include("community/video-services.mjs", "community/video-resolution-client.mjs", "community/meta-render-client.mjs")
        include("vendor/tilawa/v251/tilawa.mjs", "vendor/tilawa/v251/tilawa.mjs.LEGAL.txt", "vendor/tilawa/v251/assets/**", "vendor/tilawa/v251/licenses/**", "vendor/tilawa/v251/runtime/ort-wasm-simd-threaded.jsep.mjs", "vendor/tilawa/v251/runtime/ort-wasm-simd-threaded.jsep.wasm")
        exclude("service-worker.js")
    }
    from(rootProject.projectDir.parentFile.resolve("service-worker.js"))
    into(layout.buildDirectory.dir("generated/deenAssets/web"))
}
android.sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("generated/deenAssets"))
tasks.named("preBuild").configure { dependsOn(bundleWebShell) }
