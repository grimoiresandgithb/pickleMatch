/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/types/user.ts
 *
 * This file defines the application's user and role data structures.
 * It describes the supported player and administrator roles and current user information.
 * The declarations establish a consistent representation of authenticated application users.
 * They support type checking in authorization and role-aware interfaces.
 * The output is TypeScript type information for user identity and access control.
 */


export type UserRole = "player" | "admin";

export interface CurrentUser {
    id: string;
    name: string;
    email: string;
    role: UserRole;
}