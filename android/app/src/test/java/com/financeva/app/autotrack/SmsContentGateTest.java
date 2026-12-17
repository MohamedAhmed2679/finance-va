package com.financeva.app.autotrack;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class SmsContentGateTest {
    @Test public void dropsRecognisedCodesEvenWhenAnAmountAppears() {
        assertTrue(SmsContentGate.shouldDrop("Your verification code is 482913"));
        assertTrue(SmsContentGate.shouldDrop("Use OTP 482913 to approve the USD 25.00 payment"));
        assertTrue(SmsContentGate.shouldDrop("Security\u00a0code: 482913"));
        assertTrue(SmsContentGate.shouldDrop("Your code is: ٤٨٢٩١٣"));
        assertTrue(SmsContentGate.shouldDrop("Your one‑time passcode is 482913"));
        assertTrue(SmsContentGate.shouldDrop("رَمْزُ التّحَقّق ٤٨٢٩١٣ لشراء بقيمة ١٢٣ جنيه"));
        assertTrue(SmsContentGate.shouldDrop("كود التفعيل: 482913"));
        assertTrue(SmsContentGate.shouldDrop("Confidential: don’t share 482913"));
        assertTrue(SmsContentGate.shouldDrop("Your verifi" + "cation code is 482913"));
    }

    @Test public void preservesFinancialAlertsAndNumbersThatAreNotCodes() {
        assertFalse(SmsContentGate.shouldDrop("Purchase of USD 25.00 at Starbucks with card ending 1234."));
        assertFalse(SmsContentGate.shouldDrop("USD 25.00 refunded. Reference code 482913."));
        assertFalse(SmsContentGate.shouldDrop("تم خصم ٣٥٠ جنيه من بطاقتك المنتهية بـ ١٢٣٤"));
        assertFalse(SmsContentGate.shouldDrop("Transfer of EGP 300.00 received, reference 482913"));
    }

    @Test public void dropsMissingOrBlankBodies() {
        assertTrue(SmsContentGate.shouldDrop(null));
        assertTrue(SmsContentGate.shouldDrop("  "));
        assertTrue(SmsContentGate.shouldDrop("\u200f"));
    }
}
