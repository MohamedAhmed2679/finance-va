/**
 * Banks and wallets whose SMS alerts AutoTrack reads. Everything else is ignored on the device.
 *
 * Sender IDs differ by carrier and change over time, so matching is by normalised name with
 * several spellings. Users can add a sender themselves (Settings → AutoTrack → Senders), by name,
 * short code or phone number; those are passed in as `extra`.
 *
 * NOTE: these spellings are based on publicly known brand names, not on a verified list of the
 * exact sender IDs each bank uses. Unknown senders are never auto-added (classify.ts).
 */
export type SenderKind = 'bank' | 'wallet' | 'card' | 'payments';
export interface SenderInfo { id: string; name: string; kind: SenderKind; currency: string; custom?: boolean }

const KNOWN: { id: string; name: string; kind: SenderKind; match: string[] }[] = [
    { id: 'nbe', name: 'National Bank of Egypt', kind: 'bank', match: ['nbe', 'nationalbank', 'albankalahly', 'ahly', 'nbeegypt', 'البنكالأهلي', 'البنكالاهلي'] },
    { id: 'banquemisr', name: 'Banque Misr', kind: 'bank', match: ['banquemisr', 'bm', 'bmisr', 'bankmisr', 'بنكمصر'] },
    { id: 'cib', name: 'CIB', kind: 'bank', match: ['cib', 'cibegypt', 'cibbank'] },
    { id: 'qnb', name: 'QNB', kind: 'bank', match: ['qnb', 'qnbalahli', 'qnbegypt'] },
    { id: 'hsbc', name: 'HSBC', kind: 'bank', match: ['hsbc', 'hsbceg', 'hsbcegypt'] },
    { id: 'aaib', name: 'AAIB', kind: 'bank', match: ['aaib', 'arabafrican'] },
    { id: 'alexbank', name: 'Alexbank', kind: 'bank', match: ['alexbank', 'bankofalex', 'alex'] },
    { id: 'adib', name: 'ADIB', kind: 'bank', match: ['adib', 'adibegypt'] },
    { id: 'enbd', name: 'Emirates NBD', kind: 'bank', match: ['emiratesnbd', 'enbd'] },
    { id: 'fab', name: 'FAB', kind: 'bank', match: ['fab', 'fabmisr'] },
    { id: 'saib', name: 'SAIB', kind: 'bank', match: ['saib'] },
    { id: 'cae', name: 'Crédit Agricole', kind: 'bank', match: ['ca-egypt', 'caegypt', 'creditagricole', 'cae'] },
    { id: 'mashreq', name: 'Mashreq', kind: 'bank', match: ['mashreq', 'mashreqeg'] },
    { id: 'faisal', name: 'Faisal Islamic Bank', kind: 'bank', match: ['faisal', 'fibe'] },
    { id: 'bdc', name: 'Banque du Caire', kind: 'bank', match: ['bdc', 'banqueducaire', 'bankducaire', 'بنكالقاهرة'] },
    { id: 'abk', name: 'ABK', kind: 'bank', match: ['abk', 'abkegypt'] },
    { id: 'instapay', name: 'InstaPay', kind: 'payments', match: ['instapay', 'ipn', 'انستاباي'] },
    { id: 'vfcash', name: 'Vodafone Cash', kind: 'wallet', match: ['vfcash', 'vodafonecash', 'vf-cash', 'vodafone', 'فودافونكاش'] },
    { id: 'etisalatcash', name: 'e& money', kind: 'wallet', match: ['etisalatcash', 'e&money', 'emoney', 'etisalat', 'e&cash'] },
    { id: 'orangecash', name: 'Orange Cash', kind: 'wallet', match: ['orangecash', 'orangemoney', 'orange'] },
    { id: 'wepay', name: 'WE Pay', kind: 'wallet', match: ['wepay', 'wecash', 'we'] },
    { id: 'telda', name: 'Telda', kind: 'card', match: ['telda'] },
    { id: 'valu', name: 'valU', kind: 'payments', match: ['valu'] },
    { id: 'fawry', name: 'Fawry', kind: 'payments', match: ['fawry', 'myfawry', 'فوري'] },
    { id: 'halan', name: 'MNT-Halan', kind: 'wallet', match: ['halan', 'mnthalan'] },
];

const norm = (s: string) => String(s ?? '').toLowerCase().replace(/[\s_.]/g, '').replace(/[أإآ]/g, 'ا');

const digitsOf = (s: string) => String(s ?? '').replace(/\D/g, '');
/** "+20 100 123 4567", "01001234567", "+1 (650) 555-0100": an ordinary phone number, not a short code or a name. */
export const isPhoneNumber = (s: string | null | undefined) => /^\+?[\d\s().-]+$/.test(String(s ?? '').trim()) && digitsOf(s ?? '').length >= 6;
/** The same number written two ways: compare the last 9 digits (exact match when either is shorter than 8). */
export function samePhoneNumber(a: string, b: string): boolean {
    const x = digitsOf(a), y = digitsOf(b);
    if (x.length < 6 || y.length < 6) return false;
    if (x.length < 8 || y.length < 8) return x === y;
    const n = Math.min(9, x.length, y.length);
    return x.slice(-n) === y.slice(-n);
}

export function lookupSender(senderId: string | null | undefined, extra: SenderInfo[] = []): SenderInfo | null {
    // An ordinary phone number is a person, not a bank, unless the user added that number as a sender
    // themselves (some banks and wallets text from a full number).
    if (isPhoneNumber(senderId)) {
        const e = extra.find(x => isPhoneNumber(x.id) && samePhoneNumber(x.id, senderId!));
        return e ? { ...e, custom: true } : null;
    }
    const s = norm(senderId ?? '');
    if (!s) return null;
    for (const e of extra) if (norm(e.id) === s || norm(e.name) === s) return { ...e, custom: true };
    for (const k of KNOWN) if (k.match.some(m => norm(m) === s)) return { id: k.id, name: k.name, kind: k.kind, currency: 'EGP' };
    // "CIB-Alerts", "NBE_SMS", "QNBAA"… → prefix match on the longer names only
    for (const k of KNOWN) if (k.match.some(m => m.length >= 3 && s.startsWith(norm(m)) && s.length - norm(m).length <= 8)) return { id: k.id, name: k.name, kind: k.kind, currency: 'EGP' };
    return null;
}

export const knownSenders = () => KNOWN.map(k => ({ id: k.id, name: k.name, kind: k.kind, match: k.match }));
