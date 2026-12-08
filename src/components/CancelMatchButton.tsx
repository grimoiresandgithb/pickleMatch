/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/components/CancelMatchButton.tsx
 *
 * This component provides a reservation cancellation control.
 * It receives the identifier of the selected match.
 * It requests explicit confirmation before submitting the cancellation to the API.
 * It handles pending requests, success and error feedback and refreshes the page data.
 * The output is an interactive cancellation interface.
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface CancelMatchButtonProps {
    matchId: string;
}

export default function CancelMatchButton({ matchId, }: CancelMatchButtonProps) {

    const router = useRouter();

    const [confirming, setConfirming] = useState(false);
    const [saving, setSaving] = useState(false);
    const [cancelled, setCancelled] = useState(false);
    const [error, setError] = useState("");

    async function handleCancel() {

        if (saving || cancelled) return;

        setSaving(true);
        setError("");

        try {

            const response = await fetch(
                `/api/admin/matches/${matchId}/cancel`,
                { method: "POST", }
            );

            const data = await response.json();

            if (!response.ok) {

                if (response.status === 409) {
                    router.refresh();
                }

                throw new Error(data.message || "Unable to cancel this match");
            }
            setCancelled(true);

            router.refresh();
        } catch (error) {

            setError(
                error instanceof Error
                    ? error.message
                    : "Unable to cancel this match."
            );
        } finally {
            setSaving(false);
        }
    }

    if (cancelled) {
        return (
            <p className="pm-form-success" role="status">
                Match cancelled. The court reservation has been released.
            </p>
        );
    }

    return (
        <div className="space-y-3">

            {!confirming ? (

                <button 
                    type="button"
                    className="btn pm-btn-decline w-full"
                    onClick={() => {
                        setConfirming(true);
                        setError("");
                    }}
                >
                    Cancel match 
                </button>
            ) : (

                <div className="pm-match-decline-confirmation space-y-4">

                    <p className="font-semibold">
                        Cancel this reservation?
                    </p>

                    <p>
                        All four players will see that the match has been cancelled. The court time will become available for another game.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-3">

                        <button 
                            type="button"
                            className="btn pm-btn-decline-solid"
                            disabled={saving}
                            onClick={handleCancel}
                        >
                            {saving ? "Cancelling..." : "Yes, cancel match"}
                        </button>

                        <button
                            type="button"
                            className="btn btn-outline"
                            disabled={saving}
                            onClick={() => {
                                setConfirming(false);
                                setError("");
                            }}
                        >
                            Keep reservation 
                        </button>
                </div>
                </div>
            )}

            {error && (
                <p className="pm-form-error" role="alert">
                    {error}
                </p>
            )}
        </div>
    );
}