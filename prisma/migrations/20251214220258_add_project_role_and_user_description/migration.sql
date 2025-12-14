-- CreateEnum
CREATE TYPE "ProjectRole" AS ENUM ('Student', 'Professor');

-- AlterTable
ALTER TABLE "project_members" ADD COLUMN     "project_role" "ProjectRole" NOT NULL DEFAULT 'Student';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "description" TEXT;
