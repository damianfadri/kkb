# Billing

What a Philippine restaurant receipt means, and what the system can infer from one. The
arithmetic below runs in the browser, in `Kkb.Web/src/calc.ts`, against the constants in
`Kkb.Web/src/constants.ts`. Gemini reports only the lines and the service charge.

## Prices already include VAT

Menu prices in the Philippines are quoted VAT-inclusive. A 285.00 sisig costs 285.00 at
the till. The VAT is inside that number, not added to it.

This is the single most important rule here, because the obvious model is wrong. Treating
VAT as a separate addend — `total = subtotal + vat + serviceCharge` — counts it twice and
overcharges every diner.

## The rates

VAT is statutory: 12% (`VAT_RATE` in `constants.ts`). It is not a per-receipt input.

Service charge is not statutory. Restaurants set it themselves, commonly 10%, and many
charge none at all. It applies to the net amount, not the VAT-inclusive one:

    serviceCharge = subtotal / 1.12 * 0.10

So the service charge is read off the paper. The VAT is derived.

## Deriving VAT

Each unit — an item of quantity 3 is three units — derives its own, and the receipt sums
them:

    unitNet = unitAmount / 1.12
    unitVat = unitAmount - unitNet

    net     = sum(unitNet)
    vat     = sum(unitVat)
    total   = subtotal + serviceCharge

A unit's VAT is the remainder after its net, not `unitAmount * 0.12 / 1.12`. Computing it
directly would let `net + vat` miss the unit amount once both are rounded. Subtracting
cannot.

Worked example — a 870.00 subtotal with a 10% service charge, as the UI reports it:

    subtotal        870.00
    net             776.79      sum of the units' nets, rounded
    vat              93.21      870.00 - 776.79
    serviceCharge    77.68      read off the paper, 10% of net
    total           947.68      870.00 + 77.68

## Discounts

Discounts are read as percentages off the VAT-inclusive amount. Gemini reports the rate
(`discount`: 20 means 20 percent), not a peso figure. A line can carry a rate of its own,
or one rate can apply to the whole bill. What a diner actually pays for the line is the
discounted amount:

    discount = amount * rate / 100
    charged  = amount - discount

The percentage is taken off the VAT-inclusive amount first. VAT and the service charge
rate derive from the charged amount, never the printed gross. A 1,350.00 line with a 20%
discount:

    discount    270.00    1,350.00 * 0.20
    charged   1,080.00    1,350.00 - 270.00
    net         964.29    1,080.00 / 1.12
    vat         115.71    1,080.00 - 964.29

A bill-wide discount applies the same rate to every line. Per line or per bill, the rate
falls on each unit's share of the VAT-inclusive amount, so every unit carries the same
percentage.

## What a receipt cannot tell you

Given only the subtotal and the service charge total, the rates are underdetermined:

    serviceCharge = subtotal / (1 + v) * s

That is one equation in two unknowns. For a 1120.00 subtotal and a 100.00 service charge,
`(v, s)` of `(0.12, 0.1000)`, `(0.05, 0.0938)` and `(0.00, 0.0893)` all reproduce the
receipt exactly. Nothing printed distinguishes them.

Only the ratio `s / (1 + v)` is recoverable. Pinning `v` at the statutory 12% is what
makes the service charge rate derivable:

    serviceChargeRate = serviceCharge / net

`calc.ts` keeps the exact ratio for the per-line split and rounds it for display. Feeding
a 4-decimal rate back into the arithmetic amplifies its own rounding error: on a 776.79
net with a 67.85 charge, the exact ratio puts 67.86 on the units and the rounded 0.0873
puts 67.81.

The assumption has a failure mode worth knowing: a zero-rated or VAT-exempt vendor breaks
it, and the derived rate would be wrong with nothing on the receipt to reveal it.
