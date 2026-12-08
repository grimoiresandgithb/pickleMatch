/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/components/CourtAvailabilityManager.tsx
 *
 * This component manages the court's weekly opening hours.
 * It receives the initial seven-day schedule and accepts administrator edits.
 * It validates opening windows and calculates the total weekly opening time.
 * It submits schedule changes to the API and displays validation or reservation conflicts.
 * The output is an interactive weekly timeline and opening hours editor.
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CourtAvailability } from "@/types/court";
import { DAYS_OF_WEEK, formatTime, getDurationMinutes, timeToMinutes } from "@/lib/availability-utils";

interface CourtAvailabilityManagerProps {
    initialHours: CourtAvailability[];
}

export default function CourtAvailabilityManager({
    initialHours,
}: CourtAvailabilityManagerProps) {

    const router = useRouter();

    const [hours, setHours] = useState(initialHours);
    const [draft, setDraft] = useState(initialHours);
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const weeklyMinutes = hours.reduce(
        (total, day) =>
            total + (
                day.isOpen && day.startTime && day.endTime
                    ? getDurationMinutes(day.startTime, day.endTime) 
                    : 0
            ),
            0
    );

    const validHours = draft.every(day => 
        !day.isOpen ||
        (
            day.startTime !== null &&
            day.endTime !== null &&
            day.startTime !== "" &&
            day.endTime !== "" &&
            getDurationMinutes(day.startTime, day.endTime) >= 60
        )
    );

    // Update one dat in the editable schedule
    function updateDay(
        dayOfWeek: number, changes: Partial<CourtAvailability>
    ) {
        setDraft(previous => 
            previous.map(day => 
                day.dayOfWeek === dayOfWeek
                    ? { ...day, ...changes }
                    :day 
            )
        );

        setError("");
        setSuccess("");
    }

    function startEditing() {
        setDraft(hours.map(day => ({ ...day})));
        setEditing(true);
        setError("");
        setSuccess("");
    }

    function cancelEditing() {
        setDraft(hours.map(day => ({ ...day})));
        setEditing(false);
        setError("");
    }

    // Save the complete weekly schedule 
    async function handleSave() {

        if (saving || !validHours) return;

        setSaving(true);
        setError("");
        setSuccess("");

        try {

            const response = await fetch("/api/admin/court-availability", 
                {
                    method: "PUT",
                    headers: {"Content-Type": "applicaion/json",},
                    body: JSON.stringify({ hours: draft, }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to save court hours.");
            }

            setHours(data.hours);
            setDraft(data.hours);
            setEditing(false);
            setSuccess(data.message);

            router.refresh();
        } catch (error) {
            
            setError(
                error instanceof Error  
                    ? error.message
                    : "Unable to save court hours."
            );
        } finally {
            setSaving(false);
        }
    }

    return (
        <section className="pm-card space-y-5">

            {/* Heading */}
            <div className="flex flex-wrap items-center justify-between gap-3">

                <h2 className="pm-card-title">
                    Court opening hours 
                </h2>

                {!editing && (
                    <button
                        type="button"
                        className="btn btn-outline"
                        onClick={startEditing}
                    >
                        Edit hours 
                    </button>
                )}
            </div>

            <p className="text-muted">
                Matches will only be scheduled during these hours. 
            </p>

            {editing ? (
                <fieldset
                    disabled={saving}
                    className="space-y-5"
                >
                    {draft.map(day => {

                        const dayName = DAYS_OF_WEEK.find(item => item.value === day.dayOfWeek)?.label;

                        return (
                            <div key={day.dayOfWeek} className="pm-court-edit-day space-y-3">

                                <div className="flex flex-wrap items-center justify-between gap-3">

                                    <h3 className="font-semibold">
                                        {dayName}
                                    </h3>

                                    <label className="flex items-center gap-2 cursor-pointer">

                                        <input 
                                            type="checkbox"
                                            className="w-5 h-5 accent-primary"
                                            checked={day.isOpen}
                                            onChange={event =>
                                                updateDay(
                                                    day.dayOfWeek,
                                                    {
                                                        isOpen: event.target.checked,
                                                        startTime: event.target.checked ? "8:00" : null,
                                                        endTime: event.target.checked ? "16:00" : null,
                                                    }
                                                )
                                            }
                                        />

                                        Court open 

                                    </label>
                                </div>

                                {day.isOpen ? (

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <label 
                                                className="pm-abel"
                                                htmlFor={`court-start-${day.dayOfWeek}`}
                                            >
                                                Opening time 
                                            </label>

                                            <input 
                                                id={`court-start-${day.dayOfWeek}`}
                                                type="time"
                                                className="pm-input"
                                                value={day.startTime ?? ""}
                                                onChange={event =>
                                                    updateDay(
                                                        day.dayOfWeek,
                                                        {
                                                            startTime:
                                                                event.target.value,
                                                        }
                                                    )
                                                }
                                            />
                                        </div>

                                        <div>

                                            <label 
                                                className="pm-label"
                                                htmlFor={`court-end-${day.dayOfWeek}`}
                                            >
                                                Closing time 
                                            </label>

                                            <input 
                                                id={`court-end-${day.dayOfWeek}`}
                                                type="time"
                                                className="pm-input"
                                                value={day.endTime ?? ""}
                                                onChange={event => 
                                                    updateDay(
                                                        day.dayOfWeek,
                                                        { endTime: event.target.value, }
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>
                                ): (
                                    <p className="text-muted text-sm">
                                        Closed all day 
                                    </p>
                                )}
                            </div>
                        );
                    })}

                    {!validHours && (
                        <p className="pm-form-error" role="alert">
                            Each open day must provide at least one hour of court time. 
                        </p>
                    )}

                    <div className="flex flex-wrap gap-3">

                        <button 
                            type="button"
                            className="btn btn-primary"
                            disabled={saving || !validHours}
                            onClick={handleSave}
                        >
                            {saving ? "Saving..." : "Save opening hours"}
                        </button>

                        <button
                            type="button"
                            className="btn btn-outline"
                            disabled={saving}
                            onClick={cancelEditing}
                        >
                            Cancel 
                        </button>
                    </div>
                </fieldset>
            ) : (
                <div className="space-y-3">

                    <div className="pm-court-row hidden sm:grid">
                        <span />

                        <div className="flex justify-between text-xs text-muted">
                            <span>12 AM</span>
                            <span>6 AM</span>
                            <span>12 PM</span>
                            <span>6 PM</span>
                            <span>12AM</span>
                        </div>

                        <span />
                    </div>

                    {hours.map(day => {

                        const dayName = DAYS_OF_WEEK.find( item => item.value === day.dayOfWeek)?.label;

                        const isOpen = day.isOpen && day.startTime !== null && day.endTime !== null;

                        const left = isOpen ? timeToMinutes(day.startTime!) / 1440 * 100 : 0;

                        const width = isOpen ? getDurationMinutes(day.startTime!, day.endTime!) / 1440 * 100 : 0;

                        return (
                            <div key={day.dayOfWeek} className="pm-court-row">
                                <span className="font-semibold">
                                    {dayName}
                                </span>

                                <div className="pm-court-track" aria-hidden="true">
                                    {isOpen && (
                                        <div
                                        className="absolute top-0 bottom-0 rounded-md"
                                        style={{
                                            left: `${left}%`,
                                            width: `${width}%`,
                                            backgroundColor: "#087599",
                                        }}
                                        />
                                    )}
                                </div>

                                <span className="text-muted text-sm">

                                    {isOpen ? `${formatTime(day.startTime!)} - ${formatTime(day.endTime!)}` : "Closed"}
                                </span>
                            </div>
                        );
                    })}

                    <div className="flex flex-wrap justify-between gap-2 pt-4 border-t border-border">

                        <span className="text-muted">
                            Weekly opening hours 
                        </span>

                        <span className="font-bold text-primary">
                            {Math.floor(weeklyMinutes / 60)}h
                            {weeklyMinutes % 60 > 0
                                ? `${weeklyMinutes % 60}m` : ""}
                        </span>
                    </div>
                </div>
            )}

            {error && (
                <p className="pm-form-error" role="alert">
                    {error}
                </p>
            )}

            {success && (
                <p className="pm-form-success" role="status">
                    {success}
                </p>
            )}
        </section>
    );
}