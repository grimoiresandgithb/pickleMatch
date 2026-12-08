/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/components/MatchGenerator.tsx
 *
 * This component provides the administrator's match generation form.
 * It receives the minimum valid date and accepts the selected date as input.
 * It submits a scheduling request to the match generation API.
 * It distinguishes created matches, no-match results and errors while refreshing successful results.
 * The output is an interactive date selection and match generation interface.
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface MatchGeneratorProps {
    minDate: string;
}

export default function MatchGenerator({
    minDate,
}: MatchGeneratorProps) {

    const router = useRouter();

    const [date, setDate] = useState("");
    const [saving, setSaving] = useState(false);

    const [success, setSuccess] = useState("");
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    // Request a proposed match
    async function handleGenerate() {

        if (!date || date < minDate || saving) return;

        setSaving(true);
        setSuccess("");
        setNotice("");
        setError("");

        try {

            const response = await fetch(
                "/api/admin/matches/generate",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        date,
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Unable to generate a match."
                );
            }

            if (data.match) {

                setSuccess(
                    "Proposed match created! The match is now visible to all four assigned players."
                );

                router.refresh();

            } else {

                setNotice(
                    data.message ||
                    "No compatible matches were found."
                );

            }

        } catch (error) {

            setError(
                error instanceof Error
                    ? error.message
                    : "Unable to generate a match."
            );

        } finally {

            setSaving(false);

        }
    }

    return (
        <section className="pm-card space-y-5">

            <h2 className="pm-card-title">
                Generate a match
            </h2>

            <p className="text-muted">
                Choose a date and PickleMatch will
                find four compatible players with
                shared availability during your
                court&apos;s opening hours.
            </p>

            <div className="max-w-sm">

                <label
                    htmlFor="match-date"
                    className="pm-label"
                >
                    Match date
                </label>

                <input
                    id="match-date"
                    type="date"
                    className="pm-input"
                    min={minDate}
                    value={date}
                    disabled={saving}
                    onChange={event => {
                        setDate(event.target.value);
                        setSuccess("");
                        setNotice("");
                        setError("");
                    }}
                />

            </div>

            <button
                type="button"
                className="btn btn-primary"
                disabled={
                    saving ||
                    !date ||
                    date < minDate
                }
                onClick={handleGenerate}
            >
                {saving ? "Finding compatible players..." : "Find a match"}
            </button>

            {success && (
                <p className="pm-form-success" role="status">
                    {success}
                </p>
            )}

            {notice && (
                <div className="pm-match-notice" role="status">
                    {notice}
                </div>
            )}

            {error && (
                <p className="pm-form-error" role="alert">
                    {error}
                </p>
            )}

        </section>
    );
}