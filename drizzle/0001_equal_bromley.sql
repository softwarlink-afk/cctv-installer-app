CREATE TABLE `camera_placements` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`equipmentId` int,
	`label` varchar(100),
	`cameraType` varchar(32) NOT NULL DEFAULT 'dome',
	`x` float NOT NULL,
	`y` float NOT NULL,
	`rotation` float NOT NULL DEFAULT 0,
	`fovAngle` float NOT NULL DEFAULT 90,
	`fovRange` float NOT NULL DEFAULT 80,
	`color` varchar(16) DEFAULT '#3b82f6',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `camera_placements_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `company_profiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`companyName` varchar(255) NOT NULL DEFAULT 'My Company',
	`address` text,
	`phone` varchar(64),
	`email` varchar(320),
	`website` varchar(255),
	`logoUrl` text,
	`taxNumber` varchar(64),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `company_profiles_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `dvr_placements` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`equipmentId` int,
	`label` varchar(100) DEFAULT 'DVR/NVR',
	`x` float NOT NULL,
	`y` float NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `dvr_placements_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `equipment` (
	`id` int AUTO_INCREMENT NOT NULL,
	`categoryId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`model` varchar(128),
	`brand` varchar(128),
	`description` text,
	`specs` json,
	`unitPrice` float NOT NULL DEFAULT 0,
	`currency` varchar(8) DEFAULT 'USD',
	`imageUrl` text,
	`isActive` boolean NOT NULL DEFAULT true,
	`cameraType` varchar(32),
	`defaultFovAngle` float,
	`defaultFovRange` float,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `equipment_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `equipment_categories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`slug` varchar(100) NOT NULL,
	`icon` varchar(64),
	`sortOrder` int DEFAULT 0,
	CONSTRAINT `equipment_categories_id` PRIMARY KEY(`id`),
	CONSTRAINT `equipment_categories_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `projects` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`clientName` varchar(255),
	`clientAddress` text,
	`clientPhone` varchar(64),
	`clientEmail` varchar(320),
	`description` text,
	`status` enum('draft','active','completed','archived') NOT NULL DEFAULT 'draft',
	`floorPlanImageUrl` text,
	`canvasData` json,
	`canvasWidth` int DEFAULT 1200,
	`canvasHeight` int DEFAULT 800,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `projects_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `quotation_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`quotationId` int NOT NULL,
	`equipmentId` int,
	`description` varchar(255) NOT NULL,
	`quantity` int NOT NULL DEFAULT 1,
	`unitPrice` float NOT NULL DEFAULT 0,
	`totalPrice` float NOT NULL DEFAULT 0,
	`sortOrder` int DEFAULT 0,
	CONSTRAINT `quotation_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `quotations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`userId` int NOT NULL,
	`quotationNumber` varchar(64) NOT NULL,
	`status` enum('draft','sent','accepted','rejected') NOT NULL DEFAULT 'draft',
	`validUntil` timestamp,
	`notes` text,
	`termsAndConditions` text,
	`laborCost` float DEFAULT 0,
	`discountPercent` float DEFAULT 0,
	`taxPercent` float DEFAULT 0,
	`subtotal` float DEFAULT 0,
	`total` float DEFAULT 0,
	`currency` varchar(8) DEFAULT 'USD',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `quotations_id` PRIMARY KEY(`id`)
);
