-- CreateTable
CREATE TABLE "portals" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "admin_token" TEXT NOT NULL,
    "project_name" TEXT NOT NULL,
    "pin_hash" TEXT,
    "accent_color" TEXT NOT NULL DEFAULT '#374151',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "portal_links" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "portal_id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "icon" TEXT NOT NULL DEFAULT 'link',
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "portal_links_portal_id_fkey" FOREIGN KEY ("portal_id") REFERENCES "portals" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "portals_slug_key" ON "portals"("slug");

-- CreateIndex
CREATE INDEX "portal_links_portal_id_idx" ON "portal_links"("portal_id");
