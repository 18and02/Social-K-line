CREATE TABLE `analyses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(255) NOT NULL,
	`chatPartnerName` varchar(100),
	`fileUrl` text NOT NULL,
	`fileKey` varchar(255) NOT NULL,
	`fileName` varchar(255) NOT NULL,
	`fileSize` int NOT NULL,
	`status` enum('pending','processing','completed','failed') NOT NULL DEFAULT 'pending',
	`errorMessage` text,
	`totalMessages` int DEFAULT 0,
	`startDate` timestamp,
	`endDate` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `analyses_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `analysisResults` (
	`id` int AUTO_INCREMENT NOT NULL,
	`analysisId` int NOT NULL,
	`overallAffection` float,
	`userInvestment` float,
	`partnerInvestment` float,
	`userEmotionalValue` float,
	`partnerEmotionalValue` float,
	`profitLossRatio` float,
	`userMessageCount` int DEFAULT 0,
	`partnerMessageCount` int DEFAULT 0,
	`userAvgResponseTime` float,
	`partnerAvgResponseTime` float,
	`userInitiativeCount` int DEFAULT 0,
	`partnerInitiativeCount` int DEFAULT 0,
	`aiAdvice` text,
	`klineData` json,
	`statisticsData` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `analysisResults_id` PRIMARY KEY(`id`),
	CONSTRAINT `analysisResults_analysisId_unique` UNIQUE(`analysisId`)
);
--> statement-breakpoint
CREATE TABLE `messages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`analysisId` int NOT NULL,
	`sender` varchar(100) NOT NULL,
	`content` text NOT NULL,
	`timestamp` timestamp NOT NULL,
	`messageLength` int NOT NULL,
	`sentiment` float,
	`affection` float,
	`emotionalValue` float,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `specialEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`analysisId` int NOT NULL,
	`eventType` enum('important_conversation','emotional_turning_point','long_silence','high_affection','low_affection','conflict','reconciliation') NOT NULL,
	`eventDate` timestamp NOT NULL,
	`description` text,
	`relatedMessageIds` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `specialEvents_id` PRIMARY KEY(`id`)
);
