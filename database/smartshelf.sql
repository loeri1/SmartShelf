-- SmartShelf MySQL export. Generated from the actual configured database.
SET FOREIGN_KEY_CHECKS=0;

CREATE TABLE `alerts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'open',
  `quantity` int unsigned NOT NULL,
  `urgent` tinyint NOT NULL DEFAULT '0',
  `productId` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_2c64177b910f1688961c3bdfc4f` (`productId`),
  CONSTRAINT `FK_2c64177b910f1688961c3bdfc4f` FOREIGN KEY (`productId`) REFERENCES `products` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `audit_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `expected` int unsigned NOT NULL,
  `counted` int unsigned NOT NULL,
  `auditId` int NOT NULL,
  `productId` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_8ff0eaa4edbd74b60a394deae0` (`auditId`,`productId`),
  KEY `FK_7fb23bae2f197ac4e11b89c7ee5` (`productId`),
  CONSTRAINT `FK_7fb23bae2f197ac4e11b89c7ee5` FOREIGN KEY (`productId`) REFERENCES `products` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `FK_86df9faa2501d70a29e17686dcf` FOREIGN KEY (`auditId`) REFERENCES `audit_sessions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `audit_sessions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'open',
  `reason` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `locationId` int NOT NULL,
  `creatorId` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_c621dd6270ae0f771df4c832301` (`locationId`),
  KEY `FK_00e0ee67e267e2cf735596a7954` (`creatorId`),
  CONSTRAINT `FK_00e0ee67e267e2cf735596a7954` FOREIGN KEY (`creatorId`) REFERENCES `users` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `FK_c621dd6270ae0f771df4c832301` FOREIGN KEY (`locationId`) REFERENCES `locations` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `categories` (
  `id` int NOT NULL AUTO_INCREMENT,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_8b0be371d28245da6e4f4b6187` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `categories` (`id`,`createdAt`,`updatedAt`,`name`) VALUES (1,'2026-11-07 14:30:24.232','2026-11-07 14:30:24.232','Demo pantry');

CREATE TABLE `locations` (
  `id` int NOT NULL AUTO_INCREMENT,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `kind` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'store',
  `active` tinyint NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_227023051ab1fedef7a3b6c7e2` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `locations` (`id`,`createdAt`,`updatedAt`,`name`,`kind`,`active`) VALUES (1,'2026-11-07 14:30:24.241','2026-11-07 14:30:24.241','Demo: Main warehouse','warehouse',1);
INSERT INTO `locations` (`id`,`createdAt`,`updatedAt`,`name`,`kind`,`active`) VALUES (2,'2026-11-07 14:30:24.245','2026-11-07 14:30:24.245','Demo: Store floor','store',1);

CREATE TABLE `migrations` (
  `id` int NOT NULL AUTO_INCREMENT,
  `timestamp` bigint NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `migrations` (`id`,`timestamp`,`name`) VALUES (1,'1760000000000','InitialSchema1760000000000');
INSERT INTO `migrations` (`id`,`timestamp`,`name`) VALUES (2,'1760000001000','OperationKeys1760000001000');
INSERT INTO `migrations` (`id`,`timestamp`,`name`) VALUES (3,'1795737600000','LabSales1795737600000');

CREATE TABLE `notification_attempts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `recipient` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `mode` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `detail` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `alertId` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_8668a8c2a294ff75f4c689bcd1c` (`alertId`),
  CONSTRAINT `FK_8668a8c2a294ff75f4c689bcd1c` FOREIGN KEY (`alertId`) REFERENCES `alerts` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `operation_keys` (
  `id` int NOT NULL AUTO_INCREMENT,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `key` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `actorId` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_6cd837b9024e1eefcaa5c62cae` (`key`),
  KEY `FK_957bec294e9fe9a7ad482a004f9` (`actorId`),
  CONSTRAINT `FK_957bec294e9fe9a7ad482a004f9` FOREIGN KEY (`actorId`) REFERENCES `users` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `product_suppliers` (
  `productsId` int NOT NULL,
  `suppliersId` int NOT NULL,
  PRIMARY KEY (`productsId`,`suppliersId`),
  KEY `IDX_8b1bff9eb36dbdf23aed758b7d` (`productsId`),
  KEY `IDX_707f2b3f1ed045c060b69ae31d` (`suppliersId`),
  CONSTRAINT `FK_707f2b3f1ed045c060b69ae31de` FOREIGN KEY (`suppliersId`) REFERENCES `suppliers` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `FK_8b1bff9eb36dbdf23aed758b7d8` FOREIGN KEY (`productsId`) REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `product_suppliers` (`productsId`,`suppliersId`) VALUES (1,1);
INSERT INTO `product_suppliers` (`productsId`,`suppliersId`) VALUES (2,1);
INSERT INTO `product_suppliers` (`productsId`,`suppliersId`) VALUES (3,1);
INSERT INTO `product_suppliers` (`productsId`,`suppliersId`) VALUES (4,1);
INSERT INTO `product_suppliers` (`productsId`,`suppliersId`) VALUES (5,1);
INSERT INTO `product_suppliers` (`productsId`,`suppliersId`) VALUES (6,1);

CREATE TABLE `products` (
  `id` int NOT NULL AUTO_INCREMENT,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `sku` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `barcode` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `unit` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'piece',
  `cost` decimal(14,2) NOT NULL,
  `price` decimal(14,2) NOT NULL,
  `reorderThreshold` int unsigned NOT NULL DEFAULT '5',
  `targetStock` int unsigned NOT NULL DEFAULT '30',
  `active` tinyint NOT NULL DEFAULT '1',
  `categoryId` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_c44ac33a05b144dd0d9ddcf932` (`sku`),
  UNIQUE KEY `IDX_adfc522baf9d9b19cd7d9461b7` (`barcode`),
  KEY `FK_ff56834e735fa78a15d0cf21926` (`categoryId`),
  CONSTRAINT `FK_ff56834e735fa78a15d0cf21926` FOREIGN KEY (`categoryId`) REFERENCES `categories` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `products` (`id`,`createdAt`,`updatedAt`,`name`,`description`,`sku`,`barcode`,`unit`,`cost`,`price`,`reorderThreshold`,`targetStock`,`active`,`categoryId`) VALUES (1,'2026-11-07 14:30:24.250','2026-11-07 14:30:24.250','Demo: Arabica Coffee 250g','Sample data for local demonstration','DEMO-1001','4800000001001','piece','65.00','99.00',8,40,1,1);
INSERT INTO `products` (`id`,`createdAt`,`updatedAt`,`name`,`description`,`sku`,`barcode`,`unit`,`cost`,`price`,`reorderThreshold`,`targetStock`,`active`,`categoryId`) VALUES (2,'2026-11-07 14:30:24.268','2026-11-07 14:30:24.268','Demo: Oat Milk 1L','Sample data for local demonstration','DEMO-1002','4800000001002','piece','95.00','139.00',8,40,1,1);
INSERT INTO `products` (`id`,`createdAt`,`updatedAt`,`name`,`description`,`sku`,`barcode`,`unit`,`cost`,`price`,`reorderThreshold`,`targetStock`,`active`,`categoryId`) VALUES (3,'2026-11-07 14:30:24.280','2026-11-07 14:30:24.280','Demo: Sea Salt Crackers','Sample data for local demonstration','DEMO-1003','4800000001003','piece','125.00','179.00',8,40,1,1);
INSERT INTO `products` (`id`,`createdAt`,`updatedAt`,`name`,`description`,`sku`,`barcode`,`unit`,`cost`,`price`,`reorderThreshold`,`targetStock`,`active`,`categoryId`) VALUES (4,'2026-11-07 14:30:24.289','2026-11-07 14:30:24.289','Demo: Wildflower Honey','Sample data for local demonstration','DEMO-1004','4800000001004','piece','155.00','219.00',8,40,1,1);
INSERT INTO `products` (`id`,`createdAt`,`updatedAt`,`name`,`description`,`sku`,`barcode`,`unit`,`cost`,`price`,`reorderThreshold`,`targetStock`,`active`,`categoryId`) VALUES (5,'2026-11-07 14:30:24.297','2026-11-07 14:30:24.297','Demo: Jasmine Rice 1kg','Sample data for local demonstration','DEMO-1005','4800000001005','piece','185.00','259.00',8,40,1,1);
INSERT INTO `products` (`id`,`createdAt`,`updatedAt`,`name`,`description`,`sku`,`barcode`,`unit`,`cost`,`price`,`reorderThreshold`,`targetStock`,`active`,`categoryId`) VALUES (6,'2026-11-07 14:30:24.305','2026-11-07 14:30:24.305','Demo: Green Tea 20 bags','Sample data for local demonstration','DEMO-1006','4800000001006','piece','215.00','299.00',8,40,1,1);

CREATE TABLE `purchase_order_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `quantity` int unsigned NOT NULL,
  `received` int unsigned NOT NULL DEFAULT '0',
  `unitCost` decimal(14,2) NOT NULL,
  `orderId` int NOT NULL,
  `productId` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_e1c67775a58475279c969dbb5e` (`orderId`,`productId`),
  KEY `FK_f87b1b82a3aff16d1cb5e49a656` (`productId`),
  CONSTRAINT `FK_54f091ac178a327155e9424a705` FOREIGN KEY (`orderId`) REFERENCES `purchase_orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `FK_f87b1b82a3aff16d1cb5e49a656` FOREIGN KEY (`productId`) REFERENCES `products` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `purchase_orders` (
  `id` int NOT NULL AUTO_INCREMENT,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `status` enum('draft','submitted','approved','partially_received','received','cancelled') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'draft',
  `automatic` tinyint NOT NULL DEFAULT '0',
  `supplierId` int NOT NULL,
  `locationId` int NOT NULL,
  `creatorId` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_0c3ff892a9f2ed16f59d31cccae` (`supplierId`),
  KEY `FK_4ac218c6fcfb2e3e9a638097aca` (`locationId`),
  KEY `FK_a283475878ea10d6756700a702a` (`creatorId`),
  CONSTRAINT `FK_0c3ff892a9f2ed16f59d31cccae` FOREIGN KEY (`supplierId`) REFERENCES `suppliers` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `FK_4ac218c6fcfb2e3e9a638097aca` FOREIGN KEY (`locationId`) REFERENCES `locations` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `FK_a283475878ea10d6756700a702a` FOREIGN KEY (`creatorId`) REFERENCES `users` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `receipt_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `quantity` int unsigned NOT NULL,
  `receiptId` int NOT NULL,
  `orderItemId` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_44ebeb9f67a4d4ccd7c9d3c275e` (`receiptId`),
  KEY `FK_ed1c09e7ce8564dfe865de545c6` (`orderItemId`),
  CONSTRAINT `FK_44ebeb9f67a4d4ccd7c9d3c275e` FOREIGN KEY (`receiptId`) REFERENCES `receipts` (`id`) ON DELETE CASCADE,
  CONSTRAINT `FK_ed1c09e7ce8564dfe865de545c6` FOREIGN KEY (`orderItemId`) REFERENCES `purchase_order_items` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `receipts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `idempotencyKey` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `orderId` int NOT NULL,
  `actorId` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_594b2fe49d48dd54382cf000de` (`idempotencyKey`),
  KEY `FK_d02da16abce2f669423eefd5b36` (`orderId`),
  KEY `FK_4beede0da9b6676bf91f6ed11a6` (`actorId`),
  CONSTRAINT `FK_4beede0da9b6676bf91f6ed11a6` FOREIGN KEY (`actorId`) REFERENCES `users` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `FK_d02da16abce2f669423eefd5b36` FOREIGN KEY (`orderId`) REFERENCES `purchase_orders` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `reports` (
  `id` int NOT NULL AUTO_INCREMENT,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `kind` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `from` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `to` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `storage` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `key` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `archiveError` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `summary` json NOT NULL,
  `locationId` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_2977a6631900cfd429687f0d6d2` (`locationId`),
  CONSTRAINT `FK_2977a6631900cfd429687f0d6d2` FOREIGN KEY (`locationId`) REFERENCES `locations` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `sales` (
  `id` int NOT NULL AUTO_INCREMENT,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `productId` int NOT NULL,
  `processedById` int NOT NULL,
  `locationId` int NOT NULL,
  `movementId` int NOT NULL,
  `quantitySold` int unsigned NOT NULL,
  `unitPriceAtSale` decimal(14,2) NOT NULL,
  `saleDate` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UQ_sales_movement` (`movementId`),
  KEY `FK_sales_product` (`productId`),
  KEY `FK_sales_user` (`processedById`),
  KEY `FK_sales_location` (`locationId`),
  CONSTRAINT `FK_sales_location` FOREIGN KEY (`locationId`) REFERENCES `locations` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `FK_sales_movement` FOREIGN KEY (`movementId`) REFERENCES `stock_movements` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `FK_sales_product` FOREIGN KEY (`productId`) REFERENCES `products` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `FK_sales_user` FOREIGN KEY (`processedById`) REFERENCES `users` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `settings` (
  `id` int NOT NULL AUTO_INCREMENT,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `autoPurchaseOrders` tinyint NOT NULL DEFAULT '0',
  `smsEnabled` tinyint NOT NULL DEFAULT '0',
  `urgentAt` int unsigned NOT NULL DEFAULT '0',
  `recipients` json NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `settings` (`id`,`createdAt`,`updatedAt`,`autoPurchaseOrders`,`smsEnabled`,`urgentAt`,`recipients`) VALUES (1,'2026-11-07 14:30:24.217','2026-11-07 14:30:24.217',0,0,0,'[]');

CREATE TABLE `stock_balances` (
  `id` int NOT NULL AUTO_INCREMENT,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `quantity` int unsigned NOT NULL DEFAULT '0',
  `productId` int NOT NULL,
  `locationId` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_02ec7f88ed62ac73e000a14fd2` (`productId`,`locationId`),
  KEY `FK_470a9cabf2249374921dc070283` (`locationId`),
  CONSTRAINT `FK_470a9cabf2249374921dc070283` FOREIGN KEY (`locationId`) REFERENCES `locations` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `FK_6840607b19b9f629d9c6845f31c` FOREIGN KEY (`productId`) REFERENCES `products` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `stock_balances` (`id`,`createdAt`,`updatedAt`,`quantity`,`productId`,`locationId`) VALUES (1,'2026-11-07 14:30:24.255','2026-11-07 14:30:24.255',20,1,1);
INSERT INTO `stock_balances` (`id`,`createdAt`,`updatedAt`,`quantity`,`productId`,`locationId`) VALUES (2,'2026-11-07 14:30:24.263','2026-11-07 14:30:24.263',10,1,2);
INSERT INTO `stock_balances` (`id`,`createdAt`,`updatedAt`,`quantity`,`productId`,`locationId`) VALUES (3,'2026-11-07 14:30:24.271','2026-11-07 14:30:24.271',23,2,1);
INSERT INTO `stock_balances` (`id`,`createdAt`,`updatedAt`,`quantity`,`productId`,`locationId`) VALUES (4,'2026-11-07 14:30:24.277','2026-11-07 14:30:24.277',2,2,2);
INSERT INTO `stock_balances` (`id`,`createdAt`,`updatedAt`,`quantity`,`productId`,`locationId`) VALUES (5,'2026-11-07 14:30:24.282','2026-11-07 14:30:24.282',26,3,1);
INSERT INTO `stock_balances` (`id`,`createdAt`,`updatedAt`,`quantity`,`productId`,`locationId`) VALUES (6,'2026-11-07 14:30:24.285','2026-11-07 14:30:24.285',12,3,2);
INSERT INTO `stock_balances` (`id`,`createdAt`,`updatedAt`,`quantity`,`productId`,`locationId`) VALUES (7,'2026-11-07 14:30:24.292','2026-11-07 14:30:24.292',29,4,1);
INSERT INTO `stock_balances` (`id`,`createdAt`,`updatedAt`,`quantity`,`productId`,`locationId`) VALUES (8,'2026-11-07 14:30:24.295','2026-11-07 14:30:24.295',13,4,2);
INSERT INTO `stock_balances` (`id`,`createdAt`,`updatedAt`,`quantity`,`productId`,`locationId`) VALUES (9,'2026-11-07 14:30:24.299','2026-11-07 14:30:24.299',32,5,1);
INSERT INTO `stock_balances` (`id`,`createdAt`,`updatedAt`,`quantity`,`productId`,`locationId`) VALUES (10,'2026-11-07 14:30:24.302','2026-11-07 14:30:24.302',14,5,2);
INSERT INTO `stock_balances` (`id`,`createdAt`,`updatedAt`,`quantity`,`productId`,`locationId`) VALUES (11,'2026-11-07 14:30:24.308','2026-11-07 14:30:24.308',35,6,1);
INSERT INTO `stock_balances` (`id`,`createdAt`,`updatedAt`,`quantity`,`productId`,`locationId`) VALUES (12,'2026-11-07 14:30:24.310','2026-11-07 14:30:24.310',15,6,2);

CREATE TABLE `stock_movements` (
  `id` int NOT NULL AUTO_INCREMENT,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `kind` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `delta` int NOT NULL,
  `balanceAfter` int unsigned NOT NULL,
  `unitCost` decimal(14,2) NOT NULL,
  `unitPrice` decimal(14,2) NOT NULL DEFAULT '0.00',
  `reason` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `reference` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `productId` int NOT NULL,
  `locationId` int NOT NULL,
  `actorId` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `IDX_f38d3033b7f70b32431f84c8b8` (`createdAt`),
  KEY `FK_a3acb59db67e977be45e382fc56` (`productId`),
  KEY `FK_50fab165d7aa9fea5f749b1574c` (`locationId`),
  KEY `FK_a1d647c826af0ed28b7f8b00a07` (`actorId`),
  CONSTRAINT `FK_50fab165d7aa9fea5f749b1574c` FOREIGN KEY (`locationId`) REFERENCES `locations` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `FK_a1d647c826af0ed28b7f8b00a07` FOREIGN KEY (`actorId`) REFERENCES `users` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `FK_a3acb59db67e977be45e382fc56` FOREIGN KEY (`productId`) REFERENCES `products` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `stock_movements` (`id`,`createdAt`,`updatedAt`,`kind`,`delta`,`balanceAfter`,`unitCost`,`unitPrice`,`reason`,`reference`,`productId`,`locationId`,`actorId`) VALUES (1,'2026-11-07 14:30:24.260','2026-11-07 14:30:24.260','intake',20,20,'65.00','0.00','Clearly labeled sample opening inventory','seed:1:1',1,1,1);
INSERT INTO `stock_movements` (`id`,`createdAt`,`updatedAt`,`kind`,`delta`,`balanceAfter`,`unitCost`,`unitPrice`,`reason`,`reference`,`productId`,`locationId`,`actorId`) VALUES (2,'2026-11-07 14:30:24.266','2026-11-07 14:30:24.266','intake',10,10,'65.00','0.00','Clearly labeled sample opening inventory','seed:1:2',1,2,1);
INSERT INTO `stock_movements` (`id`,`createdAt`,`updatedAt`,`kind`,`delta`,`balanceAfter`,`unitCost`,`unitPrice`,`reason`,`reference`,`productId`,`locationId`,`actorId`) VALUES (3,'2026-11-07 14:30:24.274','2026-11-07 14:30:24.274','intake',23,23,'95.00','0.00','Clearly labeled sample opening inventory','seed:2:1',2,1,1);
INSERT INTO `stock_movements` (`id`,`createdAt`,`updatedAt`,`kind`,`delta`,`balanceAfter`,`unitCost`,`unitPrice`,`reason`,`reference`,`productId`,`locationId`,`actorId`) VALUES (4,'2026-11-07 14:30:24.278','2026-11-07 14:30:24.278','intake',2,2,'95.00','0.00','Clearly labeled sample opening inventory','seed:2:2',2,2,1);
INSERT INTO `stock_movements` (`id`,`createdAt`,`updatedAt`,`kind`,`delta`,`balanceAfter`,`unitCost`,`unitPrice`,`reason`,`reference`,`productId`,`locationId`,`actorId`) VALUES (5,'2026-11-07 14:30:24.284','2026-11-07 14:30:24.284','intake',26,26,'125.00','0.00','Clearly labeled sample opening inventory','seed:3:1',3,1,1);
INSERT INTO `stock_movements` (`id`,`createdAt`,`updatedAt`,`kind`,`delta`,`balanceAfter`,`unitCost`,`unitPrice`,`reason`,`reference`,`productId`,`locationId`,`actorId`) VALUES (6,'2026-11-07 14:30:24.287','2026-11-07 14:30:24.287','intake',12,12,'125.00','0.00','Clearly labeled sample opening inventory','seed:3:2',3,2,1);
INSERT INTO `stock_movements` (`id`,`createdAt`,`updatedAt`,`kind`,`delta`,`balanceAfter`,`unitCost`,`unitPrice`,`reason`,`reference`,`productId`,`locationId`,`actorId`) VALUES (7,'2026-11-07 14:30:24.293','2026-11-07 14:30:24.293','intake',29,29,'155.00','0.00','Clearly labeled sample opening inventory','seed:4:1',4,1,1);
INSERT INTO `stock_movements` (`id`,`createdAt`,`updatedAt`,`kind`,`delta`,`balanceAfter`,`unitCost`,`unitPrice`,`reason`,`reference`,`productId`,`locationId`,`actorId`) VALUES (8,'2026-11-07 14:30:24.296','2026-11-07 14:30:24.296','intake',13,13,'155.00','0.00','Clearly labeled sample opening inventory','seed:4:2',4,2,1);
INSERT INTO `stock_movements` (`id`,`createdAt`,`updatedAt`,`kind`,`delta`,`balanceAfter`,`unitCost`,`unitPrice`,`reason`,`reference`,`productId`,`locationId`,`actorId`) VALUES (9,'2026-11-07 14:30:24.300','2026-11-07 14:30:24.300','intake',32,32,'185.00','0.00','Clearly labeled sample opening inventory','seed:5:1',5,1,1);
INSERT INTO `stock_movements` (`id`,`createdAt`,`updatedAt`,`kind`,`delta`,`balanceAfter`,`unitCost`,`unitPrice`,`reason`,`reference`,`productId`,`locationId`,`actorId`) VALUES (10,'2026-11-07 14:30:24.303','2026-11-07 14:30:24.303','intake',14,14,'185.00','0.00','Clearly labeled sample opening inventory','seed:5:2',5,2,1);
INSERT INTO `stock_movements` (`id`,`createdAt`,`updatedAt`,`kind`,`delta`,`balanceAfter`,`unitCost`,`unitPrice`,`reason`,`reference`,`productId`,`locationId`,`actorId`) VALUES (11,'2026-11-07 14:30:24.309','2026-11-07 14:30:24.309','intake',35,35,'215.00','0.00','Clearly labeled sample opening inventory','seed:6:1',6,1,1);
INSERT INTO `stock_movements` (`id`,`createdAt`,`updatedAt`,`kind`,`delta`,`balanceAfter`,`unitCost`,`unitPrice`,`reason`,`reference`,`productId`,`locationId`,`actorId`) VALUES (12,'2026-11-07 14:30:24.312','2026-11-07 14:30:24.312','intake',15,15,'215.00','0.00','Clearly labeled sample opening inventory','seed:6:2',6,2,1);

CREATE TABLE `suppliers` (
  `id` int NOT NULL AUTO_INCREMENT,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `contactPerson` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `email` varchar(190) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `phone` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `address` varchar(300) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `active` tinyint NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `suppliers` (`id`,`createdAt`,`updatedAt`,`name`,`contactPerson`,`email`,`phone`,`address`,`active`) VALUES (1,'2026-11-07 14:30:24.236','2026-11-07 14:30:24.236','Demo: Northstar Distribution','Sample contact','supplier@example.test','','Sample address',1);

CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(190) COLLATE utf8mb4_unicode_ci NOT NULL,
  `passwordHash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('manager','purchasing','clerk') COLLATE utf8mb4_unicode_ci NOT NULL,
  `active` tinyint NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_97672ac88f789774dd47f7c8be` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `users` (`id`,`createdAt`,`updatedAt`,`name`,`email`,`passwordHash`,`role`,`active`) VALUES (1,'2026-11-07 14:30:24.194','2026-11-07 14:30:24.194','Redacted user 1','redacted-1@example.test','DISABLED-EXPORT-PLACEHOLDER','manager',0);
SET FOREIGN_KEY_CHECKS=1;
-- Users redacted and disabled for privacy; IDs preserved for foreign keys. Run db:seed after import. For a full backup use mysqldump securely.
