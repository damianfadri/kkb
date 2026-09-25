# Splitting charges across lines

Each line needs its own VAT and service charge, so a diner can be told what their sisig
actually cost.

Gemini returns the lines with their quantities and the service charge, nothing derived.
`Kkb.Web/src/calc.ts` explodes each quantity into one row per unit, then rounds to centavos
on the way to display and closes what the rounding opens. There is no rounding anywhere
before that last step.

## VAT is per unit

A scanned line of quantity 3 becomes three rows before anything else happens, so everything
that follows is per unit — a plate, not a batch. VAT is a fixed 12% (`VAT_RATE` in
`constants.ts`), so each unit computes its own with no reference to the receipt:

    unitNet = unitAmount / 1.12
    unitVat = unitAmount - unitNet

A unit's discount keeps the line's discount rate, applied to the VAT-inclusive unit
amount: `unitDiscount = unitAmount * rate / 100`, so every unit of a line carries the same
percentage discount.

    billed = unitAmount - unitDiscount
    unitNet = billed / 1.12
    unitVat = billed - unitNet

A bill-wide discount is the same rate added to every line; units then inherit it the same
way.

The receipt's net and VAT are the sums of those. `unitNet + unitVat == billed` holds
exactly, so the sums add up to the discounted subtotal exactly.

## Service charge is a rate times a net

The service charge is read off the paper. It is one number. `calc.ts` turns it back into
a rate and applies that rate to each unit:

    rate      = serviceCharge / netTotal
    unitShare = rate * unitNet

`netTotal` is the sum of the discounted unit nets, so shares stay proportional to what
diners actually pay. Shares sum to `rate * netTotal`, which is the service charge.
Nothing to reconcile.

One case escapes it. A table of free items has a zero net total, so the rate is zero and
every share is zero. The charge has nowhere to go, and `calc.ts` leaves it off the units
until the drift step carries it.

## Rounding is the calc module's job

`calc.ts` puts a unit into centavos:

    amount   round to nearest
    vat      round to nearest
    share    round to nearest
    total    amount + share

Every figure rounds the same way — to the nearest centavo. A unit is charged its fair
share, so a share of 4.465 shows as 4.47, not 4.46.

`roundToCentavo` rounds to ten decimals before it rounds to two, mirroring the old .NET
logic. A share is a quotient times a product, and a double can carry a true 4.465 as
4.4649999. Rounding that directly loses the centavo at the midpoint. Ten decimals is well
below anything a receipt means and well above the noise.

The totals are computed from the rounded units:

    vat    = sum of the units' rounded VAT
    net    = subtotal - vat
    rate   = round to four decimals

Net is derived from VAT rather than rounded on its own. The units' VAT adds up to 93.21,
so net is 870.00 - 93.21 = 776.79. Rounding the net separately would leave it free to
disagree with the units' VAT by a centavo.

## The drift

Rounded shares do not always add back up to the charge:

    3 lines at 100.00, service charge 10.00, net 89.2857 each
    3.3333 each -> 3.33, 3.33, 3.33
    3.33 * 3 = 9.99

That centavo is drift. Rounding to nearest can also overshoot: an 8.93 charge on two equal
lines splits into two 4.465 shares, which round up to 4.47 each — a centavo over. So the
drift is signed. What happens to it depends on how big it is, against a tolerance
(`DRIFT_TOLERANCE`, default 0.05):

    drift == 0        nothing to do
    drift < 0.05      the last line absorbs it
    drift >= 0.05     a Drift line carries it

The last line takes any shortfall by addition and any overshoot by subtraction. Both keep
the lines adding back up to the charge. An overshoot never earns a line of its own — a
negative Drift line would be a credit, which nobody has been assigned.

A centavo or two is noise. Nobody argues over it, and a line of its own would cost more
attention than the money is worth — so the last line takes it, exactly as in the example
above, where the third line pays 3.34.

Anything larger is not noise. Lines can each shed half a centavo, and a zero-net table sheds
the entire charge. Loading that onto whoever happened to be listed last is arbitrary and
unexplainable. So it becomes a line:

    name           Drift
    amount         0.00
    vat            0.00
    serviceCharge  the shortfall
    total          the shortfall

It is a real item, always last. Someone still has to be assigned it, the same way someone
has to be assigned the shared kare-kare — but now they can see what they are being asked to
pay for.

The same drift-soaking applies to the amount side. A line whose amount does not divide
evenly across its units rounds to a centavo short or over, so the last unit absorbs that
difference too, the same way.

## Edge cases

Every line free — a table of complimentary items — makes the net total zero, so the rate
is zero and every line's share is zero. The whole service charge is the drift, and past
any sane tolerance, so it lands on a `Drift` line.

A single line takes the whole charge with nothing left over, because its net is the net
total and the rate is exact.

A service charge of zero produces zero shares, zero drift, and no extra line.

## Reconciliation

The invariants worth guarding hold in whole centavos, once the display rounds:

    sum(item.amount)                 == grossTotal
    sum(item.amount - item.discount) == subtotal
    sum(item.vat)                    == vat
    sum(item.serviceCharge)          == serviceCharge
    sum(item.total)                  == total

`grossTotal` is the sum of the printed amounts, discount untouched. `subtotal` is the
net-of-discount figure: gross amounts minus discounts. The footer columns display gross
amount, discount, and service charge, so they read across as
`amount - discount + serviceCharge = total`. The `calc.ts` logic closes the centavo set
the same way the old .NET handler did, so the numbers a diner sees still add up to the
paper.

Worked example — 870.00 across four lines, one of them a 3-pack of rice at 135.00 and one a
pair of iced teas at 130.00, with a 77.68 service charge, rate 0.1000. The exploded rows
are units of 45.00 and 65.00. The rounded shares add back up to the charge exactly, so no
row is adjusted:

    unit                       amount     net     vat    service    total
    Pork Sisig                 285.00  254.46   30.54      25.45   310.45
    Grilled Liempo             320.00  285.71   34.29      28.57   348.57
    Garlic Rice x 1 of 3        45.00   40.18    4.82       4.02    49.02
    Garlic Rice x 2 of 3        45.00   40.18    4.82       4.02    49.02
    Garlic Rice x 3 of 3        45.00   40.18    4.82       4.02    49.02
    House Iced Tea x 1 of 2     65.00   58.04    6.96       5.80    70.80
    House Iced Tea x 2 of 2     65.00   58.04    6.96       5.80    70.80
                              ------  ------   -----      -----   ------
                              870.00  776.79   93.21      77.68   947.68

Unit totals exclude VAT, because each unit's amount already contains it. VAT is tracked
per unit for display only.

## Recalculating the split

Editing an amount or discount re-runs the derivation automatically. The line's VAT is
recomputed from its fresh billed amount, and every line's service charge share is
re-proportioned against the unchanged total, which is read off the paper; the drift rules
above keep the shares summing back to it. An edit keeps the exact rate, closing only what
per-centavo rounding opens. Editing a service charge cell moves that line's own share
directly.

The three-dot menu can also re-derive the per-line shares from the current lines. Two
variants:

- Recalculate service charge — the normal derivation. The rate is
  `serviceCharge / (subtotal - vat)`, discount included, so each line keeps
  `(amount - discount - vat) * rate`.
- Recalculate service charge without discount — the rate is
  `serviceCharge / net-of-gross`, where each line's base is its own VAT-exclusive
  gross, `amount / 1.12`; the discount is ignored, so each line gets
  `(amount / 1.12) * rate`. The base derives from the line's amount alone, never from
  its stored VAT, because a comp'd line carries a zero `vatAmount` and would otherwise
  charge service on the full printed gross. This matches vendors who charge service on
  the printed gross even when a discount applies.

Both keep the total service charge and only redistribute it across the lines. Before any
line is touched, the rate is rounded down to two decimal places — the nearest whole
percent: `0.108` becomes `0.10`, `0.152` becomes `0.15`, never `0.11`. Shares come from
that fixed rate, so after rounding they no longer sum to the charge; the drift rules above
carry what is left, as a `Drift` line when it grows past the tolerance.

## A known limitation

The split happens at unit granularity, and the rounding happens once per unit at the
boundary. A unit later shared by two diners rounds a second time, and the two roundings
compound. Splitting once, at final settlement granularity, would avoid it.

The current design accepts this. It buys a receipt that reconciles with the paper the
moment it is scanned, before anyone is assigned to anything.
