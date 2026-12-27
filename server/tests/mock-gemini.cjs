// Isolasi pengujian browser dan Newman dari kuota dan kredensial Google.
module.exports = function mockGemini() {
    const original = global.fetch;
    process.env.GEMINI_API_KEY = 'test-only';
    global.fetch = async (url, options) => {
        if (!String(url).startsWith('https://generativelanguage.googleapis.com/')) return original(url, options);
        const message = JSON.parse(options.body).contents[0].parts[0].text;
        const intent = message === 'Ringkasan bulan ini' ? 'summary' : 'draft_expense';
        const text = JSON.stringify({ intent, explanation: '', previousMonth: false });
        return Response.json({ candidates: [{ content: { parts: [{ text }] } }] });
    };
};
