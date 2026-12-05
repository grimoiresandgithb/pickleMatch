import { requireUser } from "@/lib/authorization";
import AvailabilityManager from "@/components/AvailabilityManager";

export default  async function AvailabilityPage() {
    await requireUser();

    return (
        <section className="max-w-3xl mx-auto px-6 py-12">
            <p className="eyebrow mb-3">
                Make time to play 
            </p>

            <h1 className="text-4xl sm:text-5xl">
                Your availability 
            </h1>

            <p className="text-muted mt-4 mb-8">
                Tell us when you&apos;re free, and we&apos;ll find compatible players who are available at the same time. 
            </p>

            <AvailabilityManager />
        </section>
    );
}