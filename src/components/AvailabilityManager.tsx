/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/components/AvailabilityManager.tsx
 *
 * This component manages a player's recurring weekly availability.
 * It uses existing availability records and user-entered schedule changes as inputs.
 * It maintains editing state and validates scheduling information before requesting updates.
 * It presents weekly timelines, management controls and operation feedback.
 * The output is an interactive interface for maintaining player availability.
 */

"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { AvailabilitySlot, DayOfWeek } from "@/types/availability";
import {
    DAYS_OF_WEEK,
    getDurationMinutes,
    isValidTimeRange,
    hasOverlappingSlot,
    sortAvailability,
    formatTime,
    timeToMinutes,
} from "@/lib/availability-utils";

export default function AvailabilityManager() {
    // Saved availability
    const [slots, setSlots] = useState<AvailabilitySlot[]>([]);

    // Form state
    const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek | "">("");
    const [startTime, setStartTime] = useState("");
    const [endTime, setEndTime] = useState("");

    // Editing and deletion state
    const [editingId, setEditingId] = useState<string | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    // Interface state
    const [loading, setLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const formRef = useRef<HTMLFormElement>(null);
    const dayRef = useRef<HTMLSelectElement>(null);

    // Calculate weekly availability statistics
    const availableDays = new Set(
        slots.map((slots) => slots.dayOfWeek)
    ).size;

    const totalMinutes = slots.reduce(
        (total, slot) => 
            total + getDurationMinutes(
                slot.startTime, slot.endTime
            ), 0
    );

    const totalHours = Math.floor(totalMinutes / 60);
    const remainingMinutes = totalMinutes % 60;

    // Weekly timeline settings 
    const timelineStart = Math.min(
        6,
        ...slots.map((slot) => Math.floor(timeToMinutes(slot.startTime) / 60))
    );

    const timelineEnd = Math.max(
        22,
        ...slots.map((slot) =>
            Math.ceil(timeToMinutes(slot.endTime) / 60))
    );

    const timelineMinutes = (timelineEnd - timelineStart) * 60;

    const timelineHours = Array.from(
        { length: timelineEnd - timelineStart + 1 }, 
        (_, index) => timelineStart + index 
    );

    const selectedSlot = slots.find((slot) => slot.id === selectedId);

    //Check whether the form is complete
    const isFormComplete =
        dayOfWeek !== "" &&
        startTime !== "" &&
        endTime !== "";

    // Validate the current form
    const validTimeRange = isFormComplete && isValidTimeRange(startTime, endTime);
    const duration = validTimeRange
        ? getDurationMinutes(startTime, endTime)
        : 0;

    // Only create a candidate when all fiends are filled
    const candidateSlot: AvailabilitySlot | null =
        dayOfWeek !== "" && validTimeRange
            ? {
                id: editingId ?? "",
                dayOfWeek,
                startTime,
                endTime,
            }
            : null;

    // Only check for overlaps when a valid candidate exists
    const overlapping = candidateSlot !== null && hasOverlappingSlot(candidateSlot, slots);

    // Load the player's saved availability
    useEffect(() => {
        let active = true;

        async function loadAvailability() {
            try {
                const response = await fetch("/api/availability");
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message ||
                        "Unable to load your availability."
                    );
                }

                if (active) {
                    setSlots(sortAvailability(data.slots ?? []));
                }
            } catch (error) {
                if (!active) return;

                setLoadFailed(true);

                setError(
                    error instanceof Error 
                        ? error.message
                        : "Unable to load your availability."
                );
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        loadAvailability();

        return () => {
            active = false;
        };
    }, []);

    // Clear previous feedback
    function clearFeedback() {
        setError("");
        setSuccess("");
    }

    // Reset the availability form
    function resetForm() {
        setEditingId(null);
        setDayOfWeek("");
        setStartTime("");
        setEndTime("");
    }

    // Add or update an availability window
    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (saving || loading || loadFailed) return;

        if (!isFormComplete) return;

        clearFeedback();

        if (!validTimeRange) {
            setError("Availability must be at least 30 minutes, with an end time after the start time.");
            return;
        }

        if (overlapping) {
            setError("This time overlaps with existing availability.");
            return;
        }

        setSaving(true);

        try{
            const response = await fetch(
                "/api/availability",
                {
                    method: editingId ? "PUT" : "POST",
                    headers: { "Content-Type": "application/json", },
                    body: JSON.stringify({
                        ...(editingId
                            ? { id: editingId }
                            : {}),
                    dayOfWeek,
                    startTime,
                    endTime,
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to save your availability.");
            }

            setSlots(sortAvailability(data.slots));

            setSuccess(
                editingId  
                    ? "Your availability has been updated!"
                    : "Your availability has been added!"
            );

            resetForm();
        } catch (error) {
            setError(
                error instanceof Error 
                    ? error.message
                    : "Something went wrong. Please try again."
            );
        } finally {
            setSaving(false);
        }
    }

    // Populate the form when editing
    function handleEdit(slot: AvailabilitySlot) {
        clearFeedback();

        setDeletingId(null);
        setEditingId(slot.id);
        setDayOfWeek(slot.dayOfWeek);
        setStartTime(slot.endTime);
        setEndTime(slot.endTime);

        formRef.current?.scrollIntoView({ block: "start", });

        dayRef.current?.focus({ preventScroll: true, });
    }

    // Cancel editing
    function handleCancelEdit() {
        resetForm();
        clearFeedback();
    }

    // Remove an availability window
    async function handleDelete(id: string) {
        if (saving) return;

        clearFeedback();
        setSaving(true);

        try {
            const response = await fetch(
                `/api/availability?id=${encodeURIComponent(id)}`,
                { method: "DELETE" },
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to remove your availability.");
            }

            setSlots(sortAvailability(data.slots));

            if (editingId === id) resetForm();

            setDeletingId(null);
            setSelectedId(null);

            setSuccess("Availability has been removed.");
        } catch (error) {
            setError(
                error instanceof Error  
                    ? error.message
                    : "Something went wrong. Please try again."
            );
        } finally {
            setSaving(false);
        }
    }

    // Loading state
    if (loading) {
        return (
            <div className="pm-card">
                <p className="text-muted" role="status">
                    Loading your availability... 
                </p>
            </div>
        );
    }

    // Loading failure
    if (loadFailed) {
        return (
            <div className="pm-card space-y-4">

                <p role="alert">{error}</p>

                <button 
                    type="button"
                    className="btn btn-outline"
                    onClick={() => window.location.reload()}
                >
                    Try again 
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-6">

        {/* Weekly schedule */}
            <section className="pm-card space-y-5">

                <div>
                    <h2 className="pm-card-title">
                        Your weekly schedule
                    </h2>

                    <p className="text-muted mt-2">
                        Repeats weekly · Calgary local time
                    </p>
                </div>

                {/* Empty schedule message */}
                {slots.length === 0 && (
                    <div className="pm-availability-empty">
                        <p className="font-semibold">
                            Let&apos;s make time for pickleball!
                        </p>

                        <p className="text-muted text-sm mt-2">
                            Add your first availability window
                            above to get started.
                        </p>
                    </div>
                )}

                {/* Weekly timeline */}
                <div
                    className="pm-timeline-scroll"
                    tabIndex={0}
                    role="region"
                    aria-label="Weekly availability timeline"
                >

                    <div className="pm-weekly-timeline">

                        {/* Time axis */}
                        <div className="pm-timeline-row">

                            <div />

                            <div className="pm-timeline-axis">

                                {timelineHours
                                    .filter((hour, index) =>
                                        index % 2 === 0 &&
                                        hour !== timelineEnd
                                    )
                                    .map((hour) => (

                                        <span
                                            key={hour}
                                            className="pm-timeline-hour"
                                            style={{
                                                left: `${
                                                    ((hour - timelineStart) * 60 /
                                                        timelineMinutes) * 100
                                                }%`,
                                            }}
                                        >
                                            {hour % 12 || 12}
                                            {hour >= 12 ? "pm" : "am"}
                                        </span>

                                    ))}

                                <span
                                    className="pm-timeline-hour pm-timeline-hour-end"
                                    style={{ left: "100%" }}
                                >
                                    {timelineEnd % 12 || 12}
                                    {timelineEnd === 24
                                        ? "am"
                                        : timelineEnd >= 12
                                            ? "pm"
                                            : "am"}
                                </span>

                            </div>

                        </div>

                        {/* Daily timeline rows */}
                        {DAYS_OF_WEEK.map((day) => {

                            const daySlots = slots.filter(
                                (slot) =>
                                    slot.dayOfWeek === day.value
                            );

                            return (
                                <div
                                    key={day.value}
                                    className="pm-timeline-row"
                                >

                                    <span className="pm-timeline-day">
                                        {day.label.slice(0, 3)}
                                    </span>

                                    <div className="pm-timeline-track">

                                        {/* Hour grid lines */}
                                        {timelineHours.map((hour) => (

                                            <div
                                                key={hour}
                                                className="pm-timeline-gridline"
                                                aria-hidden="true"
                                                style={{
                                                    left: `${
                                                        ((hour - timelineStart) * 60 /
                                                            timelineMinutes) * 100
                                                    }%`,
                                                }}
                                            />

                                        ))}

                                        {/* Availability blocks */}
                                        {daySlots.map((slot) => {

                                            const left =
                                                ((timeToMinutes(slot.startTime) -
                                                    timelineStart * 60) /
                                                    timelineMinutes) * 100;

                                            const width =
                                                (getDurationMinutes(
                                                    slot.startTime,
                                                    slot.endTime
                                                ) / timelineMinutes) * 100;

                                            return (
                                                <button
                                                    key={slot.id}
                                                    type="button"
                                                    className={`pm-timeline-block ${
                                                        selectedId === slot.id
                                                            ? "pm-timeline-block-selected"
                                                            : ""
                                                    }`}
                                                    style={{
                                                        left: `${left}%`,
                                                        width: `${width}%`,
                                                    }}
                                                    onClick={() => {
                                                        clearFeedback();
                                                        setDeletingId(null);

                                                        setSelectedId(
                                                            selectedId === slot.id
                                                                ? null
                                                                : slot.id
                                                        );
                                                    }}
                                                    disabled={saving}
                                                    aria-pressed={
                                                        selectedId === slot.id
                                                    }
                                                    aria-label={`${day.label}, ${formatTime(slot.startTime)} to ${formatTime(slot.endTime)}`}
                                                    title={`${formatTime(slot.startTime)} – ${formatTime(slot.endTime)}`}
                                                >

                                                    <span>
                                                        {formatTime(slot.startTime)}
                                                        {" – "}
                                                        {formatTime(slot.endTime)}
                                                    </span>

                                                </button>
                                            );
                                        })}

                                    </div>

                                </div>
                            );
                        })}

                    </div>

                </div>

                {/* Timeline legend */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">

                    <div className="flex items-center gap-2">
                        <span className="pm-timeline-legend-available" />
                        <span className="text-muted">
                            Available to play
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="pm-timeline-legend-unavailable" />
                        <span className="text-muted">
                            Unavailable
                        </span>
                    </div>

                </div>

                {/* Selected availability details */}
                {selectedSlot ? (

                    <div className="pm-availability-slot space-y-4">

                        <div className="flex flex-wrap items-start justify-between gap-3">

                            <div>

                                <p className="font-semibold">
                                    {
                                        DAYS_OF_WEEK.find(
                                            (day) =>
                                                day.value === selectedSlot.dayOfWeek
                                        )?.label
                                    }
                                </p>

                                <p className="text-lg font-semibold mt-1">
                                    {formatTime(selectedSlot.startTime)}
                                    {" – "}
                                    {formatTime(selectedSlot.endTime)}
                                </p>

                                <p className="text-muted text-sm mt-1">
                                    {getDurationMinutes(
                                        selectedSlot.startTime,
                                        selectedSlot.endTime
                                    )} minutes
                                </p>

                            </div>

                            <button
                                type="button"
                                className="pm-slot-action"
                                disabled={saving}
                                onClick={() => {
                                    setSelectedId(null);
                                    setDeletingId(null);
                                }}
                            >
                                Close
                            </button>

                        </div>

                        <div className="flex flex-wrap gap-2">

                            <button
                                type="button"
                                className="pm-slot-action"
                                onClick={() => handleEdit(selectedSlot)}
                                disabled={saving}
                            >
                                Edit availability
                            </button>

                            <button
                                type="button"
                                className="pm-slot-action pm-slot-remove"
                                onClick={() =>
                                    setDeletingId(selectedSlot.id)
                                }
                                disabled={saving}
                            >
                                Remove
                            </button>

                        </div>

                        {/* Delete confirmation */}
                        {deletingId === selectedSlot.id && (

                            <div className="pm-delete-confirmation">

                                <p className="font-semibold">
                                    Remove this availability window?
                                </p>

                                <p className="text-sm mt-1">
                                    It will no longer be used when
                                    finding matches.
                                </p>

                                <div className="flex flex-wrap gap-2 mt-3">

                                    <button
                                        type="button"
                                        className="pm-delete-button"
                                        disabled={saving}
                                        onClick={() =>
                                            handleDelete(selectedSlot.id)
                                        }
                                    >
                                        {saving
                                            ? "Removing..."
                                            : "Yes, remove"}
                                    </button>

                                    <button
                                        type="button"
                                        className="pm-slot-action"
                                        onClick={() => setDeletingId(null)}
                                        disabled={saving}
                                    >
                                        Keep it
                                    </button>

                                </div>

                            </div>

                        )}

                    </div>

                ) : (

                    <p className="text-muted text-sm">
                        Select a blue time block to view,
                        edit or remove your availability.
                    </p>

                )}

            </section>
            
            {/* Add / edit availability form */}
            <form 
                ref={formRef}
                onSubmit={handleSubmit}
                className="pm-card space-y-6 scroll-mt-6"
            >
                <div>
                    <h2 className="pm-card-title">
                        {editingId
                            ? "Edit availability"
                            : "Add availability"}
                    </h2>

                    <p className="text-muted mt-2">
                        Choose a day and time when you&apos;re usually free to play 
                    </p>
                </div>

                <fieldset
                    disabled={saving}
                    className="min-w-0 space-y-6"
                >
                    {/* Day Selection */}
                    <div>
                        <label 
                            htmlFor="dayOfWeek"
                            className="pm-label"
                        >
                            Day of the week 
                        </label>

                        <select 
                            ref={dayRef}
                            id="dayOfWeek"
                            className="pm-input"
                            value={dayOfWeek}
                            onChange={(event) => {
                                setDayOfWeek(
                                    event.target.value === ""
                                        ? ""
                                        : Number(event.target.value) as DayOfWeek
                                );

                                clearFeedback();
                            }}
                            required
                        >
                            <option value="" disabled>
                                Select a day
                            </option>

                            {DAYS_OF_WEEK.map((day) => (
                                <option 
                                    key={day.value}
                                    value={day.value}
                                >
                                    {day.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Start and end times */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label 
                                htmlFor="startTime"
                                className="pm-label"
                            >
                                Start time 
                            </label>

                            <input 
                                id="startTime"
                                type="time"
                                className="pm-input"
                                value={startTime}
                                onChange={(event) => {
                                    setStartTime(event.target.value);
                                    clearFeedback();
                                }}
                                required
                            />
                        </div>

                        <div>

                            <label 
                                htmlFor="endTime"
                                className="pm-label"
                            >
                                End time 
                            </label>

                            <input 
                                id="endTime"
                                type="time"
                                className="pm-input"
                                value={endTime}
                                onChange={(event) => {
                                    setEndTime(event.target.value);
                                    clearFeedback();
                                }}
                                required
                            />
                        </div>
                    </div>

                    {/* Duration preview */}
                    {validTimeRange && (
                        <div className="pm-availability-duration">
                            <strong>Duration:</strong>{" "}
                            {Math.floor(duration / 60)}h{" "}
                            {duration % 60 > 0
                                ? `${duration % 60}m`
                                : ""}
                        </div>
                    )}

                    {/* Time range validation */}
                    {isFormComplete && !validTimeRange && (
                        <p className="pm-form-error" role="alert">
                            Your availability must be at least 30 minutes, with an end time after the start time. 
                        </p>
                    )}

                    {/* Overlap validation */}
                    {overlapping && (
                        <p className="pm-form-error" role="alert">
                            This time overlaps with another availability window. Please choose a different time. 
                        </p>
                    )}
                </fieldset>

                {/* Form buttons */}
                <div className="flex flex-col sm:flex-row gap-3">

                    <button 
                        type="submit"
                        className="btn btn-primary flex-1"
                        disabled={
                            saving ||
                            !isFormComplete ||
                            !validTimeRange ||
                            overlapping
                        }
                    >
                        {saving 
                            ? "Saving..."
                            : editingId
                                ? "Save changes"
                                : "+ Add availability"}
                    </button>

                    {editingId && (
                        <button 
                            type="button"
                            className="btn btn-outline"
                            onClick={handleCancelEdit}
                            disabled={saving}
                        >
                            Cancel 
                        </button>
                    )}
                </div>
            </form>

            {/* Feedback */}
            {error && (
                <div className="pm-form-error" role="alert">
                    {error}
                </div>
            )}

            {success && (
                <div className="pm-form-success" role="status">
                    {success}
                </div>
            )}

            {/* Availability statistics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                <div className="pm-card">

                    <p className="text-muted text-sm">
                        Available days 
                    </p>

                    <p className="text-3xl font-bold text-primary mt-2">
                        {availableDays} of 7
                    </p>

                    <p className="text-muted text-sm mt-1">
                        Days each week 
                    </p>
                </div>

                <div className="pm-card">
                    
                    <p className="text-muted text-sm">
                        Weekly availability
                    </p>

                    <p className="text-3xl font-bold text-primary mt-2">
                        {totalHours}h{" "}
                        {remainingMinutes > 0
                            ? `${remainingMinutes}m`
                            : ""}
                    </p>

                    <p className="text-muted text-sm mt-1">
                        Time available to play 
                    </p>
                </div>
            </div>


            {/* Recurring availability information */}
            <div className="pm-availability-note">

                <p className="font-semibold">
                    A little reminder 
                </p>

                <p className="text-muted text-sm mt-2">
                    Your availability repeats each week. You can come back and update it whenever your routine changes. All times are based on Calgary local time.
                </p>
            </div>
        </div>
    );
}