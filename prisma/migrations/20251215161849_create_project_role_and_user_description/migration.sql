-- CreateEnum
CREATE TYPE "ProjectRole" AS ENUM ('Student', 'Mentor');

-- AlterTable
ALTER TABLE "project_members" ADD COLUMN     "project_role" "ProjectRole" NOT NULL DEFAULT 'Student';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "description" TEXT;
