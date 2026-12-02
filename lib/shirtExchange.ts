export type ShirtSize = 'XS' | 'S' | 'M' | 'L' | 'XL' | '2XL' | '3XL'
export type ExchangeStatus = 'active' | 'completed' | 'cancelled'

export interface PublicShirtExchange {
  id: string
  user_id: string
  current_size: ShirtSize
  desired_size: ShirtSize
  note: string | null
  status: ExchangeStatus
  is_hidden: boolean
  created_at: string
  updated_at: string
  completed_at: string | null
  isMatch?: boolean
}

export interface ShirtExchangeContact {
  exchange_id: string
  full_name: string
  class_name: string
  phone_number: string
  consent_at: string
  current_size?: ShirtSize
  desired_size?: ShirtSize
  note?: string | null
}

export {
  SHIRT_SIZES,
  isValidShirtSize,
  normalizeWhitespace,
  normalizeAndValidateVnPhone,
  validateShirtExchangeInput,
  isPerfectShirtMatch,
  rankExchangesWithSmartMatch,
  buildMatchDedupeKey,
} from './shirtExchange.mjs'
