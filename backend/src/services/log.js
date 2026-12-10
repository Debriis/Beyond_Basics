function log(level, event, fields = {}) {
  // Callers supply operational metadata only; never bodies, tokens, addresses or connection URLs.
  const output = JSON.stringify({ time: new Date().toISOString(), level, event, ...fields });
  (level === 'error' ? console.error : console.log)(output);
}
module.exports = { log };
