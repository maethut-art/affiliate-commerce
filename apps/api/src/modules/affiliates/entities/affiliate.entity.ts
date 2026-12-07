import { integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { users } from '../../users/entities/user.entity';

export const AFFILIATE_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'] as const;
export type AffiliateStatus = (typeof AFFILIATE_STATUSES)[number];

export const CHANNEL_TYPES = ['FACEBOOK', 'TIKTOK', 'YOUTUBE', 'INSTAGRAM', 'LINE', 'WEBSITE', 'OTHER'] as const;
export type ChannelType = (typeof CHANNEL_TYPES)[number];

export const affiliates = pgTable('affiliates', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id),
  status: text('status', { enum: AFFILIATE_STATUSES }).notNull(),
  displayName: text('display_name').notNull(),
  channelType: text('channel_type', { enum: CHANNEL_TYPES }).notNull(),
  channelUrl: text('channel_url').notNull(),
  audienceSize: integer('audience_size'),
  bankName: text('bank_name').notNull(),
  bankAccountNo: text('bank_account_no').notNull(),
  bankAccountName: text('bank_account_name').notNull(),
  reviewNote: text('review_note'),
  reviewedBy: uuid('reviewed_by').references(() => users.id),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  appliedAt: timestamp('applied_at', { withTimezone: true }).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
});

export type AffiliateProfile = typeof affiliates.$inferSelect;
export type AffiliateApplication = Pick<
  AffiliateProfile,
  'displayName' | 'channelType' | 'channelUrl' | 'audienceSize' | 'bankName' | 'bankAccountNo' | 'bankAccountName'
>;
