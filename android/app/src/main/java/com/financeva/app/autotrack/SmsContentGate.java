package com.financeva.app.autotrack;

import java.text.Normalizer;
import java.util.regex.Pattern;

/** Local-only privacy gate for both SMS entry points, before storage or the Capacitor bridge. */
final class SmsContentGate {
    // Keep the shared English/Arabic cues in sync with the parser's secondary OTP check.
    private static final Pattern VERIFICATION = Pattern.compile(
            "\\b(?:otp|one[\\s\\p{Pd}]*time|verification[\\s\\p{Pd}]+code|"
            + "security[\\s\\p{Pd}]+code|pass[\\s\\p{Pd}]*code|pin[\\s\\p{Pd}]+code|"
            + "activation[\\s\\p{Pd}]+code|authentication[\\s\\p{Pd}]+code|"
            + "(?:login|log[\\s\\p{Pd}]+in|sign[\\s\\p{Pd}]+in)[\\s\\p{Pd}]+code|"
            + "do\\s+not\\s+share|don['’]t\\s+share)\\b"
            + "|\\byour\\s+code(?:\\s+is)?[\\s:#=-]*\\p{Nd}{3,10}(?!\\p{Nd})"
            + "|كود\\s+(?:التفعيل|التحقق|الأمان|الامان|الدخول)"
            + "|رمز\\s+(?:التفعيل|التحقق|الأمان|الامان|الدخول)"
            + "|كلمة\\s+المرور\\s+لمرة\\s+واحدة|الرقم\\s+السري\\s+المؤقت|لا\\s+تشارك",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    private static final Pattern FORMATTING = Pattern.compile("[\\p{Cf}\\u0640\\u064B-\\u065F\\u0670]");

    private static final Pattern UNICODE_SPACE = Pattern.compile("[\\p{Z}]+");

    private SmsContentGate() {}

    static boolean shouldDrop(String body) {
        if (body == null || body.trim().isEmpty()) return true;
        String normalized = FORMATTING.matcher(Normalizer.normalize(body, Normalizer.Form.NFKC)).replaceAll("");
        String text = UNICODE_SPACE.matcher(normalized).replaceAll(" ");
        return text.trim().isEmpty() || VERIFICATION.matcher(text).find();
    }
}
