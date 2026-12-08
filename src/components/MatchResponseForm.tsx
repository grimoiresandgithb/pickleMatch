/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/components/MatchResponseForm.tsx
 *
 * This component provides acceptance and decline controls for match invitations.
 * It receives the identifier of the proposed match.
 * It manages response selection, decline confirmation and submission state.
 * It sends the response to the API and handles feedback and data refresh.
 * The output is an interactive invitation response interface.
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { MatchResponse, MatchStatus } from "@/types/match";

interface MatchResponseFormProps {
    matchId: string;
}

export default function MatchResponseForm({ matchId }: MatchResponseFormProps) {

    const router = useRouter();

    const [saving, setSaving] = useState(false);
    const [confirmDecline, setConfirmDecline] = useState(false);
    const [submittedResponse, setSubmittedResponse] = useState<MatchResponse | null>(null);
    const [resultStatus, setResultStatus] = useState<MatchStatus | null>(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    
    // Submit the player's response
    async function handleResponse ( response: "accepted" | "declined" ) {

        if (saving || submittedResponse) return;

        setSaving(true);
        setError("");
        setSuccess("");

        try {

            const result = await fetch(
                `/api/matches/${matchId}/respond`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json",},
                    body: JSON.stringify({ response, }),
                }
            );

            const data = await result.json();

            if (!result.ok) {

                if (result.status === 409) {
                    router.refresh();
                }

                throw new Error(data.message || "Unable to save your response.");
            }

            setSubmittedResponse(response);
            setResultStatus(data.status);
            setConfirmDecline(false);
            setSuccess(data.message);

            // Refresh the server-rendered match information
            router.refresh();
        } catch (error) {

            setError(
                error instanceof Error 
                    ? error.message
                    : "Unable to save your response."
            );
        } finally {
            setSaving(false);
        }
    }

    // Prevent another submission while refreshing
    if (submittedResponse) {
        return (
            <div 
                className="pm-form-success"
                role="status"
            >
                {resultStatus === "confirmed"
                    ? "Your match is confirmed!"
                    : success}
            </div>
        );
    }

    return (
        <div className="space-y-4">

            <p className="font-semibold">
                Are you available to play?
            </p>

            {!confirmDecline ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    
                    <button
                        type="button"
                        className="btn btn-primary"
                        disabled={saving}
                        onClick={() => handleResponse("accepted")}
                    >
                        {saving ? "Saving..." : "Accept match"}    
                    </button> 

                    <button
                        type="button"
                        className="btn pm-btn-decline"
                        disabled={saving}
                        onClick={() => {
                            setError("");
                            setConfirmDecline(true);
                        }}
                    >
                        Decline match 
                    </button>
                </div>
            ) : (
                <div className="pm-match-decline-confirmation space-y-4">
                    
                    <p className="font-semibold">
                        Unable to make this match?
                    </p>

                    <p>
                        Declining will flag this match for the court organizer to review. Your response cannot be changed here.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-3">

                        <button
                            type="button"
                            className="btn pm-btn-decline-solid"
                            disabled={saving}
                            onClick={() => handleResponse("declined")}
                        >
                            {saving ? "Saving..." : "Yes, decline match"}
                        </button>

                        <button
                            type="button"
                            className="btn btn-outline"
                            disabled={saving}
                            onClick={() => {
                                setConfirmDecline(false);
                                setError("");
                            }}
                        >
                            Go back 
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