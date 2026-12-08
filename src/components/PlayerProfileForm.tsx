/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/components/PlayerProfileForm.tsx
 *
 * This component supports player profile creation and editing.
 * It accepts profile details and skill rating information entered by the player.
 * It manages form state and validates the relevant profile inputs.
 * It submits changes through the profile workflow and displays operation feedback.
 * The output is an interactive form for maintaining player information.
 */

"use client";

import {
    useEffect,
    useState,
    type FormEvent,
} from "react";

import Link from "next/link";

import type { ProfileInput } from "@/types/profile";

import {
    isValidRating,
    getSkillTier,
    formatRating,
    SELF_ASSESSED_LEVELS,
} from "@/lib/ratings";

type EditMode =
    | "setup"
    | "personal"
    | "rating"
    | "view";

export default function ProfileForm() {

    // Saved profile and editable draft
    const [savedProfile, setSavedProfile] =
        useState<ProfileInput | null>(null);

    const [draft, setDraft] = useState<ProfileInput>({
        displayName: "",
        bio: "",
        skillRating: 0,
        ratingSource: "self",
    });

    const [ratingInput, setRatingInput] = useState("");

    const [mode, setMode] =
        useState<EditMode>("setup");

    // Interface state
    const [loading, setLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Determine which sections are editable
    const editingPersonal =
        mode === "setup" || mode === "personal";

    const editingRating =
        mode === "setup" || mode === "rating";

    const numericRating = Number(ratingInput);

    const validRating =
        ratingInput.trim() !== "" &&
        isValidRating(numericRating);

    const skillTier = validRating
        ? getSkillTier(numericRating)
        : null;

    const initials = draft.displayName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word.charAt(0))
        .join("")
        .toUpperCase();

    // Clear previous feedback
    function clearFeedback() {
        setError("");
        setSuccess("");
    }

    // Restore saved profile into the form
    function restoreProfile(profile: ProfileInput) {
        setDraft(profile);
        setRatingInput(
            formatRating(profile.skillRating)
        );
    }

    // Load the existing profile
    useEffect(() => {
        let active = true;

        async function loadProfile() {
            try {
                const response = await fetch("/api/profile");
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message ||
                        "Unable to load your profile."
                    );
                }

                if (!active) return;

                if (data.profile) {
                    const profile: ProfileInput = {
                        displayName: data.profile.displayName,
                        bio: data.profile.bio,
                        skillRating: data.profile.skillRating,
                        ratingSource: data.profile.ratingSource,
                    };

                    setSavedProfile(profile);
                    restoreProfile(profile);
                    setMode("view");

                } else {
                    setDraft((previous) => ({
                        ...previous,
                        displayName: data.defaultName || "",
                    }));

                    setMode("setup");
                }

            } catch (error) {
                if (!active) return;

                setLoadFailed(true);

                setError(
                    error instanceof Error
                        ? error.message
                        : "Unable to load your profile."
                );
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        loadProfile();

        return () => {
            active = false;
        };
    }, []);

    // Start editing an individual section
    function startEditing(section: EditMode) {
        if (savedProfile) {
            restoreProfile(savedProfile);
        }

        clearFeedback();
        setMode(section);
    }

    // Cancel editing without saving
    function cancelEditing() {
        if (savedProfile) {
            restoreProfile(savedProfile);
            setMode("view");
        }

        clearFeedback();
    }

    // Save the profile
    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (saving || loading || loadFailed) return;

        clearFeedback();

        const displayName = draft.displayName.trim();
        const bio = draft.bio.trim();

        if (
            displayName.length < 2 ||
            displayName.length > 100
        ) {
            setError(
                "Display name must be between 2 and 100 characters."
            );
            return;
        }

        if (bio.length > 500) {
            setError(
                "Your bio cannot exceed 500 characters."
            );
            return;
        }

        if (!validRating) {
            setError("Please select a valid playing level.");
            return;
        }

        const profile: ProfileInput = {
            displayName,
            bio,
            skillRating: numericRating,
            ratingSource: draft.ratingSource,
        };

        setSaving(true);

        try {
            const response = await fetch("/api/profile", {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(profile),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Unable to save your profile."
                );
            }

            setSavedProfile(profile);
            restoreProfile(profile);
            setMode("view");

            setSuccess("Your profile has been saved!");

        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Unable to save your profile."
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
                    Loading your profile...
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
        <form
            onSubmit={handleSubmit}
            className="space-y-6"
        >

            <fieldset
                disabled={saving}
                className="min-w-0 space-y-6"
            >

                {/* Personal information */}
                <section className="pm-card space-y-6">

                    {/* Profile identity */}
                    <div className="flex items-center gap-4">

                        <div className="pm-avatar">
                            {initials || "PM"}
                        </div>

                        <div className="min-w-0">
                            <h2 className="text-2xl break-words">
                                {draft.displayName || "New player"}
                            </h2>

                            <p className="text-muted text-sm">
                                PickleMatch member
                            </p>

                            {savedProfile && (
                                <p className="text-success text-sm mt-1">
                                    ✓ Profile complete
                                </p>
                            )}
                        </div>

                    </div>

                    <hr className="border-border" />

                    <div className="flex flex-wrap items-center justify-between gap-3">

                        <h2 className="pm-card-title">
                            Personal information
                        </h2>

                        {mode === "view" && (
                            <button
                                type="button"
                                className="btn btn-outline"
                                onClick={() =>
                                    startEditing("personal")
                                }
                                aria-label="Edit personal information"
                            >
                                Edit
                            </button>
                        )}

                    </div>

                    {editingPersonal ? (
                        <div className="space-y-6">

                            <div>
                                <label
                                    htmlFor="displayName"
                                    className="pm-label"
                                >
                                    Display name
                                </label>

                                <input
                                    id="displayName"
                                    className="pm-input"
                                    value={draft.displayName}
                                    onChange={(event) => {
                                        setDraft({
                                            ...draft,
                                            displayName:
                                                event.target.value,
                                        });
                                        clearFeedback();
                                    }}
                                    required
                                    minLength={2}
                                    maxLength={100}
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="bio"
                                    className="pm-label"
                                >
                                    About me (optional)
                                </label>

                                <textarea
                                    id="bio"
                                    className="pm-input resize-y"
                                    rows={4}
                                    maxLength={500}
                                    value={draft.bio}
                                    onChange={(event) => {
                                        setDraft({
                                            ...draft,
                                            bio: event.target.value,
                                        });
                                        clearFeedback();
                                    }}
                                    placeholder="Tell your fellow players a little about yourself..."
                                />

                                <p className="text-muted text-sm text-right mt-1">
                                    {draft.bio.length}/500 characters
                                </p>
                            </div>

                        </div>
                    ) : (
                        <div>
                            <p className="font-semibold mb-2">
                                About me
                            </p>

                            <p className="text-muted whitespace-pre-wrap break-words">
                                {draft.bio ||
                                    "You haven't added a bio yet."}
                            </p>
                        </div>
                    )}

                    {mode === "personal" && (
                        <div className="flex flex-wrap gap-3">
                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={saving}
                            >
                                {saving ? "Saving..." : "Save changes"}
                            </button>

                            <button
                                type="button"
                                className="btn btn-outline"
                                onClick={cancelEditing}
                            >
                                Cancel
                            </button>
                        </div>
                    )}

                </section>

                {/* Playing level */}
                <section className="pm-card space-y-6">

                    <div className="flex flex-wrap items-center justify-between gap-3">

                        <h2 className="pm-card-title">
                            Your playing level
                        </h2>

                        {mode === "view" && (
                            <button
                                type="button"
                                className="btn btn-outline"
                                onClick={() => startEditing("rating")}
                                aria-label="Edit playing level"
                            >
                                Edit
                            </button>
                        )}

                    </div>

                    {editingRating && (
                        <>
                            <p className="text-muted">
                                Your playing level helps us
                                organize enjoyable, balanced games.
                            </p>

                            <fieldset className="space-y-3">

                                <legend className="pm-label mb-3">
                                    Do you have a DUPR doubles rating?
                                </legend>

                                <label className="flex items-center gap-3 cursor-pointer">

                                    <input
                                        type="radio"
                                        name="ratingSource"
                                        className="w-5 h-5 accent-primary shrink-0"
                                        checked={
                                            draft.ratingSource === "self"
                                        }
                                        onChange={() => {
                                            setDraft({
                                                ...draft,
                                                ratingSource: "self",
                                            });
                                            setRatingInput("");
                                            clearFeedback();
                                        }}
                                    />

                                    <span>
                                        No, I&apos;ll estimate my playing level
                                    </span>

                                </label>

                                <label className="flex items-center gap-3 cursor-pointer">

                                    <input
                                        type="radio"
                                        name="ratingSource"
                                        className="w-5 h-5 accent-primary shrink-0"
                                        checked={
                                            draft.ratingSource === "dupr"
                                        }
                                        onChange={() => {
                                            setDraft({
                                                ...draft,
                                                ratingSource: "dupr",
                                            });
                                            setRatingInput("");
                                            clearFeedback();
                                        }}
                                    />

                                    <span>
                                        Yes, I have a DUPR rating
                                    </span>

                                </label>

                            </fieldset>

                            {/* Self-assessment categories */}
                            {draft.ratingSource === "self" ? (
                                <fieldset className="space-y-3">

                                    <legend className="pm-label mb-3">
                                        Which level best describes you?
                                    </legend>

                                    {SELF_ASSESSED_LEVELS.map((level) => {

                                        const selected =
                                            skillTier === level.label;

                                        return (
                                            <label
                                                key={level.label}
                                                className={`pm-skill-option ${
                                                    selected
                                                        ? "pm-skill-option-selected"
                                                        : ""
                                                }`}
                                            >

                                                <input
                                                    type="radio"
                                                    name="skillLevel"
                                                    value={level.rating}
                                                    className="w-5 h-5 accent-primary shrink-0"
                                                    checked={selected}
                                                    onChange={() => {
                                                        setRatingInput(
                                                            String(level.rating)
                                                        );
                                                        clearFeedback();
                                                    }}
                                                />

                                                <span>
                                                    <span className="block font-semibold">
                                                        {level.label}
                                                    </span>

                                                    <span className="block text-muted text-sm mt-1">
                                                        {level.description}
                                                    </span>
                                                </span>

                                            </label>
                                        );
                                    })}

                                </fieldset>
                            ) : (
                                <div>
                                    <label
                                        htmlFor="skillRating"
                                        className="pm-label"
                                    >
                                        DUPR doubles rating
                                    </label>

                                    <input
                                        id="skillRating"
                                        type="number"
                                        inputMode="decimal"
                                        className="pm-input"
                                        min={2}
                                        max={8}
                                        step={0.001}
                                        value={ratingInput}
                                        placeholder="e.g. 3.425"
                                        required
                                        onChange={(event) => {
                                            setRatingInput(
                                                event.target.value
                                            );
                                            clearFeedback();
                                        }}
                                    />

                                    <p className="text-muted text-sm mt-2">
                                        Enter a rating between
                                        2.000 and 8.000.
                                    </p>

                                    {ratingInput !== "" &&
                                        !validRating && (
                                            <p className="pm-form-error mt-3">
                                                Please enter a valid DUPR rating.
                                            </p>
                                        )}
                                </div>
                            )}
                        </>
                    )}

                    {/* Playing level summary */}
                    {validRating && (
                        <div
                            className="pm-rating-preview"
                            aria-live="polite"
                        >

                            <p className="eyebrow mb-3">
                                Your playing level
                            </p>

                            {draft.ratingSource === "dupr" ? (
                                <>
                                    <div className="flex flex-wrap items-center gap-4">

                                        <p className="text-4xl font-bold text-primary">
                                            {formatRating(numericRating)}
                                        </p>

                                        <div>
                                            <p className="font-semibold">
                                                {skillTier}
                                            </p>

                                            <p className="text-muted text-sm">
                                                Manually entered DUPR
                                            </p>
                                        </div>

                                    </div>

                                    <div
                                        className="pm-rating-scale"
                                        aria-hidden="true"
                                    >
                                        <div
                                            className="pm-rating-marker"
                                            style={{
                                                left: `${
                                                    ((numericRating - 2) / 6) * 100
                                                }%`,
                                            }}
                                        />
                                    </div>

                                    <div
                                        className="flex justify-between text-muted text-xs mt-2"
                                        aria-hidden="true"
                                    >
                                        <span>2.0</span>
                                        <span>3.0</span>
                                        <span>4.0</span>
                                        <span>5.0</span>
                                        <span>6.0</span>
                                        <span>7.0</span>
                                        <span>8.0</span>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <h3 className="text-3xl text-primary">
                                        {skillTier}
                                    </h3>

                                    <p className="text-muted text-sm mt-2">
                                        Self-assessed playing level
                                    </p>

                                    <p className="mt-3">
                                        {
                                            SELF_ASSESSED_LEVELS.find(
                                                (level) =>
                                                    level.label === skillTier
                                            )?.description
                                        }
                                    </p>
                                </>
                            )}

                        </div>
                    )}

                    {mode === "rating" && (
                        <div className="flex flex-wrap gap-3">

                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={saving || !validRating}
                            >
                                {saving ? "Saving..." : "Save changes"}
                            </button>

                            <button
                                type="button"
                                className="btn btn-outline"
                                onClick={cancelEditing}
                            >
                                Cancel
                            </button>

                        </div>
                    )}

                </section>

                {/* First-time profile setup */}
                {mode === "setup" && (
                    <button
                        type="submit"
                        className="btn btn-primary w-full"
                        disabled={saving || !validRating}
                    >
                        {saving
                            ? "Saving your profile..."
                            : "Save my profile"}
                    </button>
                )}

            </fieldset>

            {/* Submission feedback */}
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

            {/* Next step for completed profiles */}
            {mode === "view" && (
                <section className="pm-card space-y-4">

                    <p className="eyebrow">
                        Make time to play
                    </p>

                    <h2 className="pm-card-title">
                        Ready for your next game?
                    </h2>

                    <p className="text-muted">
                        Keep your weekly availability up to
                        date so we can find your next match.
                    </p>

                    <Link
                        href="/availability"
                        className="btn btn-primary"
                    >
                        Manage my availability
                    </Link>

                </section>
            )}

        </form>
    );
}