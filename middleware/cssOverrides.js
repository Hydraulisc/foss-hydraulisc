function getUserCssOverride(db, userId) {
    return new Promise((resolve, reject) => {
        db.get(
            'SELECT css_override FROM users WHERE id = ?',
            [userId],
            (err, row) => {
                if (err) return reject(err);
                resolve(row ? row.css_override : null);
            }
        );
    });
}
function setUserCssOverride(db, userId, css) {
    return new Promise((resolve, reject) => {
        db.run(
            'UPDATE users SET css_override = ? WHERE id = ?',
            [css, userId],
            function (err) {
                if (err) return reject(err);
                resolve(this.changes);
            }
        );
    });
}
module.exports = { getUserCssOverride, setUserCssOverride };