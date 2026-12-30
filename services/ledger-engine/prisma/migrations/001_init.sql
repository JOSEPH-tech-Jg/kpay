// migrations/001_init.sql
-- Initial schema is managed by Prisma migrations (prisma/schema.prisma).
-- This file documents the baseline for reference.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Accounts table
-- JournalEntries / Postings / Holds / AuditLogs / SettlementJobs
-- are created via `prisma migrate dev` / `prisma db push`.
