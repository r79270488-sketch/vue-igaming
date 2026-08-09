export interface GamingSummary {
  active_players: number
  total_balance: string
  today_turnover: string
  pending_transfers: number
  pending_rewards: number
}

export interface GamingRow {
  id: string
  player: string
  amount: string
  currency: string
  status: string
  provider?: string
  game?: string
  type?: string
  created_at: string
}

export interface GamingProvider {
  name: string
  code: string
  games: number
  players: number
  turnover: string
  status: string
  provisioned: boolean
}

export interface ProvisioningItem {
  name: string
  status: string
  detail: string
  checked_at: string
}

const summary: GamingSummary = {
  active_players: 1284,
  total_balance: '842,610.00',
  today_turnover: '196,420.00',
  pending_transfers: 18,
  pending_rewards: 32
}

const topups: GamingRow[] = [
  {
    id: 'TP-24081',
    player: 'player_1024',
    amount: '250.00',
    currency: 'USD',
    status: 'Completed',
    type: 'Coin topup',
    created_at: '2026-08-10 09:42'
  },
  {
    id: 'TP-24080',
    player: 'player_0871',
    amount: '100.00',
    currency: 'USD',
    status: 'Pending',
    type: 'Coin topup',
    created_at: '2026-08-10 09:37'
  },
  {
    id: 'TP-24079',
    player: 'player_1118',
    amount: '500.00',
    currency: 'USD',
    status: 'Completed',
    type: 'Coin topup',
    created_at: '2026-08-10 09:31'
  }
]

const transfers: GamingRow[] = [
  {
    id: 'TR-7218',
    player: 'player_0871',
    amount: '100.00',
    currency: 'USD',
    status: 'Review',
    type: 'Wallet to game',
    created_at: '2026-08-10 09:40'
  },
  {
    id: 'TR-7217',
    player: 'player_0452',
    amount: '75.00',
    currency: 'USD',
    status: 'Completed',
    type: 'Game to wallet',
    created_at: '2026-08-10 09:28'
  },
  {
    id: 'TR-7216',
    player: 'player_1984',
    amount: '320.00',
    currency: 'USD',
    status: 'Completed',
    type: 'Wallet to game',
    created_at: '2026-08-10 09:14'
  }
]

const transactions: GamingRow[] = [
  {
    id: 'GT-88421',
    player: 'player_1024',
    amount: '45.00',
    currency: 'USD',
    status: 'Settled',
    provider: 'Orbit Games',
    game: 'Blackjack Live',
    created_at: '2026-08-10 09:41'
  },
  {
    id: 'GT-88420',
    player: 'player_0871',
    amount: '12.50',
    currency: 'USD',
    status: 'Open',
    provider: 'NovaPlay',
    game: 'Lucky Sevens',
    created_at: '2026-08-10 09:38'
  },
  {
    id: 'GT-88419',
    player: 'player_0452',
    amount: '80.00',
    currency: 'USD',
    status: 'Settled',
    provider: 'Orbit Games',
    game: 'Roulette Pro',
    created_at: '2026-08-10 09:25'
  }
]

const rewards: GamingRow[] = [
  {
    id: 'RW-3901',
    player: 'player_0871',
    amount: '25.00',
    currency: 'USD',
    status: 'Pending',
    type: 'Welcome bonus',
    created_at: '2026-08-10 09:36'
  },
  {
    id: 'RW-3900',
    player: 'player_1024',
    amount: '10.00',
    currency: 'USD',
    status: 'Granted',
    type: 'Daily cashback',
    created_at: '2026-08-10 09:20'
  },
  {
    id: 'RW-3899',
    player: 'player_0452',
    amount: '50.00',
    currency: 'USD',
    status: 'Granted',
    type: 'Turnover reward',
    created_at: '2026-08-10 08:58'
  }
]

const providers: GamingProvider[] = [
  {
    name: 'Orbit Games',
    code: 'orbit',
    games: 86,
    players: 742,
    turnover: '98,420.00',
    status: 'Healthy',
    provisioned: true
  },
  {
    name: 'NovaPlay',
    code: 'nova',
    games: 54,
    players: 421,
    turnover: '64,800.00',
    status: 'Healthy',
    provisioned: true
  },
  {
    name: 'Kingdom Slots',
    code: 'kingdom',
    games: 28,
    players: 121,
    turnover: '33,200.00',
    status: 'Setup required',
    provisioned: false
  }
]

const provisioning: ProvisioningItem[] = [
  {
    name: 'Gaming wallet ledger',
    status: 'Ready',
    detail: 'Balances and immutable entries available',
    checked_at: '2026-08-10 09:45'
  },
  {
    name: 'Provider callbacks',
    status: 'Ready',
    detail: '2 providers accepting signed callbacks',
    checked_at: '2026-08-10 09:45'
  },
  {
    name: 'Game catalog sync',
    status: 'Warning',
    detail: 'Kingdom Slots requires credentials',
    checked_at: '2026-08-10 09:44'
  },
  {
    name: 'Rewards engine',
    status: 'Ready',
    detail: 'Rules loaded for 4 active campaigns',
    checked_at: '2026-08-10 09:44'
  }
]

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T
export const getGamingSummary = async () => clone(summary)
export const getGamingTopups = async () => clone(topups)
export const getGamingTransfers = async () => clone(transfers)
export const getGamingTransactions = async () => clone(transactions)
export const getGamingRewards = async () => clone(rewards)
export const getGamingProviders = async () => clone(providers)
export const getGamingProvisioning = async () => clone(provisioning)
export const getGamingTimeline = async () => [
  { time: '09:45', title: 'Provider callback accepted', detail: 'Orbit Games settled GT-88421' },
  {
    time: '09:40',
    title: 'Transfer flagged for review',
    detail: 'TR-7218 exceeded the manual review threshold'
  },
  { time: '09:36', title: 'Reward queued', detail: 'Welcome bonus RW-3901 awaits approval' },
  { time: '09:31', title: 'Coin topup completed', detail: 'TP-24079 credited player_1118' }
]
