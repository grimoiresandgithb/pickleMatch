import { requireAdmin } from "@/lib/authorization";
import { getCourtAvailability } from "@/lib/court-availability";
import CourtAvailabilityManager from "@/components/CourtAvailabilityManager";

export default async function AdminPage() {
    
    await requireAdmin();

    const courtHours = await getCourtAvailability();

    return (
        <div className="mx-auto max-w-5xl space-y-8">

            <header className="space-y-3">

                <p className="eyebrow">
                    Keep the games going 
                </p>

                <h1 className="text-4xl sm:text-5xl font-bold">
                    Court management.
                </h1>

                <p className="text-muted">
                    Organize games, manage your players and keep your court busy.
                </p>
            </header>

            <CourtAvailabilityManager initialHours={courtHours} />
        </div>
    );
}