// computeCPP(cash, taxes, points)
// Returns cents-per-point (CPP) as a number rounded to 2 decimals.
// If points is zero or invalid, returns null.
export default function computeCPP(cashAmt, taxesAmt, pointsAmt) {
	const cash = Number(cashAmt) || 0;
	const taxes = Number(taxesAmt) || 0;
	const points = Number(pointsAmt) || 0;
	if (!points || points <= 0) return null;
	const cpp = ((cash - taxes) / points) * 100;
	// round to 2 decimals
	return Math.round(cpp * 100) / 100;
}