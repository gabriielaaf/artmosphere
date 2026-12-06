import PeopleSearch from "../components/PeopleSearch";

export default function DiscoverPeople() {
    return (
        <main className="min-h-[calc(100dvh-72px)] bg-background px-5 py-7 text-foreground sm:px-6 lg:px-10">

            <div className="mx-auto max-w-2xl">
                <PeopleSearch />
            </div>

        </main>
    );
}