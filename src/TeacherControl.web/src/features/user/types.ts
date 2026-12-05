export interface UserReviewActivity {
  id: number
  teacherId: number
  teacherName: string
  content: string
  createdAt: string
  updatedAt: string | null
}

export interface UserPololetiVoteActivity {
  teacherTitleId: number
  title: string
  teacherId: number
  teacherName: string
  pololeti: number
  pololetiText: string
  votedOn: string
}

export type BingoQuoteApprovalStatus = 'approved' | 'pending' | 'rejected'

export interface UserBingoQuoteActivity {
  id: number
  teacherId: number
  teacherName: string
  quote: string
  approvalStatus: BingoQuoteApprovalStatus | string
}

export interface UserActivityResponse {
  reviews: UserReviewActivity[]
  pololetiVotes: UserPololetiVoteActivity[]
  bingoQuotes: UserBingoQuoteActivity[]
}
