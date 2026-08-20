export type OpsRole = 'CONTENT_EDITOR' | 'CONTENT_REVIEWER' | 'PLATFORM_ADMIN'
export type ContentStatus = 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED' | 'PUBLISHED'

export interface AuthResult {
  accountId: string
  accountDisplayId: string
  sessionToken: string
  role: OpsRole
  profileStatus: string
  synthetic: true
}

export interface ContentVersion {
  contentId: string
  versionId: string
  versionNumber: number
  title: string
  body: string
  summary: string | null
  targetStageCode: string
  contentBasis: 'SYNTHETIC_DEMO'
  sourceReference: string | null
  sourceReviewDate: string | null
  slotCode: string | null
  syntheticDisplayLabel: string
  status: ContentStatus
  authorActorId: string
  submittedByActorId: string | null
  reviewerActorId: string | null
  revision: number
  updatedAt: string
}

export interface ContentSlot {
  slotCode: string
  pregnancyWeek: number
  dayOffset: number
  contentTypeCode: 'BABY_CHANGE' | 'MOM_CHANGE'
  contentTypeLabel: string
  contentId: string | null
  versionId: string | null
  versionNumber: number | null
  title: string | null
  status: ContentStatus | null
  revision: number | null
  authorActorId: string | null
  reviewerActorId: string | null
  updatedAt: string | null
}

export interface SlotSummary {
  totalSlots: number
  publishedCount: number
  draftCount: number
  inReviewCount: number
  approvedCount: number
  missingCount: number
}

export interface Workbench {
  totalSlots: number
  publishedCount: number
  draftCount: number
  pendingReviewCount: number
  pendingPublishCount: number
  missingCount: number
  coveragePercent: number
}

export interface ReviewQueueItem {
  slotCode: string
  pregnancyWeek: number
  dayOffset: number
  contentTypeCode: string
  contentTypeLabel: string
  contentId: string
  versionId: string
  versionNumber: number
  title: string
  submitterActorId: string
  submittedAt: string
}
