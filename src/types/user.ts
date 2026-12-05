
export type UserRole = "player" | "admin";

export interface CurrentUser {
    id: string;
    name: string;
    email: string;
    role: UserRole;
}