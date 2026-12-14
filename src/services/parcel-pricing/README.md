# Parcel pricing

`calculateDeliveryFee` prices by weight and whether the pickup and recipient
addresses have the same city. It is not a route-distance calculation.

The initial example rates are:

- Same city: BDT 60 includes up to 1 kg, then BDT 15 per additional kg or part.
- Different city: BDT 100 includes up to 1 kg, then BDT 25 per additional kg or part.

These are placeholders. Override them in the backend environment:

```env
PARCEL_INCLUDED_WEIGHT_KG=1
PARCEL_SAME_CITY_BASE_FEE=60
PARCEL_SAME_CITY_EXTRA_FEE_PER_KG=15
PARCEL_OTHER_CITY_BASE_FEE=100
PARCEL_OTHER_CITY_EXTRA_FEE_PER_KG=25
```

Authenticated customers can request a quote with `POST /parcels/quote`:

```json
{
  "pickupAddressId": "pickup-address-uuid",
  "recipientAddressId": "recipient-address-uuid",
  "weightKg": 2.4
}
```

Parcel creation calculates and stores the fee on the server; clients should not
send `deliveryFee`.
