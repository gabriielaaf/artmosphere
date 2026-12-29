import PeopleSearch from "../components/PeopleSearch";

export default function Search() {
    return (
        <main className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6">
            <div className="mx-auto w-full max-w-[600px]">
                <header className="mb-8">
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Search
                    </h1>

                    <p className="mt-2 text-sm text-muted">
                        Find people who share your interests.
                    </p>
                </header>

                <PeopleSearch />
            </div>
        </main>
    );
}