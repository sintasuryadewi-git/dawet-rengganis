export interface AffiliateProfile {
  code: string;
  name: string;
  activeSince: string;
}

export interface FunnelStats {
  totalClicks: number;
  totalDeals: number;
  totalCommission: number;
  clickToDealRate: number;
  avgCommissionPerDeal: number;
}

export interface GoalProgress {
  isSet: boolean;
  targetAmount: number;
  currentAmount: number;
  progressPercent: number;
  dealsNeeded: number;
  clicksNeeded: number;
  isOnTrack: boolean;
  crSource: 'actual' | 'baseline';
}

export interface BalanceDetails {
  totalEarned: number;
  pendingSettlement: number;
  availableWithdrawal: number;
}

export interface ChannelStats {
  channel: 'whatsapp' | 'instagram' | 'tiktok' | 'youtube' | 'copy' | 'other';
  label: string;
  clicks: number;
  deals: number;
  commission: number;
  crPercent: number;
  rank: number;
  badge?: 'top' | 'high_volume' | 'needs_evaluation' | null;
}

export interface SelfReportedView {
  channel: string;
  viewCount: number;
  weekStartDate: string;
}

export interface Recommendation {
  type: 'tip' | 'warning' | 'celebrate';
  message: string;
}

export interface AffiliateAnalyticsResponse {
  affiliate: AffiliateProfile;
  period: {
    label: string;
    startDate: string;
    endDate: string;
  };
  funnel: FunnelStats;
  goal: GoalProgress;
  balance: BalanceDetails;
  channels: ChannelStats[];
  selfReportedViews: SelfReportedView[];
  withdrawals: any[];
  commissions?: any[];
  recommendations: Recommendation[];
}
