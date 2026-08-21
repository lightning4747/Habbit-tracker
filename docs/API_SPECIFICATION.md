# API Specification

## 1. Global API Conventions

This document defines the HTTP REST API contract for the habit-tracking application backend.

Cross-references:
* Functional Requirements: [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md)
* Non-Functional Requirements: [NON_FUNCTIONAL_REQUIREMENTS.md](Requirements/NON_FUNCTIONAL_REQUIREMENTS.md)
* System Architecture: [ARCHITECTURE.md](ARCHITECTURE.md)
* Database Design: [DB-DESIGN.md](DB-DESIGN.md)
* Tech Stack: [Tech-stack.md](Tech-stack.md)

### 1.1 Shared Conventions

* **Base Path**: `/api`
* **Content Type**: `application/json`
* **Authentication**: Bearer JWT token in HTTP `Authorization` header (`Authorization: Bearer <token>`).
* **Date & Time**: ISO 8601 strings in UTC (`YYYY-MM-DDTHH:mm:ss.sssZ`). Dates without time use `YYYY-MM-DD`.
* **Resource Isolation**: All operations are implicitly scoped to the authenticated user. Requesting a resource ID owned by another user returns `404 Not Found`.

### 1.2 Standard Response Structure

#### Success Response
```json
{
  "success": true,
  "data": {}
}
```

#### Error Response
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable error description",
    "details": [
      {
        "field": "fieldName",
        "message": "Specific field error details"
      }
    ]
  }
}
```

---

## 2. Authentication & User Endpoints

### 2.1 Register User
* **Method & Path**: `POST /api/auth/register`
* **Purpose**: Register a new user account.
* **Auth**: Public
* **Request Body**:
  ```json
  {
    "email": "user@example.com",
    "password": "Password123!"
  }
  ```
* **Success Response (201 Created)**:
  ```json
  {
    "success": true,
    "data": {
      "user": {
        "id": "123e4567-e89b-12d3-a456-426614174000",
        "email": "user@example.com"
      },
      "accessToken": "eyJhbGci..."
    }
  }
  ```
* **Errors**: `400 BAD_REQUEST`, `409 EMAIL_ALREADY_EXISTS`.

### 2.2 Login User
* **Method & Path**: `POST /api/auth/login`
* **Purpose**: Authenticate user and issue JWT access token.
* **Auth**: Public
* **Request Body**:
  ```json
  {
    "email": "user@example.com",
    "password": "Password123!"
  }
  ```
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "user": {
        "id": "123e4567-e89b-12d3-a456-426614174000",
        "email": "user@example.com"
      },
      "accessToken": "eyJhbGci..."
    }
  }
  ```
* **Errors**: `400 BAD_REQUEST`, `401 INVALID_CREDENTIALS`.

### 2.3 Refresh Access Token
* **Method & Path**: `POST /api/auth/refresh`
* **Purpose**: Issue a new 15-minute Access JWT using the valid 30-day `refreshToken` cookie as defined in [AUTHENTICATION_AND_AUTHORIZATION.md](AUTHENTICATION_AND_AUTHORIZATION.md#2-authentication-model--dual-token-strategy).
* **Auth**: Public (verifies `HttpOnly` cookie)
* **Headers/Cookies**: Reads `refreshToken` cookie.
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "accessToken": "eyJhbGci..."
    }
  }
  ```
* **Response Headers**: Sets updated `refreshToken` cookie (`Set-Cookie: refreshToken=...; HttpOnly; Secure; SameSite=Strict`).
* **Errors**: `401 UNAUTHORIZED`.

### 2.4 Logout User
* **Method & Path**: `POST /api/auth/logout`
* **Purpose**: Invalidate current session refresh token in database and clear refresh cookie.
* **Auth**: Required
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "message": "Logged out successfully"
    }
  }
  ```
* **Response Headers**: Clears `refreshToken` cookie (`Set-Cookie: refreshToken=; Max-Age=0`).

### 2.4 Get Current User Profile
* **Method & Path**: `GET /api/user/profile`
* **Purpose**: Retrieve authenticated user profile and preferences (timezone, week start, theme).
* **Auth**: Required
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "email": "user@example.com",
      "timezone": "UTC",
      "weekStart": "sunday",
      "theme": "dark"
    }
  }
  ```

### 2.5 Update User Preferences
* **Method & Path**: `PATCH /api/user/preferences`
* **Purpose**: Update user preferences as defined in [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md#18-user-preferences).
* **Auth**: Required
* **Request Body**:
  ```json
  {
    "timezone": "America/New_York",
    "weekStart": "monday",
    "theme": "light"
  }
  ```
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "timezone": "America/New_York",
      "weekStart": "monday",
      "theme": "light"
    }
  }
  ```
* **Errors**: `400 BAD_REQUEST`.

---

## 3. Habit Endpoints

### 3.1 Create Habit
* **Method & Path**: `POST /api/habits`
* **Purpose**: Create a habit as defined in [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md#32-habit).
* **Auth**: Required
* **Request Body**:
  ```json
  {
    "name": "Gym Workout",
    "description": "3 times per week",
    "goalId": "123e4567-e89b-12d3-a456-426614174001",
    "scheduleType": "weekly",
    "scheduleConfig": {
      "targetCount": 3
    }
  }
  ```
* **Success Response (201 Created)**:
  ```json
  {
    "success": true,
    "data": {
      "id": "123e4567-e89b-12d3-a456-426614174002",
      "name": "Gym Workout",
      "description": "3 times per week",
      "goalId": "123e4567-e89b-12d3-a456-426614174001",
      "scheduleType": "weekly",
      "scheduleConfig": { "targetCount": 3 },
      "isActive": true,
      "createdAt": "2026-08-21T22:00:00.000Z",
      "updatedAt": "2026-08-21T22:00:00.000Z"
    }
  }
  ```
* **Errors**: `400 BAD_REQUEST`, `404 GOAL_NOT_FOUND`.

### 3.2 List Habits
* **Method & Path**: `GET /api/habits`
* **Purpose**: List habits belonging to authenticated user.
* **Auth**: Required
* **Query Parameters**:
  * `goalId` (optional UUID) - Filter habits by goal.
  * `isActive` (optional boolean) - Filter by active status.
* **Success Response (200 OK)**: Returns list of habit objects.

### 3.3 Get Habit Detail
* **Method & Path**: `GET /api/habits/:id`
* **Purpose**: Get habit detail view data as specified in [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md#10-habit-detail-view).
* **Auth**: Required
* **Success Response (200 OK)**: Returns complete habit entity with current goal assignment and schedule.
* **Errors**: `404 NOT_FOUND`.

### 3.4 Update Habit
* **Method & Path**: `PATCH /api/habits/:id`
* **Purpose**: Update habit properties, schedule, or goal assignment. Updating schedule affects future occurrences only as specified in [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md#161-schedule-changes).
* **Auth**: Required
* **Request Body**:
  ```json
  {
    "name": "Gym Workout Updated",
    "goalId": null,
    "scheduleType": "daily",
    "scheduleConfig": {}
  }
  ```
* **Success Response (200 OK)**: Updated habit object.
* **Errors**: `400 BAD_REQUEST`, `404 NOT_FOUND`.

### 3.5 Deactivate or Delete Habit
* **Method & Path**: `DELETE /api/habits/:id`
* **Purpose**: Soft delete or deactivate a habit without erasing historical occurrences as specified in [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md#19-data-integrity-rules).
* **Auth**: Required
* **Query Parameters**:
  * `mode` (optional: `deactivate` | `delete`, default `deactivate`).
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "id": "123e4567-e89b-12d3-a456-426614174002",
      "isActive": false
    }
  }
  ```
* **Errors**: `404 NOT_FOUND`.

---

## 4. Goal Endpoints

### 4.1 Create Goal
* **Method & Path**: `POST /api/goals`
* **Purpose**: Create a goal grouping as defined in [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md#81-goal-creation).
* **Auth**: Required
* **Request Body**:
  ```json
  {
    "name": "Fitness",
    "description": "Physical fitness goals",
    "color": "#FF5733"
  }
  ```
* **Success Response (201 Created)**: Returns created goal object.
* **Errors**: `400 BAD_REQUEST`.

### 4.2 List Goals
* **Method & Path**: `GET /api/goals`
* **Purpose**: List goals belonging to authenticated user.
* **Auth**: Required
* **Success Response (200 OK)**: Returns list of goals.

### 4.3 Get Goal Detail
* **Method & Path**: `GET /api/goals/:id`
* **Purpose**: Get goal detail including associated habits list as specified in [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md#11-goal-detail-view).
* **Auth**: Required
* **Success Response (200 OK)**: Goal entity with array of associated child habit summaries.
* **Errors**: `404 NOT_FOUND`.

### 4.4 Update Goal
* **Method & Path**: `PATCH /api/goals/:id`
* **Purpose**: Update goal details.
* **Auth**: Required
* **Request Body**:
  ```json
  {
    "name": "Health & Fitness",
    "color": "#00FF00"
  }
  ```
* **Success Response (200 OK)**: Updated goal.
* **Errors**: `404 NOT_FOUND`.

### 4.5 Delete Goal
* **Method & Path**: `DELETE /api/goals/:id`
* **Purpose**: Delete a goal. Associated habits are unassigned (`goal_id = null`) without deleting the habits or historical completions.
* **Auth**: Required
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "message": "Goal deleted successfully"
    }
  }
  ```
* **Errors**: `404 NOT_FOUND`.

---

## 5. Occurrence & Tracking Endpoints

### 5.1 Get Today's Dashboard Occurrences
* **Method & Path**: `GET /api/occurrences/today`
* **Purpose**: Provide today's scheduled habits, completion states, and daily completion percentage as defined in [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md#12-dashboard--todays-view).
* **Auth**: Required
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "date": "2026-08-21",
      "dailyCompletionPercentage": 66.7,
      "occurrences": [
        {
          "id": "123e4567-e89b-12d3-a456-426614174003",
          "habitId": "123e4567-e89b-12d3-a456-426614174002",
          "habitName": "Gym Workout",
          "state": "pending",
          "targetDate": "2026-08-21"
        }
      ]
    }
  }
  ```

### 5.2 Query Occurrences by Date Range
* **Method & Path**: `GET /api/occurrences`
* **Purpose**: List occurrences within a specified date range.
* **Auth**: Required
* **Query Parameters**:
  * `startDate` (required ISO Date `YYYY-MM-DD`)
  * `endDate` (required ISO Date `YYYY-MM-DD`)
  * `habitId` (optional UUID)
* **Success Response (200 OK)**: Array of occurrence objects.
* **Errors**: `400 BAD_REQUEST`.

### 5.3 Complete Occurrence
* **Method & Path**: `POST /api/occurrences/:id/complete`
* **Purpose**: Mark a pending occurrence as completed with one tap as specified in [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md#52-completed).
* **Auth**: Required
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "id": "123e4567-e89b-12d3-a456-426614174003",
      "state": "completed",
      "completedAt": "2026-08-21T22:05:00.000Z"
    }
  }
  ```
* **Errors**: `404 NOT_FOUND`, `409 OCCURRENCE_EXPIRED`.

### 5.4 Skip Occurrence
* **Method & Path**: `POST /api/occurrences/:id/skip`
* **Purpose**: Manually mark an occurrence as skipped as specified in [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md#53-manually-skipped).
* **Auth**: Required
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "id": "123e4567-e89b-12d3-a456-426614174003",
      "state": "skipped",
      "skippedAt": "2026-08-21T22:05:00.000Z"
    }
  }
  ```
* **Errors**: `404 NOT_FOUND`, `409 OCCURRENCE_EXPIRED`.

### 5.5 Undo Occurrence State
* **Method & Path**: `POST /api/occurrences/:id/undo`
* **Purpose**: Revert a completed or manually skipped occurrence back to `pending` while within the editable window.
* **Auth**: Required
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "id": "123e4567-e89b-12d3-a456-426614174003",
      "state": "pending",
      "completedAt": null,
      "skippedAt": null
    }
  }
  ```
* **Errors**: `404 NOT_FOUND`, `409 OCCURRENCE_FINALIZED`.

---

## 6. Analytics Endpoints

### 6.1 Habit Analytics
* **Method & Path**: `GET /api/analytics/habits/:id`
* **Purpose**: Retrieve streaks, consistency metrics (30-day, 90-day, all-time), and weekly/monthly trends for a habit as specified in [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md#10-habit-detail-view).
* **Auth**: Required
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "habitId": "123e4567-e89b-12d3-a456-426614174002",
      "currentStreak": 4,
      "longestStreak": 12,
      "consistency": {
        "thirtyDay": 85.7,
        "ninetyDay": 88.0,
        "allTime": 90.2
      },
      "weeklySummary": {
        "scheduled": 3,
        "completed": 3,
        "skipped": 0
      }
    }
  }
  ```
* **Errors**: `404 NOT_FOUND`.

### 6.2 Goal Analytics
* **Method & Path**: `GET /api/analytics/goals/:id`
* **Purpose**: Retrieve aggregated goal consistency, streaks, and performance across child habits as specified in [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md#83-goal-aggregation).
* **Auth**: Required
* **Success Response (200 OK)**: Returns goal streak, consistency percentage, and aggregated habit performance metrics.
* **Errors**: `404 NOT_FOUND`.

### 6.3 Global Analytics Summary
* **Method & Path**: `GET /api/analytics/global`
* **Purpose**: Retrieve global weekly and monthly analytics summaries as specified in [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md#13-weekly-analytics).
* **Auth**: Required
* **Query Parameters**:
  * `period` (required: `weekly` | `monthly`)
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "period": "weekly",
      "completionPercentage": 82.5,
      "completedCount": 15,
      "skippedCount": 3,
      "scheduledCount": 18
    }
  }
  ```

### 6.4 Contribution Heatmap Data
* **Method & Path**: `GET /api/analytics/contribution-map`
* **Purpose**: Retrieve GitHub-style contribution heatmap data for Global, Goal, or Habit views as specified in [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md#9-contribution-visualization).
* **Auth**: Required
* **Query Parameters**:
  * `year` (required integer, e.g. 2026)
  * `habitId` (optional UUID)
  * `goalId` (optional UUID)
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "year": 2026,
      "cells": [
        {
          "date": "2026-08-21",
          "completionPercentage": 100.0,
          "hasScheduledActivity": true
        }
      ]
    }
  }
  ```

---

## 7. OpenAPI Integration Requirement

The NestJS backend must generate and serve the OpenAPI 3.0 specification at `/api/docs` using NestJS Swagger decorators (`@ApiTags`, `@ApiOperation`, `@ApiResponse`, `@ApiProperty`) on controllers and DTOs as specified in [Tech-stack.md](Tech-stack.md#2-core-stack).
