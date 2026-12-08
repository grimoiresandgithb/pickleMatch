/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/components/RetroPaddle.tsx
 *
 * This component provides a decorative pickleball-themed visual.
 * It uses its component configuration and visual design as inputs.
 * It renders the paddle motif within the application's retro aesthetic.
 * It can be reused wherever the decorative element is needed.
 * The output is a presentational branding element.
 */

import Image from "next/image";

export default function RetroPaddle() {
    return (
        <Image
            src="/images/paddles.png"
            alt=""
            width={600}
            height={600}
            className="w-full max-w-[460px] h-auto"
            priority
        />
    );
}