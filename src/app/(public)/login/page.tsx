/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/app/(public)/login/page.tsx
 *
 * This page provides the login interface.
 * It accepts the credentials entered by a visitor.
 * It uses the application's authentication flow to attempt sign-in.
 * It communicates the result and directs authenticated users toward protected functionality.
 * The output is a login form with appropriate navigation and feedback.
 */

"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function LoginPage() {

    const router = useRouter();

    // Form state
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    // Interface state
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    async function handleSubmit(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        setError("");
        setLoading(true);

        try {
            const supabase = createClient();

            const { data, error } =
                await supabase.auth.signInWithPassword({
                    email: email.trim().toLowerCase(),
                    password,
                });

            if (error) {
                console.error("Login failed:", error.message);
                throw new Error(error.message);
            }

            console.log("User returned:", !!data.user);
            console.log("Session returned:", !!data.session);

            if (!data.session) {
                throw new Error(
                    "Login succeeded but no session was created."
                );
            }

            router.replace("/dashboard");
            router.refresh();

        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Unable to log in."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <section className="max-w-lg mx-auto px-6 py-12 sm:py-16">
            <div className="pm-card">

                {/* Page introduction */}
                <div className="text-center mb-8">
                    <h1 className="text-4xl sm:text-5xl">
                        Welcome back.
                    </h1>

                    <p className="text-muted mt-4">
                        Your next game is waiting for you.
                    </p>
                </div>

                {/* Login form */}
                <form 
                    onSubmit={handleSubmit}
                    className="space-y-5"
                >

                    {/* Email */}
                    <div>
                        <label 
                            htmlFor="email"
                            className="pm-label"
                        >
                            Email address
                        </label>

                        <input 
                            id="email"
                            type="email"
                            className="pm-input"
                            placeholder="you@exampl.com"
                            autoComplete="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            required
                        />
                    </div>

                    {/* Password */}
                    <div>
                        <label 
                            htmlFor="password"
                            className="pm-label"
                        >
                            Password 
                        </label>

                        <input 
                            id="password"
                            type={showPassword ? "text" : "password"}
                            className="pm-input"
                            placeholder="Enter your password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            required
                        />
                    </div>

                    {/* Password viability */}
                    <label className="flex items-center gap-3 cursor-pointer">
                        <input 
                            type="checkbox"
                            checked={showPassword}
                            onChange={(event) => setShowPassword(event.target.checked)}
                            className="w-5 h-5 accent-petrol-blue"
                        />

                        <span className="text-sm">
                            Show password 
                        </span>
                    </label>

                    {/* Error message */}
                    {error && (
                        <div 
                            role="alert"
                            className="rounded-md border border-danger/30 bg-danger/5 p-3 text-danger text-sm"
                        >
                            {error}
                        </div>
                    )}

                    {/* Login button */}
                    <button 
                        type="submit"
                        disabled={loading}
                        className="btn btn-primary w-full"
                    >
                        {loading 
                            ? "Logging in..."
                            : "Log in"}
                    </button>
                </form>

                {/* Registration link */}
                <div className="border-t border-border mt-6 pt-6 text-center">
                    <p className="text-muted text-sm">
                        New to PickleMatch?{" "}
                        <Link
                            href="/register"
                            className="text-petrol-blue font-semibold hover:underline"
                        >
                            Join the club 
                        </Link>
                    </p>
                </div>
            </div>
        </section>
    );
}