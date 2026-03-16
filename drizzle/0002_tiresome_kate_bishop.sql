ALTER TABLE `analyses` ADD `progress` int DEFAULT 0;--> statement-breakpoint
ALTER TABLE `analyses` ADD `progressMessage` varchar(255);--> statement-breakpoint
ALTER TABLE `analyses` ADD `analysisMode` enum('fast','full') DEFAULT 'fast' NOT NULL;