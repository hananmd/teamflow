-- TeamFlow Sample Seed Data (MySQL 8.0)
-- Relative dates ensure overdue report queries always return realistic results.

USE `teamflow`;

INSERT INTO `Users` (`Id`, `FirebaseUid`, `Name`, `Email`, `CreatedAt`) VALUES
  (1, 'seed-uid-alice', 'Alice Morgan', 'alice.morgan@teamflow.local', UTC_TIMESTAMP(6)),
  (2, 'seed-uid-bob', 'Bob Chen', 'bob.chen@teamflow.local', UTC_TIMESTAMP(6)),
  (3, 'seed-uid-priya', 'Priya Patel', 'priya.patel@teamflow.local', UTC_TIMESTAMP(6))
ON DUPLICATE KEY UPDATE
  `Name` = VALUES(`Name`);

INSERT INTO `Projects` (`Id`, `Name`, `Description`, `OwnerId`, `CreatedAt`) VALUES
  (1, 'TeamFlow MVP', 'Core task board, authentication, and realtime comments launch.', 1, UTC_TIMESTAMP(6)),
  (2, 'Customer Portal', 'Self-service onboarding and support ticket tracking.', 2, UTC_TIMESTAMP(6))
ON DUPLICATE KEY UPDATE
  `Name` = VALUES(`Name`),
  `Description` = VALUES(`Description`);

INSERT INTO `ProjectMembers` (`ProjectId`, `UserId`, `Role`, `JoinedAt`) VALUES
  (1, 1, 'Owner', UTC_TIMESTAMP(6)),
  (1, 2, 'Member', UTC_TIMESTAMP(6)),
  (1, 3, 'Member', UTC_TIMESTAMP(6)),
  (2, 2, 'Owner', UTC_TIMESTAMP(6)),
  (2, 1, 'Member', UTC_TIMESTAMP(6))
ON DUPLICATE KEY UPDATE
  `Role` = VALUES(`Role`);

INSERT INTO `Tasks` (`Id`, `ProjectId`, `Title`, `Description`, `Status`, `Priority`, `DueDate`, `AssigneeId`, `CreatedAt`, `UpdatedAt`) VALUES
  (1, 1, 'Configure Firebase Auth token verification', 'Verify Bearer ID tokens in ASP.NET Core middleware.', 'Done', 'High', DATE_SUB(UTC_DATE(), INTERVAL 4 DAY), 1, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6)),
  (2, 1, 'Finalize MySQL composite indexes', 'Add ProjectId/Priority/Status and AssigneeId/Status/DueDate indexes.', 'In Progress', 'High', DATE_SUB(UTC_DATE(), INTERVAL 2 DAY), 2, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6)),
  (3, 1, 'Fix mobile drawer backdrop z-index', 'Ensure sidebar drawer closes cleanly on mobile viewports.', 'To Do', 'Medium', DATE_SUB(UTC_DATE(), INTERVAL 1 DAY), 2, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6)),
  (4, 1, 'Publish Firestore security rules', 'Restrict task comments to project memberUids.', 'To Do', 'High', DATE_SUB(UTC_DATE(), INTERVAL 3 DAY), 3, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6)),
  (5, 1, 'Add task search debounce', 'Prevent stale fetch races with AbortController.', 'In Progress', 'Medium', DATE_ADD(UTC_DATE(), INTERVAL 2 DAY), 1, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6)),
  (6, 1, 'Write API integration checklist', 'Cover every REST endpoint in api-requests.http.', 'To Do', 'Low', DATE_ADD(UTC_DATE(), INTERVAL 5 DAY), 3, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6)),
  (7, 2, 'Audit portal login redirects', 'Confirm unauthenticated users return to /login.', 'In Progress', 'High', DATE_SUB(UTC_DATE(), INTERVAL 2 DAY), 1, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6)),
  (8, 2, 'Design empty project state banner', 'Show clear Create Project call to action.', 'Done', 'Low', DATE_SUB(UTC_DATE(), INTERVAL 1 DAY), 2, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6)),
  (9, 2, 'Prepare release smoke tests', 'Verify projects, tasks, comments, and overdue reports end to end.', 'To Do', 'Medium', DATE_ADD(UTC_DATE(), INTERVAL 4 DAY), 2, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))
ON DUPLICATE KEY UPDATE
  `Title` = VALUES(`Title`),
  `Status` = VALUES(`Status`),
  `Priority` = VALUES(`Priority`),
  `DueDate` = VALUES(`DueDate`),
  `AssigneeId` = VALUES(`AssigneeId`),
  `UpdatedAt` = UTC_TIMESTAMP(6);
