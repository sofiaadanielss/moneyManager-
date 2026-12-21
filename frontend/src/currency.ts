// The ledger stores hundredths. Offer currencies with matching precision.
const names = new Intl.DisplayNames('en', { type: 'currency' })
export const currencies = Intl.supportedValuesOf('currency')
  .filter(currency => new Intl.NumberFormat('en', { style: 'currency', currency })
    .resolvedOptions().maximumFractionDigits === 2)
  .map(code => ({ code, label: code + ' — ' + names.of(code) }))

export function moneyFormatter(currency: string) {
  const format = new Intl.NumberFormat('en-US', { style: 'currency', currency })
  return (cents: number) => format.format(cents / 100)
}
