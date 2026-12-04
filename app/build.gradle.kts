plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "org.sudokulab.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "org.sudokulab.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 65
        versionName = "6.4.0-rc2"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.webkit:webkit:1.18.0")
}
