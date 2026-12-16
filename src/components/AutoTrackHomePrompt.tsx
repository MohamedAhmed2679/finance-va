/**
 * Home-screen invitation to AutoTrack on the Android app, until it has been set up on this device.
 * AutoTrack (bank and wallet SMS → draft records) is the reason the Android build asks for SMS,
 * so it should be one tap from Home, not only inside Transactions. Nothing is requested here:
 * the tap opens the AutoTrack page, whose setup shows the disclosure before Android's prompt.
 */
import { MessageSquareText } from 'lucide-react';
import { tx } from '../i18n/translations';
import { platform } from '../autotrack/native';
import { isSetUp } from '../autotrack/setup';
import { useStore } from '../store/useStore';

export default function AutoTrackHomePrompt({ onOpen }: { onOpen: () => void }) {
    const userId = useStore(s => s.user?.dbId || s.user?.id);
    if (platform() !== 'android' || isSetUp(userId)) return null;
    return (
        <div className="card mb-6 at-home" role="region" aria-labelledby="at-home-title">
            <div className="card-head">
                <div className="card-title" id="at-home-title"><MessageSquareText size={17} aria-hidden /> {tx('Log spending from your bank texts')}</div>
            </div>
            <p className="at-note">{tx('AutoTrack turns bank and wallet SMS alerts into expenses and income for you to confirm. Other messages and security codes are ignored.')}</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpen}>{tx('Set up AutoTrack')}</button>
        </div>
    );
}
