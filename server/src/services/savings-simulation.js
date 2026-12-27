const Decimal = require('decimal.js').clone({ precision: 50 });
const rupiah = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
const money = n => 'Rp ' + rupiah.format(n.toFixed());
const units = { k: 1e3, rb: 1e3, ribu: 1e3, jt: 1e6, juta: 1e6, m: 1e9, miliar: 1e9, milyar: 1e9 };
const normalize = text => text.toLowerCase().replace(/\s+/g, '');

function simulate(message, plan) {
    // Only use whole amounts quoted from this message, never numbers invented by the model.
    const tokens = [...message.matchAll(/(?<![\d.,-])(?:rp\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?(?:\s*(miliar|milyar|juta|jt|ribu|rb|k|m|persen)\b|\s*(%))?(?![\d]|[.,]\d)/gi)];
    function read(key) {
        const raw = plan?.[key];
        if (!raw) return null;
        if (typeof raw !== 'string') return false;
        const match = tokens.find(t => normalize(t[0]).replace(/^rp\.?/, '') === normalize(raw).replace(/^rp\.?/, ''));
        if (!match) return false;
        const unit = (match[3] || match[4] || '').toLowerCase();
        if ((key === 'rate') !== ['%', 'persen'].includes(unit)) return false;
        const value = new Decimal(match[1].replaceAll('.', '') + '.' + (match[2] || '0')).times(units[unit] || 1);
        return value.lt('1e17') ? value : false;
    }
    const target = read('target'), salary = read('salary'), deposit = read('deposit'), rate = read('rate');
    const initial = read('initial') ?? new Decimal(0);
    if ([target, salary, deposit, rate, initial].includes(false) || target?.isZero() || salary?.isZero() ||
        deposit?.isZero() || rate?.isZero() || rate?.gt(100) || (deposit && rate)) {
        return { reply: 'Coba tulis ulang nominalnya. Misalnya, target 1 miliar, gaji 100 juta per bulan, tabung 30%.' };
    }
    if (!target) return { reply: 'Berapa target tabunganmu? Tulis target dan gaji atau setoran bulanan dalam satu pesan.' };
    if (initial.gte(target)) return { reply: 'Dengan saldo awal ' + money(initial) + ', target ' + money(target) + ' sudah tercapai.' };
    if (!salary && (!deposit || rate)) return { reply: 'Untuk target ' + money(target) + ', berapa gaji atau setoran per bulan? Sertakan lagi targetnya dalam pesan yang sama.' };
    if (deposit && salary && deposit.gt(salary)) return { reply: 'Setoran melebihi gaji bulanan. Periksa kembali jumlahnya atau sertakan pendapatan tambahan dalam total penghasilan.' };
    const remaining = target.minus(initial);
    const rates = deposit ? [null] : rate ? [rate] : [20, 30, 50, 70, 100];
    const amounts = rates.map(percent => deposit || salary.times(percent).div(100).toDecimalPlaces(2, Decimal.ROUND_DOWN));
    if (amounts.some(amount => amount.isZero())) return { reply: 'Setoran terlalu kecil. Tuliskan setoran bulanan dalam rupiah.' };
    const scenarios = amounts.map((monthly, index) => {
        const percent = rates[index];
        const months = remaining.div(monthly).ceil();
        return {
            monthly: money(monthly), share: percent ? String(percent) + '%' : '',
            duration: months.toFixed() + ' bulan',
        };
    });
    const example = scenarios[2] || scenarios[0];
    const months = remaining.div(amounts[2] || amounts[0]).ceil();
    const years = months.divToInt(12), rest = months.mod(12);
    const duration = years.isZero() ? example.duration : years + ' tahun' + (rest.isZero() ? '' : ' ' + rest + ' bulan');
    const reply = 'Target ' + money(target) + (salary ? ' dengan gaji ' + money(salary) + ' per bulan' : '') +
        '. Jika kamu menyisihkan ' + example.monthly + ' tiap bulan, target tercapai dalam ' + duration + '.\n\n' +
        'Simulasi memakai saldo awal ' + money(initial) + ' dan setoran tetap tanpa bunga.';
    return { reply, scenarios };
}

module.exports = { simulate };
