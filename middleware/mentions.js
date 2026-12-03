/**
 * Mentions
 *
 *   what the user types   ->  @SleepingAmi#0001
 *   what the DB stores    ->  [@1]
 *   what the page shows   ->  <a class="mention" href="/user/1">@SleepingAmi#0001</a>
 *
 * Why "[@1]" and not a bare "@1"? So ordinary text like "see you @1pm" or "@1st place"
 * can never be mistaken for a mention. Because the DB only holds the ID, a user changing
 * their username automatically updates every old mention.
 *
 * All DB helpers take the `db` instance of whichever file calls them,
 * and fail soft: on a DB error they log it and return the text unchanged instead of throwing.
 */

// Same charset the register route allows for usernames: letters, numbers, periods.
// The lookbehind stops "email@name#0001" style matches from the middle of a word.
const MENTION_INPUT  = /(?<![\w.])@([a-zA-Z0-9.]+)#(\d{4})\b/g;
const MENTION_STORED = /\[@(\d+)\]/g;

// Max distinct mentions that get resolved per piece of text (limits lookups per post)
const MAX_MENTIONS = 10;

const dbGet = (db, sql, params = []) =>
    new Promise((resolve, reject) => db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row))));
const dbAll = (db, sql, params = []) =>
    new Promise((resolve, reject) => db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows))));

function escapeHtml(s) {
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * WRITE PATH: "hi @SleepingAmi#0001" -> "hi [@1]"
 * Call it on text that has ALREADY been through sanitizeContent(), right before saving.
 * Unknown users are left as plain text.
 * @returns {Promise<string>}
 */
async function toStoredMentions(db, text) {
    if (!text) return text;

    try {
        // Users can't hand-type stored tokens (this also keeps MAX_MENTIONS meaningful).
        // A zero-width space makes "[@5]" typed by hand stop matching MENTION_STORED.
        text = text.replace(/\[@/g, '[\u200b@');

        const keys = [...new Set([...text.matchAll(MENTION_INPUT)].map(m => `${m[1]}#${m[2]}`))]
            .slice(0, MAX_MENTIONS);
        if (!keys.length) return text;

        const ids = new Map();
        for (const key of keys) {
            const [username, discriminator] = key.split('#');
            const row = await dbGet(
                db,
                'SELECT id FROM users WHERE username = ? AND discriminator = ?',
                [username, discriminator]
            );
            if (row) ids.set(key, row.id);
        }

        return text.replace(MENTION_INPUT, (match, username, discriminator) => {
            const id = ids.get(`${username}#${discriminator}`);
            return id ? `[@${id}]` : match;
        });
    } catch (err) {
        console.error('Mention parsing failed:', err);
        return text;
    }
}

/** Looks up every user referenced by "[@id]" tokens in the given strings, in ONE query. */
async function loadMentionedUsers(db, texts) {
    const ids = new Set();
    for (const t of texts) {
        if (!t) continue;
        for (const m of String(t).matchAll(MENTION_STORED)) ids.add(Number(m[1]));
    }

    const users = new Map();
    if (!ids.size) return users;

    const list = [...ids].slice(0, 500);
    const rows = await dbAll(
        db,
        `SELECT id, username, discriminator FROM users WHERE id IN (${list.map(() => '?').join(',')})`,
        list
    );
    for (const r of rows) users.set(r.id, r);
    return users;
}

/**
 * READ PATH: "[@1]" -> linked "@SleepingAmi#0001".
 * Call it on text that has ALREADY been through linkify(sanitizeContent(...)), so the
 * only HTML it adds is the anchor. Accepts a string or an array of strings (one query
 * for the whole array, handy for the feed).
 * @returns {Promise<string|string[]>}
 */
async function renderMentions(db, input) {
    const texts = Array.isArray(input) ? input : [input];

    try {
        const users = await loadMentionedUsers(db, texts);

        const out = texts.map(text =>
            !text ? text : String(text).replace(MENTION_STORED, (match, idStr) => {
                const user = users.get(Number(idStr));
                if (!user) return '<span class="mention mention-unknown">@deleted-user</span>';
                const label = escapeHtml(`@${user.username}#${user.discriminator}`);
                return `<a class="mention" href="/user/${user.id}">${label}</a>`;
            })
        );

        return Array.isArray(input) ? out : out[0];
    } catch (err) {
        console.error('Mention rendering failed:', err);
        return input;
    }
}

/**
 * EDIT FORMS: "[@1]" -> plain "@SleepingAmi#0001", so the textarea shows what the user
 * originally typed (and saving it again goes back through toStoredMentions).
 * @returns {Promise<string>}
 */
async function fromStoredMentions(db, text) {
    if (!text) return text;

    try {
        const users = await loadMentionedUsers(db, [text]);
        return text.replace(MENTION_STORED, (match, idStr) => {
            const user = users.get(Number(idStr));
            return user ? `@${user.username}#${user.discriminator}` : '@deleted-user';
        });
    } catch (err) {
        console.error('Mention un-parsing failed:', err);
        return text;
    }
}

module.exports = { toStoredMentions, renderMentions, fromStoredMentions };