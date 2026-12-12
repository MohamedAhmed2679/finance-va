# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile

# ---- Zaylo ----
# Readable crash reports: keep file names and line numbers (Play maps the rest with the uploaded mapping file).
-keepattributes SourceFile,LineNumberTable,*Annotation*,Signature,InnerClasses,EnclosingMethod
-renamesourcefileattribute SourceFile

# Our Capacitor plugin (AutoTrack SMS) is found by name from JavaScript: keep it and its methods.
-keep class com.financeva.app.autotrack.ZayloSmsPlugin { *; }

# Anything exposed to the WebView through @JavascriptInterface (Capacitor's bridge and plugins).
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.getcapacitor.** { *; }
# Official Capacitor plugins (app, browser, filesystem, local notifications, share): keep whole,
# their receivers and stored notification payloads are read back by name.
-keep class com.capacitorjs.plugins.** { *; }
