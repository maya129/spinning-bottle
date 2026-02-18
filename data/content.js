// ── Game Content ───────────────────────────────────────────
// Parsed Hebrew content for all game event types.

export const gameContent = {

    // ── Group Questions ("מי הכי…") ──────────────────────────
    // Shown to everyone. 3s countdown → everyone points at someone.
    groupQuestions: [
        { id: 'g1', text: 'עם מי מהחבורה היית מוכן להתקע על אי בודד?', type: 'group' },
        { id: 'g2', text: 'מי הכי מצחיק בחדר?', type: 'group' },
        { id: 'g3', text: 'מי הכי עוזר בעת צרה?', type: 'group' },
        { id: 'g4', text: 'מי פה הכי ״נעלב אבל עושה כאילו לא״?', type: 'group' },
        { id: 'g5', text: 'מי הכי likely להתקע בלופ של אקס?', type: 'group' },
        { id: 'g6', text: 'מי הכי likely להדליק אש ואז לברוח?', type: 'group' },
        { id: 'g7', text: 'מי פה הכי מניפולטור/ית?', type: 'group' },
        { id: 'g8', text: 'מי פה הכי ״לא עונה 3 שעות ואז כותב מה קורה״?', type: 'group' },
        { id: 'g9', text: 'מי פה הכי סיכוי שיקנא בהצלחה של חבר?', type: 'group' },
        { id: 'g10', text: 'מי פה הכי סיכוי שיעשה ״פדיחה לאומית״ ברחוב?', type: 'group' },
        { id: 'g11', text: 'מי פה הכי סיכוי שיקנה משהו יקר בגלל סרטון טיקטוק?', type: 'group' },
        { id: 'g12', text: 'מי עשוי להרדם על ספסל ברחוב?', type: 'group' },
        { id: 'g13', text: 'מי פה הכי סיכוי להצטרף לכת (בטעות)?', type: 'group' },
        { id: 'g14', text: 'מי פה כנראה מסתיר סוד ענק מכולם?', type: 'group' },
        { id: 'g15', text: 'מי פה הכי סיכוי ״להתחיל דיאטה״ ואז להזמין קינוח?', type: 'group' },
    ],

    // ── Duels ("מי יותר…") ───────────────────────────────────
    // Compare 2 random players. Group votes. Winner gets pts + sips.
    duels: [
        { id: 'd1', text: 'מי יותר מצחיק?', type: 'duel' },
        { id: 'd2', text: 'מי יותר לארג׳?', type: 'duel' },
        { id: 'd3', text: 'מי שחקן פוקר יותר טוב?', type: 'duel' },
        { id: 'd4', text: 'מי יותר מושפע מדעה של אחרים?', type: 'duel' },
        { id: 'd5', text: 'מי משקר יותר?', type: 'duel' },
        { id: 'd6', text: 'מי יותר צועק על נהגים אחרים בכביש?', type: 'duel' },
    ],

    // ── Challenges (Camera/Screen Tasks) ─────────────────────
    // Tasks that involve camera, screenshots, or social media.
    challenges: [
        {
            id: 'c1',
            text: 'תפתח את האפליקציה של הזמן מסך, מה ה3 אפליקציות שהשתמשת בהן הכי הרבה — תצלם מסך ותשלח לאמא. תתעד לסטורי/לסנאפצ׳ט!',
            type: 'challenge',
            requiresCamera: true,
        },
    ],

    // ── Hot Seat (Direct Questions to One Player) ────────────
    // Directed at a specific player. Socially interactive.
    hotSeat: [
        {
            id: 'h1',
            text: 'פאק מרי קיל — מי, למה, מהחדר?',
            type: 'hotSeat',
        },
        {
            id: 'h2',
            text: 'ספר/י על הפעם הכי מביכה שקרתה לך מול אנשים.',
            type: 'hotSeat',
        },
    ],
};

// ── Content Picker (avoids repeats within a cycle) ─────────

const _used = { group: new Set(), duel: new Set(), challenge: new Set(), hotSeat: new Set() };

export function pickContent(category) {
    const pool = {
        group: gameContent.groupQuestions,
        duel: gameContent.duels,
        challenge: gameContent.challenges,
        hotSeat: gameContent.hotSeat,
    }[category];

    if (!pool || pool.length === 0) return null;

    const usedSet = _used[category];

    // Reset if all used
    if (usedSet.size >= pool.length) usedSet.clear();

    const available = pool.filter((item) => !usedSet.has(item.id));
    const pick = available[Math.floor(Math.random() * available.length)];
    if (pick) usedSet.add(pick.id);
    return pick;
}
