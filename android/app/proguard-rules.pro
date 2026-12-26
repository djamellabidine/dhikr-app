# Add project specific ProGuard rules here.
-keep class com.dhikr.app.** { *; }
-keepclassmembers class com.dhikr.app.** {
    @com.getcapacitor.PluginMethod <methods>;
    @com.getcapacitor.annotation.PermissionCallback <methods>;
    public *;
}
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod
