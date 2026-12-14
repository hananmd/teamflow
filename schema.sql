-- TeamFlow MySQL 8.0 Schema
-- Matches Entity Framework Core configuration in backend/TeamFlow.Api/Data/AppDbContext.cs

CREATE DATABASE IF NOT EXISTS `teamflow`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE `teamflow`;

CREATE TABLE IF NOT EXISTS `Users` (
  `Id` INT NOT NULL AUTO_INCREMENT,
  `FirebaseUid` VARCHAR(128) NOT NULL,
  `Name` VARCHAR(120) NOT NULL,
  `Email` VARCHAR(255) NOT NULL,
  `CreatedAt` DATETIME(6) NOT NULL,
  CONSTRAINT `PK_Users` PRIMARY KEY (`Id`),
  CONSTRAINT `UX_Users_FirebaseUid` UNIQUE (`FirebaseUid`),
  CONSTRAINT `UX_Users_Email` UNIQUE (`Email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `Projects` (
  `Id` INT NOT NULL AUTO_INCREMENT,
  `Name` VARCHAR(150) NOT NULL,
  `Description` VARCHAR(1000) NULL,
  `OwnerId` INT NOT NULL,
  `CreatedAt` DATETIME(6) NOT NULL,
  CONSTRAINT `PK_Projects` PRIMARY KEY (`Id`),
  CONSTRAINT `FK_Projects_Users_OwnerId`
    FOREIGN KEY (`OwnerId`) REFERENCES `Users` (`Id`) ON DELETE RESTRICT,
  INDEX `IX_Projects_OwnerId` (`OwnerId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `ProjectMembers` (
  `Id` INT NOT NULL AUTO_INCREMENT,
  `ProjectId` INT NOT NULL,
  `UserId` INT NOT NULL,
  `Role` VARCHAR(20) NOT NULL,
  `JoinedAt` DATETIME(6) NOT NULL,
  CONSTRAINT `PK_ProjectMembers` PRIMARY KEY (`Id`),
  CONSTRAINT `UX_ProjectMembers_ProjectId_UserId` UNIQUE (`ProjectId`, `UserId`),
  CONSTRAINT `CHK_ProjectMembers_Role` CHECK (`Role` IN ('Owner', 'Member')),
  CONSTRAINT `FK_ProjectMembers_Projects_ProjectId`
    FOREIGN KEY (`ProjectId`) REFERENCES `Projects` (`Id`) ON DELETE CASCADE,
  CONSTRAINT `FK_ProjectMembers_Users_UserId`
    FOREIGN KEY (`UserId`) REFERENCES `Users` (`Id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `Tasks` (
  `Id` INT NOT NULL AUTO_INCREMENT,
  `ProjectId` INT NOT NULL,
  `Title` VARCHAR(200) NOT NULL,
  `Description` VARCHAR(2000) NULL,
  `Status` VARCHAR(30) NOT NULL,
  `Priority` VARCHAR(20) NOT NULL,
  `DueDate` DATE NULL,
  `AssigneeId` INT NULL,
  `CreatedAt` DATETIME(6) NOT NULL,
  `UpdatedAt` DATETIME(6) NOT NULL,
  CONSTRAINT `PK_Tasks` PRIMARY KEY (`Id`),
  CONSTRAINT `CHK_Tasks_Status` CHECK (`Status` IN ('To Do', 'In Progress', 'Done')),
  CONSTRAINT `CHK_Tasks_Priority` CHECK (`Priority` IN ('Low', 'Medium', 'High')),
  CONSTRAINT `FK_Tasks_Projects_ProjectId`
    FOREIGN KEY (`ProjectId`) REFERENCES `Projects` (`Id`) ON DELETE CASCADE,
  CONSTRAINT `FK_Tasks_Users_AssigneeId`
    FOREIGN KEY (`AssigneeId`) REFERENCES `Users` (`Id`) ON DELETE SET NULL,
  INDEX `IX_Tasks_ProjectId_Priority_Status` (`ProjectId`, `Priority`, `Status`),
  INDEX `IX_Tasks_AssigneeId_Status_DueDate` (`AssigneeId`, `Status`, `DueDate`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
