CREATE TABLE `messages` (
	`n` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`room` text NOT NULL,
	`sender` text NOT NULL,
	`name` text NOT NULL,
	`body` text NOT NULL,
	`scope` text NOT NULL,
	`created` integer NOT NULL,
	FOREIGN KEY (`room`) REFERENCES `rooms`(`code`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `messages_room_n` ON `messages` (`room`,`n`);--> statement-breakpoint
CREATE TABLE `voices` (
	`n` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`room` text NOT NULL,
	`sender` text NOT NULL,
	`name` text NOT NULL,
	`scope` text NOT NULL,
	`x` real NOT NULL,
	`z` real NOT NULL,
	`payload` text NOT NULL,
	`created` integer NOT NULL,
	FOREIGN KEY (`room`) REFERENCES `rooms`(`code`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `voice_room_n` ON `voices` (`room`,`n`);--> statement-breakpoint
CREATE INDEX `voice_expiry` ON `voices` (`created`);--> statement-breakpoint
ALTER TABLE `players` ADD `appearance` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE `players` ADD `motion` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE `players` ADD `slot` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `rooms` ADD `light` text DEFAULT 'night' NOT NULL;--> statement-breakpoint
ALTER TABLE `rooms` ADD `doors` integer DEFAULT 63 NOT NULL;