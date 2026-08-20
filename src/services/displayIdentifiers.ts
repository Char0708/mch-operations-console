const INTERNAL_IDENTIFIER = /^[0-9a-f]{32}$/i

export function operationsAccountDisplayId(accountId: string | null | undefined) {
  if (!accountId) return ''
  if (!INTERNAL_IDENTIFIER.test(accountId)) return accountId
  return `OP${accountId.slice(-4).toUpperCase()}`
}
