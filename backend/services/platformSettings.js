const PlatformSetting = require('../models/PlatformSetting');

const COMMISSION_KEY = 'platformCommissionPercent';
const DEFAULT_COMMISSION_PERCENT = parseFloat(process.env.PLATFORM_COMMISSION || '10');

const normalizeCommissionPercent = (value) => {
    const percent = Number(value);
    if (!Number.isFinite(percent)) {
        return null;
    }
    return percent;
};

const getPlatformCommissionPercent = async () => {
    const setting = await PlatformSetting.findOne({ key: COMMISSION_KEY }).lean();
    const persistedPercent = normalizeCommissionPercent(setting?.value);
    return persistedPercent === null ? DEFAULT_COMMISSION_PERCENT : persistedPercent;
};

const getPlatformCommissionRate = async () => {
    return (await getPlatformCommissionPercent()) / 100;
};

const setPlatformCommissionPercent = async (percent, updatedBy) => {
    const normalizedPercent = normalizeCommissionPercent(percent);
    if (normalizedPercent === null || normalizedPercent < 0 || normalizedPercent > 50) {
        return null;
    }

    return PlatformSetting.findOneAndUpdate(
        { key: COMMISSION_KEY },
        {
            $set: {
                value: normalizedPercent,
                updatedBy: updatedBy || null,
            },
        },
        {
            new: true,
            upsert: true,
            setDefaultsOnInsert: true,
        }
    );
};

module.exports = {
    getPlatformCommissionPercent,
    getPlatformCommissionRate,
    setPlatformCommissionPercent,
};