import { afterEach, describe, expect, it, vi } from 'vitest';

const native = vi.hoisted(() => ({
    listeners: new Map<string, () => Promise<void>>(),
    drain: vi.fn(),
    cleanup: undefined as undefined | (() => void),
}));

vi.mock('react', () => ({
    useEffect: (setup: () => () => void) => { native.cleanup = setup(); },
}));
vi.mock('react-hot-toast', () => ({ default: vi.fn() }));
vi.mock('@capacitor/core', () => ({
    Capacitor: { isNativePlatform: () => true, isPluginAvailable: () => true },
}));
vi.mock('@capacitor/app', () => ({
    App: { addListener: async () => ({ remove: vi.fn() }) },
}));
vi.mock('../../src/i18n/translations', () => ({ tx: (s: string) => s }));
vi.mock('../../src/store/useStore', () => ({
    useStore: Object.assign(() => true, { getState: () => ({ activeWorkspaceId: null }) }),
}));
vi.mock('../../src/autotrack/native', () => ({
    platform: () => 'android',
    ZayloSms: {
        getSharedText: async () => ({ text: '' }),
        addListener: async (name: string, cb: () => Promise<void>) => {
            native.listeners.set(name, cb);
            return { remove: () => native.listeners.delete(name) };
        },
    },
}));
vi.mock('../../src/autotrack/runner', () => ({ drainAndroid: native.drain }));

import { AUTOTRACK_ITEMS_CHANGED, useAutoTrackDevice } from '../../src/autotrack/useAutoTrackDevice';

afterEach(() => {
    native.cleanup?.();
    native.drain.mockReset();
    vi.unstubAllGlobals();
});

describe('Android AutoTrack list invalidation', () => {
    it('notifies an already mounted view after an SMS is saved, not for an ignored code or duplicate', async () => {
        const target = new EventTarget();
        vi.stubGlobal('window', target);
        const refresh = vi.fn();
        target.addEventListener(AUTOTRACK_ITEMS_CHANGED, refresh);
        native.drain.mockResolvedValue([]);
        useAutoTrackDevice(vi.fn());
        await vi.waitFor(() => expect(native.drain).toHaveBeenCalled());

        const receive = native.listeners.get('smsReceived')!;
        native.drain.mockResolvedValueOnce([{ outcome: 'stored', draft: { status: 'needs_review' } }]);
        await receive();
        expect(refresh).toHaveBeenCalledTimes(1);

        native.drain.mockResolvedValueOnce([{ outcome: 'not_financial' }, { outcome: 'duplicate' }]);
        await receive();
        expect(refresh).toHaveBeenCalledTimes(1);

        native.drain.mockResolvedValueOnce([{ outcome: 'queued' }]);
        await receive();
        expect(refresh).toHaveBeenCalledTimes(2);
    });
});
