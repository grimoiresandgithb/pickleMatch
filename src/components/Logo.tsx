/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/components/Logo.tsx
 *
 * This component presents the PickleMatch brand identity.
 * It uses the application's logo assets or presentation settings as inputs.
 * It arranges the brand imagery within the surrounding interface.
 * It provides a consistent logo treatment across the pages that use it.
 * The output is a reusable branding element.
 */

import Link from "next/link";
import Image from "next/image";

export default function Logo() {
    return (
        <Link href="/" aria-label="PickleMatch home">
            <Image 
                src="/images/logo.png"
                alt="PickleMatch"
                width={280}
                height={70}
                className="w-[190px] sm:w-[240px] h-auto"
                priority
            />
        </Link>
    );
}