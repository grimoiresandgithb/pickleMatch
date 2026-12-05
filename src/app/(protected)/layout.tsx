import { requireUser } from "@/lib/authorization";
import ProtectedNavbar from "@/components/ProtectedNavBar";
import Footer from "@/components/Footer";


export default async function ProtectedLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const user = await requireUser();

    return (
        <div className="min-h-screen flex flex-col">
            <ProtectedNavbar role={user.role} />

            <main className="flex-1">
                {children}
            </main>

            <Footer />
        </div>
    );
}