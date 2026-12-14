export type ParcelLocationType = 'same_city' | 'different_city';

export type ParcelPricingResult = {
    deliveryFee: number;
    currency: 'BDT';
    locationType: ParcelLocationType;
    includedWeightKg: number;
    chargedExtraKg: number;
};

const exampleRates = {
    includedWeightKg: 1,
    sameCityBaseFee: 60,
    sameCityExtraFeePerKg: 15,
    differentCityBaseFee: 100,
    differentCityExtraFeePerKg: 25
};

function readRate(name: string, fallback: number): number {
    const value = process.env[name];
    if (value === undefined || value.trim() === '') {
        return fallback;
    }

    const rate = Number(value);
    if (!Number.isFinite(rate) || rate < 0) {
        throw new Error(`${name} must be a non-negative number`);
    }
    return rate;
}

export function calculateDeliveryFee(
    weightKg: number,
    pickupCity: string,
    recipientCity: string
): ParcelPricingResult {
    if (!Number.isFinite(weightKg) || weightKg <= 0) {
        throw new Error('Parcel weight must be a positive number');
    }

    const normalizedPickupCity = pickupCity.trim().toLocaleLowerCase();
    const normalizedRecipientCity = recipientCity.trim().toLocaleLowerCase();
    if (!normalizedPickupCity || !normalizedRecipientCity) {
        throw new Error('Pickup and recipient cities are required for pricing');
    }

    const includedWeightKg = readRate(
        'PARCEL_INCLUDED_WEIGHT_KG',
        exampleRates.includedWeightKg
    );
    if (includedWeightKg <= 0) {
        throw new Error('PARCEL_INCLUDED_WEIGHT_KG must be greater than zero');
    }

    const locationType: ParcelLocationType =
        normalizedPickupCity === normalizedRecipientCity ? 'same_city' : 'different_city';
    const isSameCity = locationType === 'same_city';
    const baseFee = readRate(
        isSameCity ? 'PARCEL_SAME_CITY_BASE_FEE' : 'PARCEL_OTHER_CITY_BASE_FEE',
        isSameCity ? exampleRates.sameCityBaseFee : exampleRates.differentCityBaseFee
    );
    const extraFeePerKg = readRate(
        isSameCity ? 'PARCEL_SAME_CITY_EXTRA_FEE_PER_KG' : 'PARCEL_OTHER_CITY_EXTRA_FEE_PER_KG',
        isSameCity
            ? exampleRates.sameCityExtraFeePerKg
            : exampleRates.differentCityExtraFeePerKg
    );
    const chargedExtraKg = Math.ceil(Math.max(0, weightKg - includedWeightKg));
    const deliveryFee = Math.round((baseFee + chargedExtraKg * extraFeePerKg) * 100) / 100;

    return {
        deliveryFee,
        currency: 'BDT',
        locationType,
        includedWeightKg,
        chargedExtraKg
    };
}
