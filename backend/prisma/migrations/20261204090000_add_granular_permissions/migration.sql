-- Granular staff permissions (clients, exercises, plans). Additive only.
-- AlterTable
ALTER TABLE `user_tenant_memberships`
  ADD COLUMN `canManageClients` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `canManageExercises` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `canManagePlans` BOOLEAN NOT NULL DEFAULT false;

-- Backfill: whoever managed routines (templates + client plans) keeps managing plans.
UPDATE `user_tenant_memberships` SET `canManagePlans` = `canManageRoutines`;
