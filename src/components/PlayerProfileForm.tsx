"use client";

import {
    useEffect,
    useState,
    type FormEvent,
} from "react";

import type { RatingSource } from "@/types/profile";

import {
    isValidRating,
    getSkillTier,
    formatRating,
} from "@/lib/ratings";

export default function ProfileForm() {

    // Form state
    const [displayName, setDisplayName] = useState("");
    const [bio, setBio] = useState("");
    const [skillRating, setSkillRating] = useState("");
    const [ratingSource, setRatingSource] =
        useState<RatingSource>("self");

    // Interface state
    const [loading, setLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Calculated rating information
    const numericRating = Number(skillRating);

    const validRating =
        skillRating.trim() !== "" &&
        isValidRating(numericRating);

    const skillTier = validRating
        ? getSkillTier(numericRating)
        : null;

    // Generate initials for the profile avatar
    const initials = displayName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word.charAt(0))
        .join("")
        .toUpperCase();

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
                    setDisplayName(data.profile.displayName);
                    setBio(data.profile.bio);

                    setSkillRating(
                        formatRating(data.profile.skillRating)
                    );

                    setRatingSource(
                        data.profile.ratingSource
                    );
                } else {
                    setDisplayName(data.defaultName || "");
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

    // Save the profile
    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (saving || loading || loadFailed) return;

        if (
            displayName.trim().length < 2 ||
            displayName.trim().length > 100
        ) {
            setError(
                "Display name must be between 2 and 100 characters."
            );
            return;
        }

        if (bio.trim().length > 500) {
            setError(
                "Your bio cannot exceed 500 characters."
            );
            return;
        }

        if (!validRating) {
            setError(
                "Please enter a rating between 2.000 and 8.000, with up to three decimal places."
            );
            return;
        }

        setSaving(true);

        try {
            const response = await fetch("/api/profile", {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    displayName: displayName.trim(),
                    bio: bio.trim(),
                    skillRating: numericRating,
                    ratingSource,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Unable to save your profile."
                );
            }

            setDisplayName(displayName.trim());
            setBio(bio.trim());
            setSkillRating(formatRating(numericRating));

            setSuccess("Your profile has been saved!");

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

    // Clear feedback when the player edits their profile
    function clearFeedback() {
        setError("");
        setSuccess("");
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

    // Prevent accidental overwriting if loading failed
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

                    {/* Profile avatar */}
                    <div className="flex items-center gap-4">

                        <div className="pm-avatar">
                            {initials || "PM"}
                        </div>

                        <div>
                            <h2 className="text-xl break-all">
                                {displayName || "New player"}
                            </h2>

                            <p className="text-muted text-sm">
                                PickleMatch member
                            </p>
                        </div>

                    </div>

                    <hr className="border-border" />

                    <h2 className="pm-card-title">
                        Personal information
                    </h2>

                    {/* Display name */}
                    <div>
                        <label
                            htmlFor="displayName"
                            className="pm-label"
                        >
                            Display name
                        </label>

                        <input
                            id="displayName"
                            type="text"
                            className="pm-input"
                            value={displayName}
                            onChange={(event) => {
                                setDisplayName(
                                    event.target.value
                                );
                                clearFeedback();
                            }}
                            required
                            minLength={2}
                            maxLength={100}
                        />
                    </div>

                    {/* Personal bio */}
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
                            value={bio}
                            onChange={(event) => {
                                setBio(event.target.value);
                                clearFeedback();
                            }}
                            maxLength={500}
                            placeholder="Tell your fellow players a little about yourself..."
                        />

                        <p className="text-muted text-sm text-right mt-1">
                            {bio.length}/500 characters
                        </p>
                    </div>

                </section>

                {/* Playing level */}
                <section className="pm-card space-y-6">

                    <div>
                        <h2 className="pm-card-title">
                            Your playing level
                        </h2>

                        <p className="text-muted mt-2">
                            Your rating helps us find compatible
                            players and organize balanced games.
                        </p>
                    </div>

                    {/* Rating source */}
                    <fieldset className="space-y-3">

                        <legend className="pm-label mb-3">
                            Do you have a DUPR doubles rating?
                        </legend>

                        <label className="flex items-center gap-3 cursor-pointer">

                            <input
                                type="radio"
                                name="ratingSource"
                                value="dupr"
                                className="w-5 h-5 accent-primary shrink-0"
                                checked={ratingSource === "dupr"}
                                onChange={() => {
                                    setRatingSource("dupr");
                                    setSkillRating("");
                                    clearFeedback();
                                }}
                            />

                            <span>
                                Yes, I have a DUPR rating
                            </span>

                        </label>

                        <label className="flex items-center gap-3 cursor-pointer">

                            <input
                                type="radio"
                                name="ratingSource"
                                value="self"
                                className="w-5 h-5 accent-primary shrink-0"
                                checked={ratingSource === "self"}
                                onChange={() => {
                                    setRatingSource("self");
                                    setSkillRating("");
                                    clearFeedback();
                                }}
                            />

                            <span>
                                No, I'll estimate my playing level
                            </span>

                        </label>

                    </fieldset>

                    {/* Rating input */}
                    <div>

                        <label
                            htmlFor="skillRating"
                            className="pm-label"
                        >
                            {ratingSource === "dupr"
                                ? "DUPR doubles rating"
                                : "Estimated skill rating"}
                        </label>

                        <input
                            id="skillRating"
                            type="number"
                            inputMode="decimal"
                            className="pm-input"
                            min={2}
                            max={8}
                            step={0.001}
                            placeholder="e.g. 3.425"
                            value={skillRating}
                            onChange={(event) => {
                                setSkillRating(
                                    event.target.value
                                );
                                clearFeedback();
                            }}
                            required
                            aria-describedby="rating-help"
                        />

                        <p
                            id="rating-help"
                            className="text-muted text-sm mt-2"
                        >
                            Enter a rating between 2.000 and 8.000.
                        </p>

                        {ratingSource === "self" && (
                            <div className="pm-rating-guide mt-4">

                                <p className="font-semibold mb-3">
                                    Not sure where you fit?
                                </p>

                                <div className="space-y-2 text-sm">

                                    <p>
                                        <strong>2.000–2.999:</strong>{" "}
                                        Novice / Beginner
                                    </p>

                                    <p>
                                        <strong>3.000–3.999:</strong>{" "}
                                        Intermediate
                                    </p>

                                    <p>
                                        <strong>4.000–4.999:</strong>{" "}
                                        Advanced
                                    </p>

                                    <p>
                                        <strong>5.000–8.000:</strong>{" "}
                                        Elite / Professional
                                    </p>

                                </div>

                            </div>
                        )}

                    </div>

                    {/* Dynamic skill rating preview */}
                    {validRating && (
                        <div
                            className="pm-rating-preview"
                            aria-live="polite"
                        >

                            <p className="eyebrow mb-3">
                                Your playing level
                            </p>

                            <div className="flex flex-wrap items-center gap-4">

                                <p className="text-4xl font-bold text-primary">
                                    {formatRating(numericRating)}
                                </p>

                                <div>
                                    <p className="font-semibold">
                                        {skillTier}
                                    </p>

                                    <p className="text-muted text-sm">
                                        {ratingSource === "dupr"
                                            ? "Manually entered DUPR"
                                            : "Self-assessed rating"}
                                    </p>
                                </div>

                            </div>

                            {/* Rating scale */}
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

                        </div>
                    )}

                    {skillRating !== "" && !validRating && (
                        <p className="pm-form-error">
                            Please enter a valid rating between
                            2.000 and 8.000, with up to three
                            decimal places.
                        </p>
                    )}

                </section>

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

            {/* Save button */}
            <button
                type="submit"
                className="btn btn-primary w-full"
                disabled={saving || !validRating}
            >
                {saving
                    ? "Saving your profile..."
                    : "Save my profile"}
            </button>

        </form>
    );
}