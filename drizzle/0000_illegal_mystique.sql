CREATE TABLE `players` (
	`id` text PRIMARY KEY NOT NULL,
	`token` text NOT NULL,
	`room` text NOT NULL,
	`name` text NOT NULL,
	`x` real NOT NULL,
	`z` real NOT NULL,
	`yaw` real NOT NULL,
	`crouch` integer NOT NULL,
	`found` integer NOT NULL,
	`joined` integer NOT NULL,
	`seen` integer NOT NULL,
	FOREIGN KEY (`room`) REFERENCES `rooms`(`code`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `players_by_room` ON `players` (`room`,`joined`);--> statement-breakpoint
CREATE TABLE `rooms` (
	`code` text PRIMARY KEY NOT NULL,
	`host` text NOT NULL,
	`phase` text NOT NULL,
	`round` integer NOT NULL,
	`seeker` text NOT NULL,
	`hide_until` integer NOT NULL,
	`end_at` integer NOT NULL,
	`result` text NOT NULL,
	`updated` integer NOT NULL
);
