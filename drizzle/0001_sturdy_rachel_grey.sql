CREATE TABLE `courses` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`short_name` text NOT NULL,
	`color` text DEFAULT 'green' NOT NULL,
	`schedule_day` text DEFAULT 'Senin' NOT NULL,
	`schedule_time` text DEFAULT '08:00 - 09:40' NOT NULL,
	`room` text DEFAULT 'Ruang Kuliah' NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `notes` (
	`id` text PRIMARY KEY NOT NULL,
	`course` text NOT NULL,
	`title` text NOT NULL,
	`content` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
ALTER TABLE `tasks` ADD `checklist` text;--> statement-breakpoint
ALTER TABLE `tasks` ADD `notify_push` integer DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `tasks` ADD `sync_ics` integer DEFAULT true NOT NULL;